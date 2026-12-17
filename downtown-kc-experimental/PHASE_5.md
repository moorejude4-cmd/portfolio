# Downtown KC • Phase 5A • Crossing study
December 16, 2026 · Experimental copy of Phase 4

## Walking east on 14th

The first changes are localized. At Main, compare the dark north-extending arm, second head, pedestrian indicator, sign blade and kiosk with the supplied lvl5 photograph. The new mast is on the southeast curb, offset from the former centerline inventory point. Location, proportions and spacing are estimates. The old diagonal signal and three-blade post are suppressed here. The Main St label moves to the arm. E/W 14th labels at this one point await better placement evidence. The extra silver wire support still intrudes into the sightline. Street surface color, facade depth, tree density and pole placement differ from the photograph.

The signal runs a 42-second illustrative loop in simulation time. Both heads show green for 16 seconds, amber for three and red for 23. The white figure gives way to a flashing hand and then a steady hand. No actual city timing, traffic control, pedestrian routing or functional button is implied. The other signalized intersections are unchanged.

At Walnut the previous generated signal contradicted the authored all-way stop. The redundant light is gone. The game uses the original sign art with octagonal edges and plain reverse faces. The first visual review exposed an inverted face. The final version extrudes away from the original normal, with all four orientations checked in Node and the eastbound approach inspected in Chromium. Existing collision data, buildings, facades, controls, coordinates and tile path remain intact.

The slatted basket uses a single Blender mesh instanced at 27 inventory anchors in spatial batches, with the prior simple bins available on load failure. The rim and liner are visible beside the hydrant in Furniture. Exact bin models remain estimates. No new license keys or third-party textures.

## Review results

Playwright used Chromium 143, SwiftShader WebGL, high, clear day, 960 × 540, fixed backing resolution. The script confirmed equal positions, targets, fields of view and dimensions. Ten pairs had zero recorded WebGL context losses. Moving people and foliage vary. Landmark views are regression checks. Changes are easiest to see in Main, Stop and Furniture.

| Camera | Phase 4 calls | Phase 5A calls | Phase 4 triangles | Phase 5A triangles |
|---|---:|---:|---:|---:|
| Main | 1,352 | 1,369 | 1,243,743 | 1,275,913 |
| Stop | 1,182 | 1,183 | 1,605,779 | 1,616,781 |
| MainSouth | 1,383 | 1,394 | 1,309,249 | 1,325,689 |
| Furniture | 1,139 | 1,144 | 1,227,622 | 1,234,394 |
| Grand | 496 | 496 | 932,199 | 936,051 |
| Midland | 509 | 509 | 884,169 | 886,801 |
| Mainstreet | 952 | 961 | 1,234,981 | 1,249,913 |
| Yard-House | 930 | 939 | 1,104,167 | 1,125,243 |
| 14th-Street | 1,753 | 1,758 | 1,947,994 | 1,963,836 |
| KC-Live | 1,141 | 1,137 | 1,548,368 | 1,573,472 |

Renderer counters include all passes. Only Main has six consecutive frames. Each other row shows a single frame after moving the camera, so delayed culling and LOD can influence counts. At Main the last frame adds 17 draws and 32,170 triangles. The final three median render-loop times including synchronous pixel readback were 7,298 ms before and 6,591 ms after. Last two start-to-start intervals were 5,350 and 8,718 ms before and 6,605 and 11,564 ms after. Navigation to first synchronized render was 33.79 s before and 44.08 s after. Browser-reported resource sizes at the first frame were 61,206,392 and 61,261,904 bytes. These are local server runs. The final run shared CPU with other preset tests after a workspace restart. The differences in time cannot establish an improvement or regression. No hardware FPS, sustained stability or 60 FPS claim.

- Medium WebGL, golden hour. Three Shift+W frames with the gameplay camera moved the player from x -50.689 to -49.911 m. This is a short input check. Frame capture stalls prevent judging temporal shimmer, ghosting and distant LOD transitions at speed.
- Ultra WebGPU, Chromium 158 SwiftShader, blue hour with rain. The Mast shot shows red paired heads and the pedestrian hand at a forced 22 seconds. The corrected Walnut sign was checked in both WebGPU and WebGL. GPU timings are asynchronous.
- Low WebGL, emulated mobile. Amber and steady hand at a forced 17 seconds, 440 calls and 601,173 triangles. Furniture rendered in 302 calls with 492,543 triangles. Both 448 × 896 backing resolution. Viewport emulation only.
- Live external requests were blocked for review. The resource error for external access is expected. Google streaming, attribution during streaming, physical touch controls and real-device performance remain unverified.

## Next work

The route audit found 15 of 85 parked car collision boxes intersect a track centerline, even before allowing for streetcar width. See rail.json. Resolve these with verified curb evidence and coordinated changes to collision and shading before introducing moving streetcars. No parked car was moved. Traffic, district-wide signal coverage, surrounding blocks and missing architecture remain unfinished. This milestone makes no renderer migration or citywide photorealism claim.

## Reproduction

From downtown-kc serve the folder with Python on port 8123 as in START_HERE.md. In a second terminal set CHROME to the Chromium executable. Use Python Playwright and Node 24. Run the same camera script on both builds from the corresponding game directory. Keep the script available outside the original checkout. Debug code runs only in the intercepted browser response.

```sh
R=tools/review/phase5
node "$R/check.mjs"
python "$R/rail_clearance.py"
python "$R/street5.py" /tmp/day 'http://127.0.0.1:8123/?adaptive=off&quality=high' 6 Main Stop MainSouth Furniture Grand Midland Mainstreet Yard-House 14th-Street KC-Live Mast NearStop
CYCLE=17 python "$R/street5.py" /tmp/mobile 'http://127.0.0.1:8123/?adaptive=off&quality=low' 1 Mast Furniture
CYCLE=22 python "$R/street5.py" /tmp/gpu 'http://127.0.0.1:8123/?adaptive=off&quality=ultra&renderer=webgpu&time=blue&weather=rain' 1 Mast NearStop
python tools/review/phase4/step.py /tmp/motion 'quality=medium&time=golden'
blender -b -t 2 --python-exit-code 1 -P tools/blender/phase5_bin.py
```

The final review used a separate localhost port 8127 to isolate it from preset tests. The supplied harness defaults to 8123. See CREDITS.md for lvl5 Mapillary 246861377196014, CC BY-SA 4.0, and project asset credits.
