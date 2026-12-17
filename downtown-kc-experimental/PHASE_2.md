# Downtown Kansas City • Phase 2 field review

December 15, 2026 | Power & Light District | Private experimental build

**Start with WebGL High.** For the most visible changes, visit 14th Street at night or try WebGPU Ultra at blue hour in rain. The daytime comparison is intentionally conservative. The camera, street dimensions, facades and existing assets remain in place. The effects are most apparent around street trees, lamps, storefronts and pavement.

## Measurements against the previous experiment

Both sides use Three.js r187, 960 × 540, WebGL High, fixed scale and clear daylight. Each view contributes eight measured frame intervals. Effective throughput was **0.89 FPS** before and **0.96 FPS** after. These are CPU software rendering results. There is no measured hardware frame rate for desktop or mobile. A 60 FPS frame budget is 16.7 ms. The runs here missed it by a wide margin.

| Mean across the five cameras | Experimental baseline | Phase 2 | Change |
|---|---:|---:|---:|
| Frame interval, ms | 1,127.4 | 1,042.0 | -7.6% |
| Draws per frame | 612.0 | 603.2 | -1.4% |
| Triangles submitted | 594,224 | 592,746 | -0.2% |
| Main loop, ms | 17.2 | 17.1 | -0.4% |

The largest increase in frame time was at **Mainstreet Theatre**. The costliest Phase 2 camera was **14th Street**. Shadow-cache refreshes can shift a short sample by hundreds of draws. The earlier Phase 2 High pass before the theater bake and arm correction averaged 1,117.3 ms, 620.9 draws and 608,069 triangles. Variance between runs is large. No isolated cost for a single effect or speedup on consumer hardware can be inferred.

### Original experiment

| Camera | Average ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Midland Theatre | 656.4 | 661.9 | 1,020.2 | 1.52 | 199.1 | 316,514 | 13.7 |
| Mainstreet Theatre | 916.2 | 872.7 | 1,414.5 | 1.09 | 481.0 | 460,684 | 10.5 |
| Yard House | 812.2 | 825.2 | 1,420.8 | 1.23 | 482.0 | 419,468 | 18.7 |
| 14th Street | 1,908.3 | 1,797.7 | 2,447.8 | 0.52 | 1,160.0 | 1,030,973 | 18.1 |
| KC Live | 1,343.8 | 1,417.0 | 2,241.7 | 0.74 | 738.0 | 743,480 | 25.0 |

### Phase 2

| Camera | Average ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Midland Theatre | 429.9 | 371.0 | 740.1 | 2.33 | 155.0 | 272,316 | 11.1 |
| Mainstreet Theatre | 988.5 | 977.3 | 1,223.8 | 1.01 | 481.0 | 470,112 | 26.8 |
| Yard House | 696.8 | 759.6 | 885.4 | 1.44 | 482.0 | 420,384 | 16.9 |
| 14th Street | 1,773.0 | 1,884.5 | 2,521.5 | 0.56 | 1,160.0 | 1,045,077 | 18.2 |
| KC Live | 1,322.0 | 1,284.3 | 2,471.3 | 0.76 | 738.0 | 755,840 | 12.8 |

### Loading from localhost

| Build | Scene setup, s | First render submitted, s | Resource data, MB |
| --- | ---: | ---: | ---: |
| phase1-high | 4.24 | 7.46 | 58.77 |
| phase2-high | 5.14 | 8.96 | 59.72 |
| touch-low | 4.86 | 7.34 | 58.74 |
| blue-rain-gpu-ultra | 3.25 | 9.50 | 62.29 |

One fresh browser context per row, measured from navigation. Setup is the point just before resize registration. First submission records when the render call returned. The browser can present later. Encoded bytes use Resource Timing entries available after startup, excluding the HTML document and unreported transfers. Imagery requests were blocked. These local startup figures cannot predict a hosted download. The ZIP includes source, review captures and raw traces that the game never fetches.

## What the photographs changed

The reference sheet and interactive viewer pair each game location with a credited street photograph from the earlier review archive. The pairs of game frames use identical position, target, field of view and weather. The photos have different camera positions, dates, lighting and lenses. They guided choices about texture, contrast, glazing and street detail. No exact photo registration, same-date survey or calibrated exposure match is claimed.

| Stop | Baseline / Phase 2 ms | Mean luma before / after | Luma spread before / after |
| --- | ---: | ---: | ---: |
| Midland Theatre | 656 / 430 | 146.2 / 133.4 | 65.8 / 64.8 |
| Mainstreet Theatre | 916 / 988 | 120.5 / 106.1 | 58.3 / 55.9 |
| Yard House | 812 / 697 | 116.5 / 107.7 | 63.0 / 62.7 |
| 14th Street | 1908 / 1773 | 109.7 / 98.5 | 63.4 / 57.9 |
| KC Live | 1344 / 1322 | 115.3 / 101.7 | 52.0 / 49.0 |

