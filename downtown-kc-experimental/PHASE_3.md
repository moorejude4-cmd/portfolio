# East 14th Street | Main to Grand
December 15, 2026 • Experimental build 3

Extract the complete folder and follow START_HERE.md. The local model runs on localhost with no new keys. The live skyline is origin restricted. Leave production, the public token restriction, credits and attribution intact.

## Field review

1. **Baseline.** Compare tools/review/r2/14th-Street-comparison.jpg and Chipotle-patio-comparison.jpg with tools/review/phase3/before. The approach photo by lvl5 (Mapillary 246861377196014) shows continuous sightlines through a tree-lined street. Phase 2 had two rows of banner poles in the moving lanes. The source image is west of the gameplay camera and cannot establish exact widths, parking rules or all east-block furnishings.
2. **Clearance.** Retain intersection corners and the original double yellow. For each side, the middle of the block gains up to 2.26 m of roadway with a gradual return. The original district curb faces were about 5.9 m apart, versus the 7 m nominal road noted in the handoff. The new midblock distance is about 10.4 m. Recut the old concrete, divider and curb geometry after the first rendered test revealed pavement through the tires. The same indexed cuts feed collision. Reposition the outer 18 lamp anchors and omit 18 inner duplicates in the hybrid view. A first probe exposed an offset from the bent arm. Registration now uses the lowest shaft vertices. Rebake lamp pools and wear from the final placement.
3. **Street detail.** Add 36 stall markings and 20 parked vehicles to the original fleet. Keep the 65 original placements. High and Ultra use a Blender variant with grille bars, wheels, plates, door seams and reflectors batched into the original material groups. Low and Medium use the original GLB. Broader trees, storefront trim and seating, pendants and counters use existing material batches. Six background walkers use the supplied higher-detail figures on High and Ultra. They follow short paths, pause and turn. Movement uses a lightweight vertex approximation with contact shading. They have no collision, route finding or crowd avoidance. Clothing, arm motion and turns can look rigid. No wall, named establishment, photographed bay, verified entrance or landmark was replaced.
4. **Review.** Compare the four street pairs and four control views. Main now has an unobstructed vanishing point. The north sidewalk has greater separation from traffic. From Walnut, the terrace and street centerline remain visible. The east view still has repetitive facades and a simplified arena. The trees are more continuous but retain visible foliage cards. The storefronts represent shallow displays. The photos cannot substantiate the actual interiors or central door locations. Keep the R2 photographs and source links in CREDITS.md.

## Measurements

Chromium 143, Three r187 WebGL High, ANGLE Vulkan SwiftShader on CPU, clear daylight, 960 × 540 at scale 1, fixed resolution. All external requests blocked. 14th Street at local (−81, 1.9, 58) looking at (−12, 4, 61), 62° vertical FOV. Three warmup frames followed by four frame starts. Sampled draw counts include renderer passes. These are short, noisy measurements on shared infrastructure.

| Main looking east | Phase 2 | Phase 3 |
|---|---:|---:|
| Mean interval over three frames | 4,161 ms | 4,262 ms |
| Effective frames per second | 0.240 | 0.235 |
| Draw calls | 1,160 | 1,171 |
| Triangles | 1,045,077 | 1,155,521 |
| Ready from navigation | 6.49 s | 7.23 s |
| First render submission | 11.99 s | 13.85 s |
| Encoded resources at sample | 59,715,616 B | 59,853,919 B |

The measured interval rose 2.4% and triangles rose 10.6%. The trial is too short to establish a reliable speed difference. Local server timing excludes live imagery. First submission does not imply presentation. No desktop GPU or physical phone was available. 60 FPS desktop and mobile playability are unverified. The remaining views use two rendered frames for the new captures and seven for baseline, so use those for visual checks only. The camera, FOV, resolution, light and weather match. Animation phases and shadow warmup can differ.

## Reproduction

From the game root run the following. The original layout snapshots live in tools/phase3-source. Edit those inputs or the generator before rebaking. Avoid running the legacy build_cars.py placement step over the new inventory.

```sh
python3 tools/fourteenth.py
python3 tools/bake_district.py
blender -b -t 2 -P tools/blender/build_cars_plus.py
python3 tools/review/check_fourteenth.py
```

The bake needs Pillow and NumPy. The coverage test needs Shapely 2. In the district layer, 9.95 m² of additional coverage and 0.029 m² of reduced coverage occur around the irregular plaza edges. The total area comparison agrees with the polygon union. The minimum adjusted lamp to planter center distance is 1.67 m. All 20 new vehicle footprints passed the lateral clearance test. In the running game the controller followed each lane from grid X −182 to −18 in 3,280 steps without lateral displacement. All 18 revised shafts pushed the player probe. This is a scripted collision test. The gameplay walk is separate.

Serve the root on loopback port 8123. Set CHROME to Chromium. Run the following with Python Playwright. Review overrides are injected in the browser response only. Use bench.py on Phase 2, final.py on Phase 3. quick.py captures one frame for smoke tests. Files in the before and after folders are raw canvas captures.

```sh
R=tools/review/phase3
python3 "$R/final.py" /tmp/kc-high 'http://127.0.0.1:8123/?adaptive=off&quality=high' 3 14th-Street Walk East Walnut Midland Mainstreet Yard-House KC-Live
PROBE="$R/probe.js" python3 "$R/quick.py" /tmp/kc-probe 'http://127.0.0.1:8123/?adaptive=off&quality=medium' 1 14th-Street Walk
python3 "$R/walk.py" /tmp/kc-moving 'quality=low&time=golden'
```

## Compatibility and remaining issues

- All eight matched WebGL High pairs passed camera assertions. The capture harness recorded zero WebGL context losses. An earlier Medium browser crashed during overlapping software renders. A separate Medium run captured the street and sidewalk successfully. Run one benchmark at a time. The console also reports a failed external request when the local-only test blocks imagery.
- WebGL Low rendered the same street camera at a 448 × 896 backing size in a 390 × 780 emulated touch viewport. Chromium 158 reported WebGPUBackend for Ultra at 960 × 540 in blue hour rain. The wet roadway, lamp pools and vehicle reflections drew. These are single-frame checks, so they cannot establish temporal stability. See the mobile and gpu subfolders. Long walks, thermal limits, a physical touch screen, live Google streaming and attribution, cross-boundary blending, device loss and temporal artifacts during turns remain unverified.
- A six-frame golden-hour keyboard trial initially returned six identical player positions. Direct controller checks from the same spawn advanced along all five test headings. A startup timing guard in game.js clamps negative elapsed time before the fixed-step accumulator. The original keyboard mapping, speeds and collision controller are unchanged. The daytime pairs and WebGPU shot precede this timing guard. Desktop software rendering was extremely slow throughout.
- Retest passed in Chromium WebGL Low at golden hour. Playwright clicked Start and held Shift and W. The third-person avatar moved 2.00 m between the first and last of six frames at 640 × 360. See tools/review/phase3/real. The review script skips drawing outside the input window. The earlier failed run used another viewport and included startup frames, so the timing change alone cannot be credited for the difference. Pointer lock drove the camera low in this harness. No obvious scene break occurred in the six sampled frames. This does not establish smooth motion, eliminate shimmer or verify a full sidewalk walk.
- During another startup test at 384 × 216 the unavailable-imagery notice intercepted a click. It now ignores pointer events and shifts upward below 300 px screen height. The layout.py trial verified both buttons at 384 × 216, 640 × 360, 390 × 780 and 780 × 390. This last CSS-only adjustment does not change scene rendering.
