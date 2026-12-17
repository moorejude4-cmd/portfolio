# Downtown Kansas City | Phase 4 field review

December 16, 2026 • Experimental copy • East 14th Street between Main and Walnut

**Best view.** Turn toward Bristol Seafood Grill from the starting sidewalk. Look through the glass while moving past the entrance, then compare Insomnia Cookies across 14th at blue hour. START_HERE.md explains local startup. The original deployment, Photo Tiles configuration and Phase 3 archive were left alone.

## What changed

1. **Baseline and references.** The Phase 3 sidewalk views showed a flat sign panel, a clear view of an empty back wall at Bristol, repetitive simulated shelves in adjacent panes and few ground contact cues. The project’s existing lvl5 Mapillary references show darker framed glass, masonry, tree cover and the scale of the canopies. See the R2 board in tools/review/r2/14th-Street-comparison.jpg and CREDITS.md. Those views are oblique and earlier than the business inventory. They do not confirm entrance details, current signs or restaurant layouts.
2. **Shop windows.** The four existing display bays now have solid extruded lettering, recessed door leaves, threshold trim, glass returns and lit foreground furniture. The doors are set back about 26 cm relative to the display glass. The original wall collider remains. The rear of each room is a Blender Cycles perspective render on a plane. Physical geometry in front provides parallax, while the rear image retains a fixed viewpoint. When viewed from the side the space can look shallow. The original photographed cladding, theater materials, masonry, terrace and glass above the shops are intact.
3. **Refinement.** The first Medium render revealed similar back bars at the bakery and restaurants. The final bakery has trays, shelves and pastry boxes. BRGR has hanging menu panels. Bristol and 801 share a dining-room layout with different finishes. Lettering uses the inventory names without logos. These are original impressions of commercial interiors. No new verified landmark or enterable room is claimed.
4. **Paving, trees and motion.** The street field now accounts for parked cars, planters, pole bases, window recesses and localized evening spill. Pavement joints turn with the block and nearby slabs vary in value. Added leaf clusters and underplanting are instanced above Low. High and Ultra keep six background walkers with eased starts and stops, stride-length variation, head turns, knee lift, hip motion and opposing arms. The player avatar and controls are unchanged. Low omits the extra furnishings and foliage. All presets retain the four room images and lettering, with the prior displays available if loading fails.
5. **Review.** The paired captures resolve signage and seats more clearly on approach and from the opposite curb. The blue-hour images show window lighting without destroying the highlights on the signs. The south-side pale masonry base remains prominent, some neighboring bays still repeat and mullion edges can alias. No verified source established drain or utility locations, so no grates or new permanent street hardware were placed. Sidewalk grade and water-table geometry need photo verification before editing. Camera motion over long distances, shadow updates, shimmer, reflection stability and hardware performance remain open.

## Matched review

The gallery contains 11 daylight and two blue-hour pairs. Each pair passed camera position, target, FOV, resolution and WebGL context-loss assertions. WebGL High, Three r187, Chromium 143, ANGLE SwiftShader, clear weather, 960 × 540 and fixed resolution. View positions appear in the stats files. One-frame checks outside the measured view can include a shadow refresh. Animation phase is independent. The raw PNGs, measurements, tests and mobile draw are in tools/review/phase4. The HTML gallery uses compressed copies. Its slider and view selector were tested at 390 px.

| 14th Street looking east | Phase 3 | Phase 4 |
|---|---:|---:|
| Draw calls | 1,171 | 1,188 |
| Triangles | 1,155,521 | 1,197,391 |
| Mean frame interval, three intervals | 2,022 ms | 3,862 ms |
| Effective throughput | 0.49 FPS | 0.26 FPS |
| Ready after navigation | 7.06 s | 8.93 s |
| First render submission | 13.04 s | 16.25 s |
| Encoded bytes at sample | 59,854,136 | 61,206,269 |