Luma is an 8-bit grayscale conversion and spread is its full-frame standard deviation. These describe exposure and contrast, never a photorealism score.

- **Midland Theatre.** The Mapillary approach shows a darker soffit and a sharper separation between doors and street. The photo-derived entrance and window layers now respond to virtual room light. A local geometry bake adds falloff beneath projections. The large limestone patterns, uniform side wall and neighboring massing remain visible.
- **Mainstreet Theatre.** Compare the dark door bank, lit marquee and rail crossing against the street photograph. The curved door surround now receives indirect shadow and the ground responds to light below the marquee. The original sign and blue LED fascia remain. The roof bands can look detached from certain angles and need additional photographic evidence.
- **Yard House.** The corner retains the original metal, brick and KTX2 photo layers. The roughness map separates darker glazing from mullions. Shelf and pendant detail shifts with view angle. Oblique glass still looks shallow. Real vehicle density and lane activity are missing.
- **14th Street.** The real photo shows mature canopies, curb staining and a broader roadway. Added variation follows the existing curb map and street axes. The banners are original text treatments. The supplied model still has lamp bases in the road. Moving them independently would leave a mismatch with collision.
- **KC Live.** The event photograph provides a material and scale reference. The game depicts a quieter courtyard. Background guests have varied clothing and idle poses. Firelight and pools of warm illumination give the covered space more depth. The canopy and seating are simplified and the crowd does not simulate event traffic.

## Preset and stability checks

| Check | Cameras | Intervals per view | Mean ms | FPS | Draws | Triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| touch-low | Mainstreet, 14th-Street | 5 | 126.6 | 7.90 | 382.5 | 493,034 |
| golden-medium | Midland, Mainstreet | 2 | 824.2 | 1.21 | 314.0 | 359,458 |
| night-high | Mainstreet, 14th-Street, KC-Live | 3 | 1,044.2 | 0.96 | 793.0 | 748,810 |
| golden-ultra | Yard-House | 3 | 1,514.1 | 0.66 | 482.0 | 418,584 |
| gpu-low | Midland | 2 | 130.4 | 7.67 | 126.0 | 217,733 |
| gpu-medium | Mainstreet | 2 | 823.3 | 1.21 | 433.0 | 426,144 |
| gpu-high | KC-Live | 2 | 202.5 | 4.94 | 371.0 | 363,528 |
| blue-rain-gpu-ultra | Mainstreet, 14th-Street | 3 | 1,603.6 | 0.62 | 508.2 | 464,817 |

All rows came from software rendering. WebGL used headless Chromium 143.0.7499.0 on Linux, ANGLE Vulkan SwiftShader. WebGPU used Chromium 158.0.8127.0 with the SwiftShader adapter. The recorded backend was checked for each run. Differences in browser, route, preset and counters make these spot checks unsuitable for ranking renderers. The night, rain and Medium trials include development captures before the final minor lamp and theater changes. The final matched run uses the complete build.

Touch emulation used 390 × 780 CSS pixels, DPR 2 and a 448 × 896 buffer on Low. Long stalls alternate with short queued frames, making short-run means and medians especially volatile. No physical mobile device, thermal run or mobile Safari test was available.

| Camera | Average ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Mainstreet Theatre | 15.9 | 16.5 | 17.4 | 62.89 | 203.0 | 287,542 | 2.1 |
| 14th Street | 237.2 | 19.1 | 1,084.0 | 4.22 | 562.0 | 698,526 | 9.3 |

### In motion

The walk harness records 24 consecutive 640 × 360 frames with Shift and W, leaving the character, controller and camera in charge. Each capture forces a readback. It is excluded from speed tests. The luma columns can flag flashing and blank frames. They do not detect all local artifacts.

| Run | Net travel | Max camera step | Mean frame luma range | Largest luma step |
|---|---:|---:|---:|---:|
| walking-high | 6.28 m | 0.81 m | 105.2–112.6 | 2.2 |
| walking-gpu-ultra | 1.70 m | 0.12 m | 47.8–48.7 | 0.3 |

The wet gameplay camera shows the sidewalk, overhead canopies and the third-person character. The wet Ultra run shows some softness around the moving silhouette and reflected highlights. The initial input frames include standing animation. There was no full-screen flash or sudden switch of the entire scene. This short route stays close to spawn. It does not establish temporal stability during faster turns, long walks or full-range LOD transitions. In the included earlier WebGL High low-angle pass before the arm correction, a lamp briefly obscured the avatar and the pavement appeared to intersect the pedestal. The gaps in the upper lamp arms were corrected. The existing ground contact and camera occlusion are unresolved. Moving the verified posts requires checking both collision and street width. A subsequent default-angle WebGL walk capture timed out waiting for 24 input frames. Its frames are excluded. The five final WebGL High stills and the wet WebGPU walking sequence completed.

### Stability and boundaries

