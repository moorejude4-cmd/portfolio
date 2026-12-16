"""P&L district audit: Mapillary street photo vs in-game view from the same position and heading."""
import asyncio, os, json, math, sys, subprocess, datetime
from pyproj import Transformer
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
TOK = open('/home/claude/mly/.token').read().strip()
OUT = os.environ.get('AUDIT_OUT','/home/claude/review/audit'); os.makedirs(OUT, exist_ok=True)
utm = Transformer.from_crs('EPSG:4326', 'EPSG:26915', always_xy=True)
E0, N0 = 363278.0153612606, 4328818.989251618; SC = 1 / 0.9998305077; A = math.radians(0.9979749486)
def local(lon, lat):
    e, n = utm.transform(lon, lat)
    x, z = (e - 363177.9693332832) * SC, (4328818.989251618 - n) * SC
    return x * math.cos(A) + z * math.sin(A), -x * math.sin(A) + z * math.cos(A)

def pick(limit):
    path = '/home/claude/review/audit/imgs.json'
    if not os.path.exists(path):
        r = subprocess.run(['curl', '-s', '-G', 'https://graph.mapillary.com/images', '-H', f'Authorization: OAuth {TOK}',
            '--data-urlencode', 'bbox=-94.5852,39.0948,-94.5804,39.1002', '--data-urlencode', 'limit=2000',
            '--data-urlencode', 'fields=id,captured_at,compass_angle,computed_compass_angle,computed_geometry,thumb_2048_url,is_pano'], capture_output=True, text=True)
        open(path, 'w').write(r.stdout)
    d = [x for x in json.load(open(path))['data'] if not x.get('is_pano') and x.get('computed_geometry')]
    best = {}
    for x in d:
        lon, lat = x['computed_geometry']['coordinates']; ang = x.get('computed_compass_angle', x['compass_angle'])
        key = (round(lon / 0.00045), round(lat / 0.00035), int(((ang + 45) % 360) // 90))
        if key not in best or x['captured_at'] > best[key]['captured_at']: best[key] = x
    sel = sorted(best.values(), key=lambda x: (-x['captured_at']))
    # spread: greedy pick far-apart samples
    used = json.load(open(os.environ['AUDIT_EXCLUDE'])) if os.environ.get('AUDIT_EXCLUDE') else []
    out = []
    for x in sel:
        lon, lat = x['computed_geometry']['coordinates']
        if any(math.hypot((lon - u['lon']) * 86200, (lat - u['lat']) * 111000) < 30 and abs(((x['compass_angle'] - u['ang'] + 180) % 360) - 180) < 60 for u in used): continue
        lon, lat = x['computed_geometry']['coordinates']
        if all(math.hypot((lon - y['computed_geometry']['coordinates'][0]) * 86200, (lat - y['computed_geometry']['coordinates'][1]) * 111000) > 28
               or abs(((x['compass_angle'] - y['compass_angle'] + 180) % 360) - 180) > 60 for y in out):
            out.append(x)
        if len(out) >= limit: break
    return out

async def shoot(views):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True,
            proxy={'server': os.environ['HTTPS_PROXY'], 'bypass': '127.0.0.1,localhost'},
            args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 960, 'height': 540}, device_scale_factor=1)
        pg = await ctx.new_page()
        await pg.goto('http://127.0.0.1:8123/', timeout=90000)
        await pg.wait_for_function('()=>window.__dbg', timeout=120000)
        await pg.wait_for_timeout(12000); await pg.mouse.click(480, 400); await pg.wait_for_timeout(800)
        await pg.add_style_tag(content='body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}')
        for v in views:
            x, z, ang = v['x'], v['z'], v['ang']
            dx, dz = math.sin(math.radians(ang)), -math.cos(math.radians(ang))
            await pg.evaluate("([x,z,dx,dz])=>{const d=window.__dbg;d.player.x=x;d.player.z=z;d.player.y=0.45;window.__cam={p:[x,1.45,z],t:[x+dx*20,1.6,z+dz*20],fov:48};}", [x, z, dx, dz])
            await pg.wait_for_timeout(7000); await pg.screenshot(path=f"{OUT}/g_{v['id']}.png"); print('shot', v['id'], flush=True)
        await b.close()

def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 24
    sel = pick(limit); views = []
    for x in sel:
        lon, lat = x['computed_geometry']['coordinates']; lx, lz = local(lon, lat)
        ang = x.get('computed_compass_angle', x['compass_angle'])
        f = f"{OUT}/m_{x['id']}.jpg"
        if not os.path.exists(f): subprocess.run(['curl', '-s', '-o', f, x['thumb_2048_url']])
        views.append(dict(id=x['id'], x=lx, z=lz, ang=ang, date=str(datetime.datetime.fromtimestamp(x['captured_at'] / 1000).date()), lon=lon, lat=lat))
    json.dump(views, open(OUT + '/views.json', 'w'), indent=1)
    asyncio.run(shoot(views))
    font = ImageFont.load_default()
    for i, v in enumerate(views):
        m = Image.open(f"{OUT}/m_{v['id']}.jpg").convert('RGB').resize((960, 540)); g = Image.open(f"{OUT}/g_{v['id']}.png").convert('RGB')
        G = Image.new('RGB', (1920, 560), 'white'); G.paste(m, (0, 20)); G.paste(g, (960, 20))
        ImageDraw.Draw(G).text((6, 4), f"#{i}  photo {v['date']}  heading {v['ang']:.0f}  local ({v['x']:.0f},{v['z']:.0f})", fill='black', font=font)
        G.save(f"{OUT}/pair_{i:02d}.jpg", quality=80)
    print('pairs', len(views))
main()
