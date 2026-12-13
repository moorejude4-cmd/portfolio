import sys,json,asyncio,os
os.environ['AUDIT_OUT']='/tmp/s13'
src=open('/home/claude/review/audit.py').read().split('def main():')[0]; exec(src)
# args: json list of [id,x,z,ang,photo]
V=json.loads(sys.argv[1]); tag=sys.argv[2]
asyncio.run(shoot([{'id':f'{v[0]}_{tag}','x':v[1],'z':v[2],'ang':v[3]} for v in V]))
rows=[]
for v in V:
    m=Image.open(f'/tmp/s13/{v[4]}.jpg').convert('RGB').resize((960,540)) if v[4] else Image.new('RGB',(960,540))
    g=Image.open(f'/tmp/s13/g_{v[0]}_{tag}.png').convert('RGB'); G=Image.new('RGB',(1920,540)); G.paste(m,(0,0)); G.paste(g,(960,0)); rows.append(G)
S=Image.new('RGB',(1920,540*len(rows)))
for k,r in enumerate(rows): S.paste(r,(0,540*k))
S.resize((1344,378*len(rows))).save(f'/tmp/s13/cmp_{tag}.jpg',quality=80)