- The final measured sequences recorded zero WebGL context losses and no silent fallback in WebGPU captures. During development, the new light-state import conflicted with the input handler named look. That produced blank images despite normal draw counts. The import now has a distinct name. The camera harness reads the canvas in-frame after recording its last timestamp. Two overlapping diagnostic browser runs crashed while isolating this issue. Subsequent checks were scheduled in sequence.
- The deliberate missing-adapter test restarted on WebGL Low. Shift/W, jump, landing, the weather selector, the rain and mute shortcuts, resizing and reopening the settings panel worked. The measured jump reached 0.87 m above spawn. The audio context ran, and the adaptive controller reduced pixel ratio from 1 to 0.7569. No audio quality judgment was possible.
- The synthetic mask test compared actual pixels for tile, surface and fixture materials on both renderers at 10, 149, 151, 169 and 171 metres and with streaming disabled. Both matched the original 150/170 m behavior. This cannot verify live Google imagery, loading seams, provider attribution updates, geographic alignment with distant tiles or the production token on an authorized origin. The offline test deliberately blocks external requests. The resulting failed network request is expected. No tile content was retained.
- No actual device-loss recovery, all-day stability, GPU-memory budget, audio listening, long sprint, full district collision sweep or real-phone thermal test is certified. The game is still a simplified browser reconstruction.

## Milestones and decisions

1. **Run and audit.** The two latest experimental archive copies matched by SHA-256. The working tree came from a fresh extraction. Five fixed cameras established a new baseline. The five real views were selected from the project's licensed photo sheets. No production changes were made.
2. **Surfaces and planting.** Baked curb darkening, broad repairs, wheel wear and light falloff into one 2048² WebP data field using 292 curb segments and 291 lamp locations. Kept the scan textures, added fine variations, muted non-HD paint and increased canopy spread. The first 14th Street trial used 1,182 draws and 1,201,493 triangles. Removing the extra foliage emission pass and replacing round shrubs with leaf cards brought that trial to 1,160 draws and 1,011,949 triangles. The newer figures and lamp supports add some geometry back.
3. **Interiors and light.** Added a view-dependent interior layer, weather-aware daylight, low sun, twilight and night. A first night render revealed conspicuous repeated shelving and dark figures. Added closed bays, different lighting patterns, softer glass and three nearby lights on High and Ultra. The latter fade as the nearest lamp set changes. The costly SSR, temporal AA and SSGI remain WebGPU Ultra features. Low omits virtual rooms, detailed guest meshes, theater maps and additional point lights.
4. **Motion and relief.** Blender generated six detailed guest variants. The original lighter models remain available. Close views revealed gaps between the discrete pieces on the curved lamp arms. Added continuous support tubes following the same control points to the near instance geometry. The two theater charts use 18 hemisphere rays per sample against local authored meshes. They approximate ambient occlusion. They do not replace embedded photo textures or add collision. The markups and source scripts are in the ZIP.
5. **Release checks.** Raw PNGs, camera poses, timestamps, renderer metadata, control checks and walk frames are under tools/review/phase2. See the updated handoff section 5 for implementation notes. The older PERFORMANCE.md describes Phase 1.

## Repeat the tests

Start the localhost server described in START_HERE.md. From the game directory in a second terminal use Python with Playwright installed. Set CHROME to your test Chromium executable. Use a Vulkan-capable build for WebGPU. The scripts explicitly request software adapters and block external requests.

```sh
python3 tools/review/benchmark.py trial 'http://127.0.0.1:8123/?adaptive=off&quality=high&time=day' 8
python3 tools/review/benchmark.py mobile 'http://127.0.0.1:8123/?adaptive=off&quality=low' 5 14th-Street Mainstreet
python3 tools/review/benchmark.py rain 'http://127.0.0.1:8123/?adaptive=off&renderer=webgpu&quality=ultra&weather=rain&time=blue' 3 Mainstreet 14th-Street
python3 tools/review/walk_phase2.py walk 'quality=high'
python3 tools/review/walk_phase2.py wetwalk 'renderer=webgpu&quality=ultra&time=blue&weather=rain'
python3 tools/review/control_check.py
python3 tools/review/check_hybrid.py
```

The timing harness discards three opening frames per camera. Each row of samples records start time, draw calls, submitted triangles and main loop duration in milliseconds. Compute successive start differences. Exclude the closing sample when averaging counts and loop times. Equal weights across views give the summary. FPS equals 1,000 divided by the pooled mean interval. Draws include repeat passes. No hardware GPU timestamps were available. The original camera tool used a Playwright screenshot after freezing the last frame. The revised tool captures the canvas directly after the same sample window. Camera controls and UI overlays are hidden only for the matched review.

## Remaining validation

Use a hardware-accelerated browser with adaptive resolution on for gameplay, then at fixed scale for a comparable trace. Repeat the route on a phone. Inspect streaming, attribution, shadow refresh, display rotation and restoration on an authorized non-production environment. Obtain better photographs before relocating lamp bases, adjusting the Mainstreet roof profile or filling unverified storefront bays. No new buildings, lane layout, parked-car locations, collision geometry or production configuration were introduced.
