"""One file with the numbers of every painted wall, and the small far copies the game keeps for the visit.
python index.py GAME_DIR      writes assets/klein/city.json and, where missing, guide-small.png"""
import sys,os,json,cv2
A=sys.argv[1]+'/assets/klein/';I={}
def short(o):return {k:short(v) for k,v in o.items()} if isinstance(o,dict) else [short(v) for v in o] if isinstance(o,list) else round(o,6) if isinstance(o,float) else o
for n in json.load(open(A+'buildings.json')):
    I[n]=short(json.load(open(f'{A}{n}/building.json')));f=f'{A}{n}/guide-small.png'
    if not os.path.exists(f):
        g=cv2.imread(f'{A}{n}/guide.png',-1);cv2.imwrite(f,cv2.resize(g,(max(4,g.shape[1]//2),max(4,g.shape[0]//2)),interpolation=cv2.INTER_NEAREST),[cv2.IMWRITE_PNG_COMPRESSION,9])
json.dump(I,open(A+'city.json','w'),separators=(',',':'),ensure_ascii=False);print(len(I),'walls',os.path.getsize(A+'city.json'),'bytes')
