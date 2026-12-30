"""Any direction, any shape. Walls made of a few triangles here, and the real city where its geometry file is at hand (KC_CITY=path without ending).
python tests/test_city.py"""
import os,sys,math,json,unittest,numpy as np
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,K);os.chdir(K);GAME=os.path.abspath(K+'/../..')
import city,fronts,strips,new,reuse
def quad(a,b,y0,y1):a,b=np.array(a,float),np.array(b,float);p=lambda q,y:[q[0],y,q[1]];return [[p(a,y0),p(b,y0),p(b,y1)],[p(a,y0),p(b,y1),p(a,y1)]]
class Made(city.City): # a city from lists of (name, metal, triangles)
    def __init__(s,parts):
        import tempfile;d=tempfile.mkdtemp()+'/c';P=[];
        with open(d+'.bin','wb') as f:
            for n,m,t in parts:t=np.array(t,np.float32);f.write(t.tobytes());f.write(np.ones((len(t),3),np.float32).tobytes());P.append(dict(name=n,mat='',key=n,tris=len(t),metal=m,clear=False,map='',color=[1,1,1]))
        json.dump(P,open(d+'.json','w'));super().__init__(d)
def turned(p,a):return [p[0]*math.cos(a)-p[1]*math.sin(a),p[0]*math.sin(a)+p[1]*math.cos(a)]
def wall(plan,a=0.,top=9.,name='Brick wall',metal=0.): # plan: corners seen from the street, left to right, [along, depth]
    q=[turned(p,a) for p in plan];return Made([(name,metal,sum([quad(q[i],q[i+1],0.,top) for i in range(len(q)-1)],[]))])
def find(c,a,L):n=turned([0,-1.],a);return fronts.fronts(c,dict(id=0,mid=[0.,0.],n=n,len=L))['fronts']
class Shapes(unittest.TestCase):
    def test_every_direction(s): # the old code only knew north and south
        for deg in(0,90,180,270,33,-47):
            a=math.radians(deg);f=find(wall([[-10,0],[10,0]],a),a,20);s.assertEqual(len(f),1,deg);s.assertGreater(np.dot(f[0]['n'],turned([0,-1.],a)),.999);s.assertAlmostEqual(f[0]['len'],20,delta=.4);s.assertAlmostEqual(f[0]['top'],9,delta=.2)
    def test_recess(s):
        f=find(wall([[-10,0],[-3,0],[-3,3],[3,3],[3,0],[10,0]]),0.,20);s.assertEqual(len(f),3);s.assertAlmostEqual(f[1]['step'],3,delta=.2);s.assertAlmostEqual(f[1]['len'],6,delta=.6)
    def test_corner_at_an_angle(s):
        f=find(wall([[-10,0],[2,0],[8,6]]),0.,20);s.assertEqual(len(f),2);s.assertAlmostEqual(abs(f[1]['turn']),45,delta=3)
    def test_curve(s): # no flat piece is more than 8 degrees or 30 cm away from the glass it stands for
        P=[[18*math.sin(t),18-18*math.cos(t)] for t in np.linspace(-.6,.6,40)];f=find(wall(P,name='Curved glass',metal=.9),0.,20);s.assertGreaterEqual(len(f),3)
        for g in f:
            x,z=g['at'];n=np.array([x,z-18.]);d=np.hypot(*n);s.assertAlmostEqual(d,18,delta=.45);s.assertGreater(np.dot(n/d,g['n']),math.cos(math.radians(8)))
    def test_tower(s):s.assertGreater(find(wall([[-10,0],[10,0]],top=60.),0.,20)[0]['top'],29)
    def test_garage(s): # decks with open bands between them
        T=sum([quad([-10,0],[10,0],y,y+1.2) for y in(0,3.2,6.4,9.6)],[])+quad([-10,7],[10,7],0,11);f=find(Made([('Garage deck concrete',0.,T)]),0.,20);s.assertEqual(len(f),1);s.assertLess(abs(f[0]['step']),.3);s.assertGreater(f[0]['hole'],.4)
class Pictures(unittest.TestCase):
    def test_flat_wall_is_seen(s):
        c=wall([[-20,0],[20,0]]);L=find(c,0.,40);g=strips.strips(L);s.assertEqual(len(g),1);s.assertEqual(len(L),2);n=np.zeros(1,bool)
        for f in L:s.assertGreater(strips.check(c,f,dict(x=lambda f:strips.row(f['len'],9.)),n)['x']['covered'],.99)
    def test_no_picture_means_not_seen(s):
        c=wall([[-10,0],[10,0]]);f=find(c,0.,20)[0];s.assertLess(strips.check(c,f,dict(x=lambda f:[([-8,2,-6],[-8,2,0],30)]),np.zeros(1,bool))['x']['covered'],.4)