**Interpretation.** The measured scene gained 1.45% in calls, 3.62% in triangles and 1.35 MB at startup. The High frame intervals were 3,951 / 1,387 / 728 ms before and 4,364 / 3,274 / 3,949 ms after. The latter run was slower. The trials are too short and irregular to attribute the difference reliably. The Phase 3 capture overlapped a Blender job, and browser work can queue between frames. First submission is not presentation time. No real graphics card or phone was measured. Neither software run met a 60 FPS target.

## Sequential Medium comparison

At Bristol, 480 × 270 on WebGL Medium, a one-pixel readback after every frame forced rendering to complete before proceeding. The mean start-to-start interval over three measured intervals increased from 616.6 to 719.5 ms (+16.7%). Calls increased from 732 to 739 and triangles from 495,517 to 519,917. The runs used the same Chromium 143 SwiftShader configuration, without other rendering jobs. These short measurements include synchronization overhead. Both tests showed slower rendering in Phase 4. Keep the additional foliage and foreground furnishings off on Low and validate on physical hardware before deployment.

## Cross-checks

- Desktop Chromium 158 with SwiftShader reported WebGPUBackend and rendered Ultra at night in rain. The Bristol window, lettering and wet reflections appeared in the same frame. One frame cannot validate temporal AA or moving reflections.
- Low WebGL rendered Insomnia Cookies with a 448 × 896 drawing buffer in a 390 × 780 touch viewport. That was emulation. The tests block external requests, so the expected imagery request failed. Streaming, attribution behavior at runtime and the distant skyline require the existing authorized origin.
- The Phase 3 coverage and all 20 lateral car-clearance checks passed. The offline stride test stepped each of the six real walker buffers through 70 seconds at 60 simulation steps per second. Measured between visible samples, the maximum root displacement was 2.26 cm per step. The lowest vertex remained within 1.01 cm of nominal sidewalk level at the sampled poses. This does not measure foot sliding, obstacle avoidance or rendered FPS.
- The High golden-hour gameplay test clicked Start, held Shift and W and advanced the player 0.78 m between the first and third captured frames with the normal third-person camera. No visible position jump or obstruction appeared in this short sample. The test skips rendering outside its recording window. It is too brief to rule out long-walk artifacts.

## Rebuild and review

Run from downtown-kc. The Blender scripts use Blender 4.3.2, the installed DejaVu font paths in phase4_letters.py, and FFmpeg for WebP packing. Keep the WebPs in the build. The intermediate JPGs may be moved out after packing. The field bake requires Pillow and NumPy. The optional geometry check also needs Shapely 2. The motion test uses Node 24.

```sh
blender -b -t 4 --python-exit-code 1 -P tools/blender/phase4_rooms.py
sh tools/pack_rooms.sh
blender -b -t 2 --python-exit-code 1 -P tools/blender/phase4_letters.py
python3 tools/bake_district.py
python3 tools/review/check_fourteenth.py
node tools/review/phase4/stride.mjs
```

Serve the root on loopback port 8123. Set CHROME to your Chromium executable. Install Python Playwright. Each reviewer applies an in-memory patch. Keep debug globals out of production. The browser scripts expect the same working directory on both builds. For baseline measurements, launch the Phase 4 review scripts by absolute path while serving and working in the original Phase 3 game folder.

```sh
R=tools/review/phase4
U='http://127.0.0.1:8123/?adaptive=off'
python3 "$R/rev4.py" /tmp/day "$U&quality=high" 3 Bristol Cookies Corner Paving Dining 14th-Street Walk Midland Mainstreet Yard-House KC-Live
python3 "$R/rev4.py" /tmp/blue "$U&quality=high&time=blue" 3 Bristol Cookies
python3 "$R/sync4.py" /tmp/medium "$U&quality=medium" 3 Bristol
python3 "$R/smoke4.py" /tmp/mobile "$U&quality=low" 1 Cookies
python3 "$R/smoke4.py" /tmp/gpu "$U&quality=ultra&renderer=webgpu&time=night&weather=rain" 1 Bristol
python3 "$R/step.py" /tmp/walk 'quality=high&time=golden'
```
