# Downtown Kansas City • Rendering review
December 15, 2026 | Local experiment | Five matched views in the Power & Light District

**Use WebGL High as the desktop starting point.** On the same software renderer, mean frame time fell 23.4%, submitted draws fell 41.0% and triangles fell 72.5%. Yard House took 2.7% longer per frame, even with fewer draws. The slower result and the noisy load times warrant longer hardware tests. Use Low for touch devices. WebGPU Ultra is an optional visual experiment.

**The 60 FPS target remains unverified on hardware.** Every benchmark used CPU-based SwiftShader on Linux. Even the faster five-view WebGL run averaged 1,035 ms per frame, far above a 16.7 ms budget. Phone emulation tested layout and the touch preset. It cannot establish playability on a phone. No Google tile downloads, decoding or rendering are represented.

## Five-view summary

| Build | Mean frame ms | Effective FPS | Draws per frame | Triangles per frame | JS ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original r186 WebGL | 1,350.8 | 0.74 | 1,043.0 | 2,171,451 | 24.4 |
| Experimental r187 WebGL High | 1,034.5 | 0.97 | 614.9 | 598,126 | 17.4 |
| Experimental r187 WebGPU Ultra | 1,110.8 | 0.90 | 417.5 | 407,380 | 27.5 |

WebGL used headless Chromium 143.0.7499.0 with ANGLE and Vulkan SwiftShader. WebGPU used headless Chromium 158.0.8127.0 with a SwiftShader adapter and a different postprocessing pipeline. Treat the WebGPU figures as a separate trial. WebGPU and WebGL counters differ, especially for compute and full-screen work. No performance advantage can be inferred from the smaller WebGPU counts.

## Original WebGL

| View | Mean ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Midland Theatre | 725.9 | 697.2 | 1,179.5 | 1.38 | 346.0 | 1,615,272 | 13.9 |
| Mainstreet Theatre | 1,388.5 | 1,369.0 | 1,849.6 | 0.72 | 972.0 | 1,935,788 | 37.0 |
| Yard House | 824.3 | 859.5 | 1,288.4 | 1.21 | 960.0 | 1,923,661 | 20.6 |
| 14th Street | 2,258.1 | 2,357.8 | 3,287.0 | 0.44 | 1,790.0 | 2,855,918 | 32.8 |
| KC Live | 1,556.9 | 1,572.7 | 1,987.3 | 0.64 | 1,147.0 | 2,526,614 | 17.6 |

## Experimental WebGL High

| View | Mean ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Midland Theatre | 513.3 | 556.5 | 987.7 | 1.95 | 155.0 | 265,592 | 11.2 |
| Mainstreet Theatre | 967.4 | 1,027.6 | 1,194.9 | 1.03 | 539.6 | 531,118 | 18.9 |
| Yard House | 846.7 | 879.6 | 1,165.1 | 1.18 | 482.0 | 419,468 | 21.0 |
| 14th Street | 1,602.0 | 1,673.8 | 2,481.7 | 0.62 | 1,160.0 | 1,030,973 | 14.9 |
| KC Live | 1,243.1 | 1,330.4 | 1,990.7 | 0.80 | 738.0 | 743,480 | 21.1 |

14th Street saved the most time per frame, about 656 ms, and still submitted the most geometry. The new lamp LOD simplifies the ironwork away from the camera. High reuses the main depth buffer for ambient occlusion and caches directional shadows. Walking, turning and streaming can increase that work substantially. These tests do not isolate the contribution of each change.

## Experimental WebGPU Ultra

| View | Mean ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Midland Theatre | 764.6 | 804.8 | 916.6 | 1.31 | 148.0 | 233,748 | 9.4 |
| Mainstreet Theatre | 1,243.7 | 1,364.8 | 2,167.9 | 0.80 | 546.7 | 559,763 | 55.0 |
| Yard House | 1,109.3 | 973.2 | 1,699.1 | 0.90 | 442.0 | 384,771 | 14.8 |
| 14th Street | 1,463.5 | 1,376.8 | 2,124.1 | 0.68 | 576.0 | 501,268 | 32.1 |
| KC Live | 972.9 | 996.8 | 1,510.0 | 1.03 | 375.0 | 357,352 | 26.3 |

Ultra uses SSGI, screen-space reflections, three shadow cascades and temporal reprojection. The screen-space effects depend on visible data. Watch for edge loss, ghosting around moving people, shimmer on railings and stale detail after abrupt turns. The default WebGL path uses localized probes, SMAA and ambient occlusion on High. Low avoids the post stack.

## Touch emulation • WebGL Low

| View | Mean ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mainstreet Theatre | 317.9 | 19.2 | 1,990.6 | 3.15 | 203.0 | 291,430 | 3.9 |
| 14th Street | 214.3 | 17.0 | 1,577.1 | 4.67 | 562.0 | 709,790 | 5.0 |

The viewport was 390 × 780 CSS pixels, DPR 2, with the game capped at 1.15 for a 448 × 896 canvas. Browser queueing produced bursts of short intervals followed by stalls of up to 1.99 seconds. Using the median alone would give a misleading impression of smoothness.

## Rain spot check • WebGL High

| View | Mean ms | Median ms | Worst ms | FPS | Draws | Triangles | JS ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mainstreet Theatre | 959.3 | 940.8 | 1,180.5 | 1.04 | 794.7 | 836,331 | 24.2 |
| 14th Street | 1,954.8 | 1,490.4 | 3,543.6 | 0.51 | 1,161.0 | 1,030,973 | 29.0 |

Three intervals per view. The wet 14th Street run was about 22% slower than clear and Mainstreet was within 1%. The sample is too short for a general weather cost estimate. Rain is opt-in and Low uses fewer drops.

## Startup