class Records(unittest.TestCase):
    def test_all_shops_face_the_street(s):
        for b in json.load(open(GAME+'/assets/businesses.json'))['placed']:F,u,v,_=new.frame(GAME,b['name']);s.assertGreater(-np.dot(F[1][:2],new.facing(b['bay']['normal'])),.99,b['name']);s.assertAlmostEqual(F[0][0]*F[1][1]-F[0][1]*F[1][0],1,delta=1e-3)
    def test_same_hand_as_bristol(s):F=city.frame([.6,.8],np.zeros(2));s.assertAlmostEqual(F[0][0]*F[1][1]-F[0][1]*F[1][0],1,delta=1e-6)
    def test_bristol_stays_where_it_was(s):F,u,v,_=new.frame(GAME,'Bristol Seafood Grill');s.assertEqual(F,json.load(open('buildings/bristol.json'))['frame']);s.assertAlmostEqual(u,-10.9,delta=.2)
    @unittest.skipUnless(os.environ.get('KC_CITY'),'needs the city geometry')
    def test_real_city(s):
        c=city.City(os.environ['KC_CITY']);W=json.load(open(os.path.dirname(os.environ['KC_CITY'])+'/walls.json'));R=[fronts.fronts(c,w) for w in W];s.assertGreaterEqual(sum(bool(r['fronts']) for r in R),318)
class Reuse(unittest.TestCase):
    def test_no_visible_repeat(s):
        import cv2;v,u=np.meshgrid((np.arange(540)+.5)/60,(np.arange(1560)+.5)/60,indexing='ij')
        for f,m,row in(('b14-brick.jpg',2.,.0667),('b14-stone.jpg',2.4,0),('b14-wall.jpg',2.4,0)):
            T=cv2.imread(GAME+'/assets/textures/'+f);s.assertGreater(reuse.alike(reuse.sample(T,u,v,m)),.9);s.assertLess(reuse.alike(reuse.shuffled(T,u,v,m,row,row*3)),.35,f)
def node(*a):import subprocess;r=subprocess.run(['node',*a],capture_output=True,text=True,timeout=280);assert r.returncode==0,r.stderr[-600:];return json.loads(r.stdout.strip().splitlines()[-1])
class Streaming(unittest.TestCase): # the game's own decisions and its own packing, without a graphics card
    def test_long_street(s): # 240 walls on both sides of a street, 14 m each, pictures as large as BRGR's: nothing near the walker may wait or be softer than the screen
        import tempfile;C={}
        for i in range(240):x,z,d=(i//2)*14.5,(-9. if i%2 else 9.),(-1 if i%2 else 1);C[f'w{i}']=dict(name='',frame=[[1.*d,0.,-x*d],[0.,1.*d,-z*d]],size=[2368,1536],main=dict(u0=-7.,u1=7.,y0=0.,y1=9.,v0=-1.,v1=1.,rect=[0,0,2368,1500]),side=[],front=[],reflect={'from':f'w{i//6*6}'})
        f=tempfile.mkdtemp()+'/c.json';json.dump(C,open(f,'w'));r=node(K+'/streamtest.mjs',f);s.assertEqual(r['farCopies'],240);s.assertEqual(r['placesWithAWallStillWaiting'],0);s.assertLess(r['placesWhereAWallIsSofterThanTheScreen']/r['places'],.01);s.assertLessEqual(r['layers'],24)
        r=node(K+'/streamtest.mjs',f,'layers=5') # a machine with too little memory: walls close by still come first
        if r['nearestWaitingMetres'] is not None:s.assertGreater(r['nearestWaitingMetres'],15)
class Rows(unittest.TestCase):
    def test_neighbours_share_reflections(s): # every front of a strip has a frame of its own, with its own origin
        import blockrun as B;f=lambda x,n=(0.,-1.):dict(frame=city.frame(n,[x,5.]),span=[-5.,5.],front=0.)
        s.assertTrue(B.together(f(0),f(12.)));s.assertFalse(B.together(f(0),f(30.)));s.assertFalse(B.together(f(0),f(12.,(.5,-.86))))
        o=json.load(open(K+'/buildings/brgr.json'));s.assertTrue(B.together(o,o))
        g=B.lenders([f(x) for x in(0,12.,24.,36.,48.,60.)]);s.assertEqual(len(set(g.values())),2);s.assertTrue(all(g[d]==d for d in g.values())) # nobody borrows from a borrower
if __name__=='__main__':unittest.main()
