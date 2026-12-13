# Downtown KC game: handoff for ChatGPT

Read this whole file before changing anything. It explains how the game is built, what is already finished and checked against real photos, the rules you must keep, and the ordered backlog to push the Power & Light District toward "GTA 6 style" realism.

Live site: https://moorejude4-cmd.github.io/portfolio/downtown-kc/
Repo: moorejude4-cmd/portfolio, branch `main`, folder `downtown-kc/`

Be honest about the target. GTA 6 is a AAA game made by a large studio over many years. This is a browser game built with three.js and free assets. The goal is to get as close as a browser allows: accurate buildings and streets, physically based materials, good light and shadow, and a city that feels alive with traffic, people and sound, while staying smooth on a laptop.

---

## 0. The path to looking like real life (top priority)

**The honest limit.** Hand-built meshes with textures, even good ones, will never look like a photo in a browser. Today only two things look photographic in a browser:

1. **Google Photorealistic 3D Tiles.** These are already used beyond 150 m. Up close at street level they look melted and blurry, which is why the district is hand-built inside 150 m.
2. **3D Gaussian splats captured from the real street.** These are scans made from phone video and photos that render as millions of tiny coloured blobs. They look like the real place, including signs, grime, trees, reflections and thin poles. This is the only realistic route to "looks real" at street level.

**So the plan is splats for what you see, meshes for what you touch.**

### 0.1 Capture (Jude does this on his phone, free)

- **App:** **Scaniverse** (Niantic Spatial). The free tier does unlimited splat capture and processing on the phone, and exports **SPZ** or **PLY** splat files. SPZ is about 90% smaller than PLY.
- **When to shoot:** an overcast day or the same time of day every time, so lighting matches between scans. Early morning means fewer cars and people.
- **How to walk it:** scan one storefront or half-block at a time, roughly 30–60 m. Walk the sidewalk slowly in two passes (facing the buildings, then angled). Overlap each scan with the last one. Do both sides of the street, plus one pass from the curb facing back toward the sidewalk.
- **Privacy:** don't publish recognisable faces or licence plates. Delete people and parked cars from the splat while cleaning it (0.2).
- **Order:** start with the most-seen spots: the KC Live courtyard, 14th St between Main and Walnut, the Midland marquee, and the Mainstreet corner.

### 0.2 Clean and line up each scan