| Run | Setup ready, s | First render submitted, s | Next frame start, s | Encoded resources, MB |
| --- | ---: | ---: | ---: | ---: |
| Original WebGL | 7.74 | 14.38 | 14.41 | 57.80 |
| WebGL High | 4.87 | 8.65 | 8.66 | 58.76 |
| WebGPU Ultra | 3.17 | 8.39 | 8.40 | 61.44 |
| Touch Low | 4.59 | 6.99 | 7.00 | 58.29 |

One navigation per row, local HTTP, fresh browser contexts. Setup readiness is the instrumentation point after scene setup just before resize registration. Submission is when the first render call returned. Neither timestamp measures display presentation. Encoded bytes sum the browser Resource Timing entries at sampling time, excluding the main HTML document and resources without reported bytes. They are unrelated to total ZIP size. The original's separate 14th Street retake submitted in 8.79 s. Startup variability is large enough to preclude a load-speed claim.

## What changed on screen

| Camera | In the matched captures | Remaining limit |
| --- | --- | --- |
| Midland Theatre | Sunlight picks out the stone surround. Darker asphalt and figures give the doors scale. | The pale wall still shows repeated masonry. |
| Mainstreet Theatre | The dome catches directional light. Clouds, shaded foliage and lane posts frame the crossing. | Some overhead structures and windows look flat. Post locations are approximate. |
| Yard House | Glass reflects the surroundings and the brick reads more clearly in the shade. | Storefronts lack interior depth. This was the clear-weather timing regression. |
| 14th Street | Tree and fixture shadows cross the pavement. Darker foliage and banners reduce the original glare. | Several older lamp bases appear in the road. Their positions were retained pending better evidence. |
| KC Live | Contact shading, a less reflective floor in clear weather and small groups help show the scale of the courtyard. | The figures only idle. The canopy and rain exclusion are simplified. |

The grade was judged visually. The comparisons use game renders with the original credited photographic materials. They are not new street surveys. No architecture was inferred to fill gaps in the offline skyline. See CREDITS.md for licensing.

## Test design and stability

- The Playwright harness derives from tools/review/cam.py. It applies temporary review hooks to the served game.js response, hides the interface and player avatar, and fixes position, look target and vertical field of view. All five desktop pairs have identical recorded poses and 960 × 540 buffers. The original 14th Street camera was recaptured to clear an obstruction before pairing. See r186/14th-retake.json.
- Desktop tests used a fixed scale with adaptive resolution off. Per view, discard three opening frames, then measure eight start-to-start intervals on WebGL and six on WebGPU. Each samples row stores frame start time, draw count, triangles and main-thread render-loop duration in ms. The final row closes the preceding interval. Draw and triangle means exclude that closing row. JS time includes possible driver stalls. No GPU timer query was used.
- Each view has equal weight. FPS is 1,000 divided by the mean interval. Counters accumulate across passes per frame. These are submitted triangles, including overdraw and repeat passes. A still camera favors cached shadows. Short runs do not establish sustained frame pacing or thermal behavior.
- Earlier migration checks covered Midland and KC Live. A preliminary WebGPU attempt lost its device before the Vulkan launch settings were corrected. A concurrent duplicate baseline browser also exited early. The reported sweeps completed. No WebGL context losses were recorded in the reported samples, and WebGPU Ultra finished all five views on the WebGPU backend without switching to WebGL.
- With the adapter deliberately unavailable, the page restarted on WebGL. The control check observed movement, a jump and landing, settings, audio context startup, mute, rain and an adaptive pixel-ratio change from 1 to 0.7569. This verifies the audio state only. No listening test was possible.
- The hybrid pixel check passed on both backends with synthetic fragments at 10, 149, 151, 169 and 171 metres and with streaming disabled. This checks local clipping behavior. It cannot establish live tile alignment, label attribution, loading behavior or occlusion. WebGL retains its sample queries. WebGPU reports selection and draw counts only.
- The review browser blocked external requests. An intentionally blocked imagery request can log ERR_FAILED. The production restriction was preserved. Test real tiles only on an authorized origin. Never bake external imagery into the local probes.

## Reproduce the local checks

Serve the extracted downtown-kc folder on port 8123 as described in START_HERE.md. From that same directory in another terminal, use Python with Playwright installed and set CHROME to the local Chromium executable. The review tool forces software rendering. Use a Vulkan-capable Chromium build for the WebGPU checks.

```sh
python3 tools/review/benchmark.py captures 'http://127.0.0.1:8123/?adaptive=off&quality=high' 8
python3 tools/review/benchmark.py ultra 'http://127.0.0.1:8123/?adaptive=off&renderer=webgpu&quality=ultra' 6
python3 tools/review/benchmark.py mobile 'http://127.0.0.1:8123/?adaptive=off&quality=low' 8 Mainstreet 14th-Street
python3 tools/review/benchmark.py wet 'http://127.0.0.1:8123/?adaptive=off&quality=high&weather=rain' 3 14th-Street Mainstreet
python3 tools/review/check_hybrid.py
python3 tools/review/control_check.py
```

The output directory name containing mobile selects the touch viewport. For an original comparison, serve the separate unmodified original folder on the same port instead, run the experimental harness from the experimental directory and omit quality. No on-disk game patch is needed. Raw captures and stats are in tools/review/experiment. The migration and GPU rain trial folders contain intermediate measurements only.

For hardware validation, open the game normally with the fps query flag. Compare a moving route from Mainstreet along 14th to KC Live in clear and rainy weather. Record sustained frame intervals and working memory with a browser performance trace. Include a real phone, screen rotation, a live boundary crossing on an authorized origin and a return after backgrounding the tab. Check for persistent brightness changes, uneven shadows, audio dropouts and GPU device resets.
