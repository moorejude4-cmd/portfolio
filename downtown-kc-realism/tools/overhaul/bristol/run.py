import time,torch,json,hashlib
from PIL import Image
from diffusers import Flux2KleinPipeline
t0=time.time();p=Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B',torch_dtype=torch.bfloat16).to('cuda');print('loaded',round(time.time()-t0),flush=True)
B="Turn this video game render into a real photograph of the same building. Keep the exact camera angle and composition. Keep every window, window bar, sill, door, concrete band, storefront frame, brick course and the sign lettering BRISTOL SEAFOOD GRILL in exactly the same position, size and shape. Real old red brick wall with individually varied bricks from orange red to dark burgundy, clearly visible pale mortar joints, slight soot and water stains under the sills, real weathered limestone band with rain streaks, real black painted metal storefront with dust and small scuffs, real window glass with soft reflections of trees and sky over the warm restaurant interior. Soft natural daylight, neutral color, sharp detail everywhere. No people, no cars, no new objects."
R=" Image 2 is a real photograph of the same wall from the front: match its brick color, mortar, stone, metal and glass exactly."
L=open('/v/bristol/log.jsonl','a');I=lambda f:Image.open(f).convert('RGB')
def go(name,src,prompt,seed):
    t=time.time();im=p(prompt=prompt,image=src if len(src)>1 else src[0],width=1344,height=896,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator('cuda').manual_seed(seed)).images[0];f=f'/v/bristol/{name}.png';im.save(f)
    L.write(json.dumps(dict(name=name,seed=seed,prompt=prompt,sec=round(time.time()-t,1),model='FLUX.2-klein-4B',sha256=hashlib.sha256(open(f,'rb').read()).hexdigest()))+'\n');L.flush();print(name,round(time.time()-t,1),flush=True);return im
D='/v/bristol/in/'
for s in(3,11):
    c=go(f'c_{s}',[I(D+'c.png')],B,s)
    for v in 'lr':go(f'{v}_{s}',[I(D+v+'.png'),c],B+R,s)
print('done',round(time.time()-t0),flush=True)
