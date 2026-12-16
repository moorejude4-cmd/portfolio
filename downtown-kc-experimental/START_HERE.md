# Downtown KC | Experimental walk

This is an independent local copy of the December 15 build. Keep it separate from the production checkout. The original deployment and the URL restriction on imagery remain in place.

## Start a walk

Extract the ZIP. In the extracted downtown-kc directory start a static server.

```sh
python3 -m http.server 8123 --bind 127.0.0.1
```

Open [the walk](http://127.0.0.1:8123/) in a current browser. Use localhost or a secure context for WebGPU. Opening index.html directly from disk prevents module and asset loading. The local model is playable when live imagery is unavailable. Expect an imagery status notice and missing distant buildings on localhost. Keep the production-only token as supplied.

Select **Settings** on the start screen. To try the full experimental pipeline on capable hardware, select **WebGPU** and **Ultra** or open [the Ultra walk](http://127.0.0.1:8123/?renderer=webgpu&quality=ultra). For rain with lower cost, open [WebGL High in rain](http://127.0.0.1:8123/?quality=high&weather=rain).

| Control | Action |
| --- | --- |
| W A S D, mouse | Walk and look |
| Shift, Space, Esc | Run, jump, release pointer lock |
| G | Open settings |
| R | Toggle rain and clear weather |
| M | Mute or restore sound |
| Touch | Start, move with the left stick, drag to look, Run and Jump on the right |

Audio starts with a user gesture. Changes to weather, sound and adaptive resolution apply in place. Selecting another preset or renderer restarts at the original spawn. The browser address retains applied panel settings. Shortcuts change the current session. Add the fps query flag to show the original FPS meter.

## Choose a quality setting

| Preset | Rendering |
| --- | --- |
| Low | Touch default. Single 768 px shadow, direct render, reduced crowd radius and rain count. WebGL uses canvas MSAA. |
| Medium | Single 1536 px shadow, selective bloom, SMAA, atmospheric sky and wet surfaces. |
| High | Desktop default on WebGL 2. Two 1536 px shadow cascades, localized reflections, half-resolution ambient occlusion, selective bloom and SMAA. |
| Ultra | Three 2048 px cascades. WebGL keeps GTAO and SMAA. WebGPU adds half-resolution SSGI and SSR and swaps SMAA for temporal reprojection. |

The side-by-side comparison uses fixed resolution. Gameplay scales resolution with frame time by default. Phone-class controls start at up to 1.15 device pixels per CSS pixel. The desktop cap is 1.5 on High. The adaptive controller targets 30 and 60 FPS respectively. These are targets only. WebGPU is opt-in. Failure to initialize, device loss or a caught rendering error requests a fresh WebGL page. Start at Low if GPU memory is limited. If necessary use [explicit WebGL](http://127.0.0.1:8123/?renderer=webgl&quality=low).

## Where to look

From spawn, walk west on 14th toward Main for the Mainstreet Theatre. Follow Main north past Yard House to Midland. Head east on 14th past Walnut to KC Live. Compare sky detail and tree shadows in clear weather, then switch to rain for wet paving. Passing showers cycle over about 110 seconds.

See PERFORMANCE.md for results, HANDOFF_FOR_CHATGPT.md for the constraints and technical notes, and CREDITS.md for material sources. The unedited review screenshots are under tools/review/experiment.