- Open the SPZ or PLY in **SuperSplat** (PlayCanvas's free web splat editor; check its current licence before relying on it):
  - crop away the floaters and the sky;
  - delete people and cars;
  - level the ground.
- Line the scan up with the game. Pick 3–4 matching points (curb corners, building corners, lamp-post bases) in the scan and in the game's local coordinates (section 2). Solve scale, rotation and translation, and save the transform in a `splats.json` manifest: file, position, rotation, scale and bounding box.
- Export as SPZ.

### 0.3 Render the splats in the game

> **Decision (Dec 13, 2026): use one splat renderer, Gaussian Splat Lite.**
> - `gaussian-splat-lite` is Apache-2.0, v1.11, on npm, and runs on WebGL2 and WebGPU.
> - It loads the PLY and SPZ files from Scaniverse.
> - It is also the renderer behind `3d-tiles-rendererjs-3dgs-plugin`, which draws Cesium's splat tiles.
> - Using it for both means only one library to ship. It needs three.js **r187** or newer, so upgrade from r186 first.
> - Spark (below) is the fallback only if Gaussian Splat Lite fails a test.

- Use **Spark** by World Labs: an MIT-licensed Gaussian splat renderer for three.js. It draws splats and normal meshes in the same scene, sorted correctly, reads PLY, SPZ, SPLAT, KSPLAT and SOG, and runs on WebGL2 including phones. It needs three.js r179 or newer; this game is on **r186**. **Spark 2.0** adds level-of-detail streaming for very large splat worlds, which is what a whole district needs.
- Load each scanned block as a `SplatMesh` from `splats.json`, and only when the player is near it, as `hybrid.js` already does with landmarks.
- Where a scan exists, hide that block's visible HD meshes, but **keep them as invisible collision**, so the player still walks on curbs and bumps into walls.
- Where no scan exists yet, the current HD meshes stay. The game should look complete at every stage.

### 0.4 What splats can't do, and how to cover it

- **Lighting is baked in.** A scan keeps the light it was shot in, so a real night mode needs night scans, or Spark's relighting (World Labs says Spark supports relighting; check how well it works before promising night mode). That is why the time-of-day work (B4) is lower priority than scanning.
- **Moving things** (traffic, streetcar, pedestrians, the player) stay as meshes. They need realistic models, PBR materials and good shadows, or they'll look pasted on top of a photo. Lighting on the meshes should match the scan (sun direction and colour, overcast or sunny).
- **File size and speed.** Stream per block, use SPZ, cap how many splat blocks load at once, and add a quality setting.
- **Big-area alternative: Cesium ion turns photos into splats, free (checked Dec 13, 2026).**
  - **What's free:** the Community plan (free, personal and non-commercial use, which fits this game) includes Reality Modeling, labelled a Technology Preview, with **20 gigapixels a month**. That's about 1,600 photos from a 12 MP phone camera, or about 400 at 48 MP.
  - **Quotas:** the pricing page lists 10 GB storage and 15 GB a month of streaming. Another Cesium page says 5 GB, so assume 5 GB to be safe.
  - **Steps:**
    1. My Assets → Add Data.
    2. Upload the photos or a ZIP of them.
    3. Choose "Photos (for 3D reconstruction)".
    4. Tick Gaussian splats as an output (alongside the default mesh).
    5. Upload.
    The sample dataset takes about an hour to process.
  - **Capture rules from Cesium:**
    - one camera at a fixed focal length, no zooming or lens switching;
    - move through the space rather than turning in place;
    - several passes at different heights and distances;
    - strong overlap between photos;
    - no motion blur;
    - as few people, cars and wind-blown leaves as possible.
  - **Getting the splats into the game (checked Dec 13, 2026):**
    - **The current tiles code can't draw splats.** `vendor/tiles.js` has no Gaussian splat code at all; I searched the bundle.
    - **The fix is the open-source `3d-tiles-rendererjs-3dgs-plugin`** (Apache-2.0, v0.3.1, github.com/WilliamLiu-1997/3D-Tiles-RendererJS-3DGS-Plugin). It adds splat tiles to the same 3DTilesRendererJS library this game uses.
    - **It reads the same format Cesium writes.** It handles the glTF extensions `KHR_gaussian_splatting` and `KHR_gaussian_splatting_compression_spz_2`. CesiumJS 26.7 reads exactly those two names, so tiles from Cesium ion are in the right format.
    - **It works with the game's current WebGL renderer** (WebGL2), as well as WebGPU.
    - **Required upgrades:**
      - three.js r186 → **r187**, the plugin's minimum;
      - 3DTilesRendererJS → **0.5.x** (latest 0.5.4);
      - add **gaussian-splat-lite ≥ 1.6** (Apache-2.0), which does the splat drawing.
      After the upgrade, re-test everything (tiles, the hybrid 150 m switch, the post-processing).
    - **Downloading:** ion's **Archives** feature (free and paid accounts) gives a ZIP download of any asset you uploaded. Turn on "Make available for download" in the asset panel. For a splat asset the ZIP is a 3D Tiles tileset of `.glb` files, not a PLY. That's fine, because the plugin reads it.
    - **Two ways to use it:**
      1. Host the unzipped tileset in this repo. No ion streaming quota is used and no token change is needed, but keep each file under GitHub's 100 MB limit and the site under 1 GB.
      2. Stream it from ion. That uses the 15 GB/month quota, and Jude must add the new asset ID to the token's scope.
      Archives count toward ion storage, and Cesium requires attribution when showing downloaded content: add "Reconstruction: Cesium ion" to `CREDITS.md`.
    - **Known ion issue:** forum reports show *uploaded PLY* splats rendering broken or jagged in ion. Photo reconstructions don't go through that upload path. If a result looks wrong, retile the asset in ion first.
  - **The token:** a new ion asset streamed from ion means Jude must add that asset ID to the token's scope himself in Cesium ion. Keep the Allowed URL restriction exactly as it is.
  - Never upgrade to a paid plan.

### 0.5 Make the meshes as real as possible too

- Port rendering to three.js's **WebGPURenderer** (keep WebGL as a fallback). In r186 it includes:
  - **SSGINode**: screen-space bounce light;
  - **VXGINode**: steadier bounce light than SSGI, WebGPU only;
  - **TRAA**: temporal anti-aliasing for stable, film-like edges;
  - **SSR**: screen-space reflections.
- Do this after the first splat blocks are in, and match the grade to the scans.

---

## 1. Rules that always apply

1. **Never undo existing work.** Every change in section 4 was checked against street photos. If something looks wrong to you, check it against real photos first and explain why before you replace it.
2. **Keep the Cesium token restricted.** `ion-config.js` holds a public Cesium ion token. Its Allowed URL is `https://moorejude4-cmd.github.io` and it is scoped to asset 2275207. Never loosen or remove that restriction, never paste the token anywhere else, and never add another token to the repo.
3. **Keep the Mapillary token out of the repo.** Jude has a Mapillary client token (read-only) for street photos. Ask him for it when you need it, keep it in a local file outside the repo, and never commit it.
4. **Free only.** Don't add paid services, paid assets or anything that needs a credit card. The free Cesium plan is in use.
5. **Licences.**
   - Use CC0 assets wherever you can: Poly Haven, ambientCG, Quaternius, Kenney.
   - CC-BY is fine, but put the credit in `CREDITS.md`.
   - No ripped game assets.
   - No unlicensed Sketchfab models.
6. **Copyright and trademarks.**
   - Murals, song lyrics and sports team logos must be original stand-ins.
   - Business signs are plain-text names only, with no logos.
   - Don't recreate the NREIG logo.
7. **Google 3D tiles are streamed only.** Never trace, download, cache or bake Google tile geometry or textures into the game.
8. **Privacy.** Don't put anyone's name or GitHub username in User-Agent strings or request headers.
9. **Verify, don't guess.** When something is not verified, say so plainly. Each building or street change should name its source (photo, Wikipedia, NRHP and so on) in a comment at the top of the build script.
10. **Deliver as a ZIP.** After every change, rebuild the ZIP of the whole `downtown-kc/` folder and give it back to Jude, so the next session starts from the latest version.

---

## 2. How the game works

### Files (all in `downtown-kc/`)

| File | What it does |
|---|---|
| `index.html`, `game.js` | Renderer setup (ACES tone mapping, PCF soft shadows, fog), player loop, camera |
| `live-render.js` | HDRI environment (`assets/kloofendal_48d_partly_cloudy_puresky_2k.hdr`), post-processing: GTAO, UnrealBloom, SMAA, a custom OutputPass grade |
| `light-bloom.js` | Selective bloom for emissive signs |
| `hybrid.js` | Blends the local model and Google tiles: within **150 m** of the player only local geometry draws; beyond that Google tiles draw. Landmark groups are hidden past 170 m. |
| `photo-city.js`, `tiles.js` (vendor) | Google Photorealistic 3D Tiles through Cesium ion (streamed) |
| `world.js` | Loads `Downtown_KC.glb` (the base city model) and every HD asset. `HD_REPLACED` lists base-model nodes hidden because an HD asset replaces them. The HD file list is the array of `*_hd.glb` names. Also builds crosswalks, banners and parked cars. |
| `district.js` | Procedural storefront glass. `HD_GROUND` lists boxes (glTF x0,x1,z0,z1) where generic storefronts are skipped because an HD asset has its own. |
| `finishes.js`, `district-materials.js`, `facade-uv.js` | Materials for base-model nodes |
| `street-level.js` | Streetcar rails and street-level props |
| `character.js`, `controller.js` | Player avatar (`Jude_v7.glb`, Avaturn) and controls |
| `geo-frame.js` | Coordinate conversion |
| `vendor/` | three.js **r186** and addons, 3D Tiles renderer, Draco and Basis decoders |
| `tools/blender/` | Python scripts (Blender's `bpy` module) that build every `assets/*_hd.glb` |
| `tools/review/` | Playwright screenshot and photo-audit scripts plus `debug-hooks.patch` |

### Coordinates (get these right or everything lands in the wrong place)

- **glTF / Downtown_KC.glb:** x east, z south. **Blender** = (x, −z).
- **Game local** (what the player uses): rotate by 0.9979749486°, scale by 1/0.9998305077, translate x+100.046, z−104.4994.
  - local x = x′·cos a + z′·sin a
  - local z = −x′·sin a + z′·cos a
- **Lat/lon to local** (verified):
  - project to UTM 15N (EPSG:26915);
  - x′ = (E − 363177.9693332832)·SC and z′ = (4328818.989251618 − N)·SC, with SC = 1/0.9998305077;
  - then rotate as above.
  - Check: the origin lands at (0,0).
- **Local to Blender:** see the `B()` function at the top of `tools/blender/build_okc.py`.
- **Street centrelines** (local, approximate):

  | Street | Local position |
  |---|---|
  | Main | x ≈ −93 |
  | Baltimore | x ≈ −185 at 12th, −193 near 14th |
  | Walnut | x ≈ 2 |
  | Grand | x ≈ 92 |
  | 12th | z ≈ −243 |
  | 13th | z ≈ −83 (slants) |
  | 14th | z ≈ 58 |
  | Truman | z ≈ 190 |

  The 13th St, Baltimore and Main lines used by the Blender scripts are written as small functions at the top of `build_mid.py` and `build_1300.py`.

### How an HD asset is made and loaded

1. A Blender script (run as `python3 script.py` with the `bpy` module, not `blender -b`) generates textures with cairo/OpenCV, builds meshes and exports `assets/<name>_hd.glb`.
2. Object names follow `HD <Building> - <part>`. `world.js` parents each mesh under that building.
3. Parts whose label matches `canopy|soffit|interior|sign|blade|garage|rod|pylon` get no collision. Everything else becomes collision triangles.
4. To replace a base-model building:
   - add its node name to `HD_REPLACED` in `world.js`;
   - add the new file to the HD list;
   - if it has its own ground floor, add an `HD_GROUND` box in `district.js`.
5. The scripts use absolute paths like `/home/claude/hd/...`. Change them to your own folders. Textures are regenerated by the scripts.

### How to check work (do this for every change)

- Serve the folder locally (`python3 -m http.server 8123`).
- Apply `tools/review/debug-hooks.patch` to a **copy** of `game.js`. It exposes `window.__dbg` and a `window.__cam` override for screenshots. Never ship the patched file.
- `tools/review/cam.py` takes screenshots from any camera position.
- `tools/review/audit.py` and `adhoc.py` pull a Mapillary photo and screenshot the game from the same position and heading, side by side.
- `groundprobe.py` and `camprobe.py` raycast to find which node is under a point.
- Compare with real photos before saying something is done. Google tiles fail in headless test browsers, so the far skyline is empty in tests but fine live.

---

## 3. Area covered

The Power & Light District, roughly 12th St to Truman Rd and Baltimore to Grand, plus the T-Mobile Center. Outside that, Google tiles fill the view beyond 150 m. Inside 150 m, anything not modelled locally is empty ground. Known gaps: west of Baltimore, and north of 12th.

---

## 4. Finished and checked against photos (don't redo)

| Asset | What |
|---|---|
| `mainstreet_hd`, `mainstreet_marquee_hd` | Mainstreet theatre: terra cotta, frieze, leaded glass, arched window, blue LED corner marquee |
| `president_hd` | Hilton President |
| `powerlight_hd` | Power & Light Building (Art Deco) |
| `hrblock_hd` | H&R Block curtain wall with sign recesses |
| `onelight_hd`, `threelight_hd`, `twolight_hd` | One / Three / Two Light |
| `rows_hd` | 1500 blocks of Grand and Walnut facades |
| `kclive_hd`, `kclive_court_hd` | KC Live courtyard: stage at the south end, screen, hoop, fire pits, seating |
| `streets14_hd` | Per-storefront canopies on 14th |
| `midland_hd` | Midland Theatre complex at the NW corner of 13th & Main, Midland Building at the Baltimore end, West 13th and Baltimore streets |
| `block1300_hd` | South side of 13th west of Main: Yard House corner, grey box, charcoal box with blade sign, beige corner tower |
| `plapts_hd` | Power & Light Apartments at the SW corner of 13th & Baltimore |
| `okc_hd` | One Kansas City Place (42 floors, 189.9 m roof, 199.3 m antenna) with granite podium, plus 12th St from Main to Baltimore |
| `tmobile_hd` | T-Mobile Center dark mosaic skin |
| `streetcar_ocs_hd` | Streetcar overhead wires and poles |
| `street_details_hd` | Mid-block zebra on Main, wayfinding signs, kiosk, LED disc screens at 14th & Grand, all-way stop at 14th & Walnut |
| `double_yellow_hd` | Double yellow centre lines |
| `cars_hd` + `parked-cars.json` | 65 parked cars |
| `world.js` | Intersection-only brick crosswalk paving (mid-block zebras kept), navy banners on Grand, red elsewhere |

---

## 5. Backlog, in order

Each task lists the goal, how to do it, and how to know it's done. Do them one at a time, verify, rebuild the ZIP.

### A. Finish getting the district accurate (do first, cheapest wins)

1. **Yellow streetcar lane posts on Main.** Photos were checked by Claude on Dec 13 using Mapillary 2019 photos 1221521698307744, 490512065427363 and 135293685212742, so you don't need to find photos yourself.
   - **What they are:** yellow flexible delineator posts, about 1 m tall and 8 cm across, with white reflective bands near the top.
   - **Where they stand:** on the double yellow centre line of Main, in short rows on the approach to each intersection:
     - a row of 2–3 just south of 12th St;
     - 1–2 just north of 13th St;
     - a row of about 5 just north of 14th St.
   - **Spacing:** about 5–6 m apart, starting a few metres back from the crosswalk.
   - **Positions:** Mapillary GPS is off by up to about 10 m on Main, so place them by street features (centre line, crosswalks), not by photo coordinates.
   - **Separate thing:** white posts (not yellow) stand on the curb-lane edge beside the mid-block curb bulb-outs between 12th and 13th.
   - **Build:** add both as instanced meshes in `street_details_hd`, with no collision (name them `... rod`).
2. **DONE (Claude, Dec 13): kiosk at 14th & Main.**
   - The real kiosk is a silver column with a dark directory panel and a blue dome (Mapillary 2019, photo 297262138552039).
   - The 15 m "Corner tower" that `district.js` drew on that corner was hiding it. It has been removed (`TOWERS_REMOVED`), and the kiosk was rebuilt in `street_details_hd`.
   - Before keeping the other three corner towers in `district.json` (`towers`), check them against photos too.
3. **Parking on 14th St and Grand.**
   - Both streets are modelled narrower than reality (14th is 7 m), so the real parallel parking on both sides doesn't fit.
   - Widen the roadway in the base model area (or overlay HD road and curbs).
   - Move the curbs, then add parked cars from `parked-cars.json`.
   - Check against Mapillary on 14th.
4. **Traffic signals and street signs.**
   - Add mast-arm signals, pedestrian signals, street-name blades and one-way, no-turn and parking signs at every intersection.
   - Place them from Mapillary photos, and use the real arm direction.
   - Plain text only on the signs.
5. **Street furniture, from photos:** fire hydrants, trash and recycling cans, bollards, benches, bike racks, newspaper boxes, parking pay stations, tree grates, manhole covers and utility boxes. Use instancing.
6. **Streetcar stops.**
   - Model the KC Streetcar platforms in the district: canopy, shelter, ticket machine, raised platform edge.
   - Verify the stop names and positions on kcstreetcar.org before naming them.
7. **One Kansas City Place crown.**
   - The crown glows red, white and blue at night.
   - Add emissive crown bands that switch on with night lighting (see B4).
   - Refine the crown tiers if a clearer photo is found.
8. **Close the holes inside 150 m.**
   - West of Baltimore (Muehlebach, KC Club, etc.) and north of 12th are empty up close.
   - At minimum, add simple massing with correct heights and facade colours and the ground or roads, so walking near the edge doesn't show a void.
   - Better: HD facades from photos like the rest.

### B. Rendering quality (the biggest "GTA" jump)

1. **Ground and wall materials:**
   - Swap the flat procedural textures for photoscanned PBR sets from Poly Haven and ambientCG (both CC0): asphalt, concrete sidewalk, brick, limestone, granite.
   - Use albedo, normal and roughness maps at 1–2K.
   - Compress to **KTX2 / Basis** (the decoder is already in `vendor/basis`).
2. **Decals** (CC0 or self-made) layered with polygon offset: road cracks, oil stains, patched asphalt, worn lane paint, manholes, gum spots, puddles, grime at the bases of walls.
3. **Shadows:**
   - Replace the single shadow map with **cascaded shadow maps** (`CSM` from the three.js r186 examples, `examples/jsm/csm/`), so shadows are sharp near the player and still reach far.
   - Keep `shadowMap.autoUpdate=false` and update only when the sun or player moves enough.
4. **Time of day and night:**
   - Animate the sun direction, sky, HDRI intensity and fog colour.
   - At night: emissive windows (random lit and unlit), the streetlight glow already in bloom, neon and LED signs (Mainstreet marquee, KC Live screen, T-Mobile LED discs), headlights and tail lights.
   - Light probes or a baked light-map pass for streetlight pools on the ground.
5. **Fake interiors behind windows** (interior mapping). This shader trick makes rooms appear behind glass with no extra geometry; it's the same trick used in Marvel's Spider-Man.
   - `three-fenestra` (MIT, a MeshStandardMaterial subclass)
   - `github.com/mohsenheydari/three-interior-mapping`
   - Use it on storefronts and office windows.
6. **Reflections:**
   - Wet-road and glass reflections with `SSRPass` (three.js examples) or planar reflection for wet streets.
   - Raise the env-map intensity on glass towers.
   - Add a rain mode: wet road roughness, puddle decals, rain particles, sky darkening.
7. **Atmosphere:** height fog, light shafts or god rays at low sun, subtle haze on distant tiles, lens flare (three.js `Lensflare` addon) for the sun.
8. **Anti-aliasing and grading:**
   - Try `TAARenderPass` for stable edges at rest.
   - Add a colour-grading LUT (`LUTPass`) tuned to match real KC photos: warm afternoon, cool shadow.
   - Keep the existing GTAO.
9. **Performance budget:**
   - Keep 60 fps on a mid laptop and 30 fps on a phone.
   - Use InstancedMesh or BatchedMesh for repeats.
   - Merge static meshes per material.
   - Add LODs for towers.
   - Add a quality toggle (low / medium / high) that turns SSR, CSM cascades and AO up or down.

### C. Life in the city

1. **Traffic:**
   - Build a lane graph from the real streets (directions: 13th is one-way westbound west of Main; check every street on Mapillary).
   - Cars follow lanes, stop at signals and stop signs, keep distance, and park or unpark.
   - Signals cycle in sync with the B-section signal meshes.
   - Car models: CC0 where possible (Poly Haven, Kenney for fallback); CC-BY with credit is allowed.
2. **KC Streetcar:** an animated streetcar running the Main St tracks, stopping at the stops in A6. Use an original model in the real livery colours, with no logos.
3. **Pedestrians:**
   - Crowds on sidewalks and crosswalks that wait for signals, plus idle groups at KC Live, outside the Midland before shows, and at the T-Mobile Center.
   - Use skinned instancing or a few dozen animated characters with LOD.
   - Animations: Quaternius Universal Animation Library (CC0).
   - Characters: CC0 city character packs.
4. **Sound:** city ambience (traffic hum, distant sirens, crowd murmur, music bleeding from KC Live), streetcar bell, footsteps on different surfaces. Use CC0 sounds from Freesound (filter by CC0), with positional audio in three.js.
5. **Events** (optional): a KC Live concert night with crowd and stage lights; game night at T-Mobile with crowds.

### D. Player

1. Retarget Quaternius animations (idle, walk, jog, sprint, turn) onto `Jude_v7.glb`. Add foot IK on stairs and curbs if possible.
2. Camera feel: collision, smoothing, slight head bob, sprint FOV.
3. Optional: enter and drive a car on the lane graph, using the same collision triangles.

---

## 6. Prompts Jude can paste, one per session

Before every session: **upload the latest ZIP first**, then paste one prompt.

**Splat track (the top priority, section 0):**

- S1. "Read HANDOFF_FOR_CHATGPT.md section 0. Upgrade three.js to r187 and add the Gaussian Splat Lite renderer (see the Decision box in 0.3) to the game, with a `splats.json` manifest, loading by distance, and the hide-meshes-but-keep-collision switch. Test it with one free sample SPZ, not committed. Give me the ZIP."
- S2. (Upload a Scaniverse SPZ with the ZIP.) "Read HANDOFF_FOR_CHATGPT.md section 0. Clean this scan (remove people, cars and floaters), line it up with the game using 3–4 matching points, add it to `splats.json`, and show me screenshots of the scan in game from street level. Give me the ZIP."
- S3. Repeat S2 for each new scanned block.
- S4. "Read HANDOFF_FOR_CHATGPT.md section 0.4–0.5. Make the meshes (cars, streetcar, people, player) match the lighting of the scans, then start the WebGPURenderer port with SSGI and TRAA, keeping WebGL as a fallback. Screenshots and the ZIP."

**Mesh track:**

1. "Read HANDOFF_FOR_CHATGPT.md in this ZIP. Do backlog A1 and A2 (yellow lane posts on Main, move the 14th & Main kiosk) using real photos. Follow section 1 rules. Show me before/after screenshots and give me the updated ZIP."
2. "Read HANDOFF_FOR_CHATGPT.md. Do backlog A4 and A5 (traffic signals, street signs, street furniture) placed from real photos. Before/after screenshots and the updated ZIP."
3. "Read HANDOFF_FOR_CHATGPT.md. Do backlog A3: widen 14th St and Grand to real widths and add parallel parking both sides. Before/after and the ZIP."
4. "Read HANDOFF_FOR_CHATGPT.md. Do backlog B1 and B2: CC0 photoscanned PBR materials and decals, compressed to KTX2. Keep the fps budget. Before/after and the ZIP."
5. "Read HANDOFF_FOR_CHATGPT.md. Do backlog B3 and B4: cascaded shadows, then time of day with a real night mode (lit windows, signs, crown lights). Before/after day and night, and the ZIP."
6. "Read HANDOFF_FOR_CHATGPT.md. Do backlog B5 and B6: interior mapping on windows, SSR or wet-road reflections and a rain toggle. Before/after and the ZIP."
7. "Read HANDOFF_FOR_CHATGPT.md. Do backlog C1 and C2: traffic on a lane graph with working signals, and the streetcar on Main. Short screen recording or screenshots, and the ZIP."
8. "Read HANDOFF_FOR_CHATGPT.md. Do backlog C3 and C4: pedestrians and city sound. Screenshots and the ZIP."
9. "Read HANDOFF_FOR_CHATGPT.md. Do backlog A6, A7 and A8: streetcar stops, One KC Place crown lights, and fill the empty areas west of Baltimore and north of 12th. Before/after and the ZIP."
10. "Read HANDOFF_FOR_CHATGPT.md. Do backlog B7–B9 and D: atmosphere, grading, quality toggle, performance pass and player animation. Report fps before and after, and give me the ZIP."

If a task is too big for one session, finish a clean part of it, say exactly what is left, and update section 5 of this file before giving back the ZIP.

---

## 7. Sources used so far

- Mapillary street photos (2018–2024) for the facades, streets and signs listed in section 4.
- Wikipedia and NRHP listings for the Midland, the Power & Light Building, One Kansas City Place and the Hilton President.
- CTBUH and Skyscraper Center for One Kansas City Place heights.
- powerandlightdistrict.com, threelightkc.com and twolightkc.com photos for the residential towers.
