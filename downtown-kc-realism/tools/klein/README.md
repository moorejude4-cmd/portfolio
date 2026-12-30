# Klein buildings

One command repaints a building with FLUX.2 Klein and projects it onto the game's own geometry.

1. Upload the game folder to the Modal volume `klein-buildings` as `/game` and deploy `run.py` once (`modal deploy run.py`).
2. Start it with an id and the building's name on its sign: `modal.Function.from_name('klein-buildings','building').spawn('insomnia',name='Insomnia Cookies',limit=3)`. It surveys the running game and writes `buildings/<id>.json` itself (`new.py`). It writes `/work/<id>/log.txt` while it runs, `/work/<id>/time.json` at the end, and stops itself at the dollar limit.
3. Copy `/game/tools/klein/buildings/<id>.json`, `/game/assets/klein/<id>`, `/game/assets/klein/buildings.json` and `/game/assets/ktx14` back into the game.

Several buildings of a block at once: deploy `block.py`, then `block.spawn(['bristol','insomnia'],reuse=False,limit=3,minutes=45)`. It works in its own copy of the game, `/block/game`, results in `/block/work`.
- The game is opened once per hour of the day, and once more to measure frame cost, however many buildings there are (`camera.py`). New paint goes into the open game in a fraction of a second. The hooks for that are added on the way into the pipeline's browser, the game's own files stay as they are.
- `names={'chophouse':'801 Chophouse'}` sets up buildings without settings first (`survey.py`), `only='survey'` stops after that. See "What runs by itself" below.
- `blockrun.py` holds the order of work. `reuse=True` takes the Klein pictures that exist in `/work/<id>`. `reuse=False` makes every picture new: pictures stored next to the settings are not used either (Bristol has three), and the report counts pictures that were not made in the run. `verify=False` leaves out frame cost and the runs.
- Neighbours on the same side of the street, centres up to 12 m apart, share one set of reflection pictures. Not tried on a real pair yet: Bristol and Insomnia face each other.
- Two pictures in one pass take Klein as long as two passes, the card is full with one. So pictures go one after the other, without gaps.
- The clock, the openings of the game and the cost in the report count from the first start, also after a restart.
- `cost=False` leaves out the frame cost measurement and uses that machine for openings instead.
- After changing `camera.py` stop the camera machines: they keep the copy they started with. A stopped run can leave its coordinator behind, which holds one of the five machines.
- The rules below apply. `redo='solve'` repeats a stage for every building, `redo='solve:bristol'` for one.

What runs by itself, and which file does it:
- `survey.py` settings from geometry alone: which part is the wall, its plane, its ends to the centimetre, height with coping, material and colour in words for Klein, planters, the far side of the street. It stops half way to the next shop. A wall around the corner becomes a front of its own, `ID-left` or `ID-right`, in a frame turned by 90 degrees, as far as the wall goes. A part of the shop behind a step in the wall becomes `ID-wing` if the shop's own sign hangs there. A building's settings file can still be changed by hand, nothing has to be.
- `camera.py` takes whatever stands in front of a wall out of the photographs by position, not by name, and puts it back afterwards. A picture that comes back blank is taken again.
- `place.py` finds a free spot for the two reflection cameras.
- `guard.py` compares every Klein picture with the game, throws out bad ones and marks spots that were made up. `mend.py` lets Klein paint only those spots again, two rounds at most. What is left counts 3% in the projection, so another view fills it. `mend.py stale` finds pictures whose photograph has changed.
- Pictures from an earlier run are used again if camera, settings and game are the same (`kept` in `blockrun.py`, `pictures.sig`).
- `bake.py` fades the paint out where a wall goes on past the building, and keeps side walls at the front's brightness. `solve.py` finds out what really wears the paint and leaves the rest out of the light match.
- Every surface of the building gets paint or, where no picture shows it, the colour of the same material's paint (`tone` in `building.json`): reveals, soffits, the wall behind awnings. The wall behind things that stand off it gets a patch of its own.
- `level.py` measures bare and painted wall at each hour and sets one number per hour, so the paint is as bright against the bare wall at night as by day.
- `verify.py` looks the result over: visible parts without paint, brightness against Klein, light at five hours, blocked reflection cameras, a run past the front. `verify.json` says passed or lists the problems. Buildings with problems are reported, not repaired.

The whole city at once (29 December, second session; checked on geometry and saved data, not on a new Klein run):
- `citygeo.py` exports every triangle of the game in one opening, about 16 s, and stops before the first frame. `city.py` holds it, `cut()` hands out the surroundings of one building, so no building needs an opening of its own for its survey.
- `new.py` finds the frame of any shop: the four street directions, or a frame of its own for a corner at an angle. Before, only shops facing north or south worked, 14 of 51. It also turns the survey grid into game metres exactly: the old shortcut was off by up to 4 m far from Bristol.
- `fronts.py` turns a stretch of street into flat fronts: recesses deeper than 0.9 m, slanted and curved walls become pieces with a frame each. No business name needed.
- `strips.py` joins neighbouring fronts into strips and checks, from where players stand, how much of a building the planned pictures show. `choose.py` picks the fewest cameras for a strip. `route.py` decides what a wall gets: pictures of its own, an existing Klein material, or shared reflections only.
- `reuse.py` measures how much a repeated material shows. The same layout is in `gpu.js` (`reusePaint`), switched on with `?reuse=on`, off by default.
- `estimate.py` works out hours and dollars from the measured pieces of the 29 December run.
- In the game: `gpu.js` takes a building's numbers as uniforms, `klein14.js` reads one index (`index.py` writes `assets/klein/city.json`), keeps small far copies, brings full pictures in by distance with a limit, packs them on the graphics chip and shares reflections between walls (`reflect.from`).
- `python tests/test_city.py` tests all of it on made up walls; with `KC_CITY=...` also on the real city.
Blocker: with all 410 fronts claimed (stand-in pictures, `synth.py` in the session folder) at least one material asks for 17 sampled textures, the standard limit is 16, and the game falls back to WebGL. Six walls are fine. Find that material, or put guide and paint into one texture, before more than a few blocks are added. City-wide memory is not measured for that reason.
Not connected yet: `blockrun.py` still plans one front at a time. It has to take its fronts and cameras from `route.py`.

Gates and tests (none of them needs the game or a graphics card):
- `gate.py photos` after the photographs and before Klein, `gate.py paint` after the projection, `gate.py light` after the light match. A building that fails is left out with the reason in the log, the others go on.
- `lookup.py` is the shader's choice of paint written out in numpy. It must be changed together with `kleinPaint` in `gpu.js`.
- `simulate.py` puts a new projection into the light measured in older pictures. An estimate, not a render.
- `python tests/memory.py` loads and drops pictures 240 times and fails when the browser's graphics process keeps growing.
- `python tests/test_klein.py` runs every failure of 29 December as a test on small made up walls.

Causes found on 29 December, corrected, checked on saved data, not rendered yet:
- 'tree' was found in 'Street': `181 East 14th Street` (Blue Sushi's return wall) and `14th Street Walnut brick bays` counted as plants. All words are in `names.py` now, whole words only.
- Blue Sushi's brick: its picture was stored in a way that could not be read, so the brick counted as white and was painted five times too bright. Unknown colours now come from the photographs, and two parts with the same name no longer share one colour.
- Klein's photograph was taken as the absolute brightness. The painted wall now gets 2.2 times the bare wall at most (`LIFT` in `solve.py`), one factor for the whole building.
- BRGR's awnings: the game looked up their lower half in a patch that did not hold it. A patch now holds everything that is looked up in it. Undersides no longer take the paint of the wall behind.
- 801's stone band: hidden from the photographs because nothing said it belonged to the building (`keep` in `survey.py`). Its good pictures failed the check because of the restaurant behind the glass (`guard.py`).
- `level.py`: number type and half written file.

Open: a narrow end face of Blue Sushi's return wall comes out streaked. The gates inside `blockrun.py` have not been through a run. A run past the front, frame cost and memory: not measured since.

## A whole block without settings by hand (29 December, late)

`block.spawn([],area='near:0,-60,45',reuse=False)` plans every wall within 45 m of a spot, or `area='221,232'` for wall numbers. Steps, all from geometry saved once for the city (`/v/block/city`, made by `citygeo.py` if it is missing): `fronts.py` flat pieces at any angle, `strips.py` neighbours in a row, `choose.py` fewest cameras, `route.py` picture / shared material / glass, `fill.py` a second look at spots nobody saw, `blockplan.py` one settings file per front.
- A picture that shows two walls is painted once. The other wall has it as `from` in its views and lays it on after its own (`lend` in `blockrun.py`). Neighbours never wait for each other's own rounds.
- `lenders`: the wall in the middle of a group lends its reflections, the file is stored once (`reflect.from`).
- `tests/rehearse.py CITY_FOLDER AREA` runs all of it on this computer with drawn pictures and a stand-in for Klein. It proves that the steps fit together, nothing about the look.
- `versus.py` compares planning by block and by wall.

Pictures in the game: all paint in one stack of 4096 x 4096 layers, all guides in another, all numbers in one table (`klein-store.js`). A painted surface reads two pictures and the table, however many walls exist. Three sizes by distance (`klein-stream.js`): whole, half from where a dot of the half picture is no larger than a dot of the screen, an eighth beyond 75 m (a sixteenth far away on phones, same rule).
- Painted pieces are joined into the objects they were cut from (`klein-knit.js`). Every corner carries its wall and its colour correction, so painted walls add no draw calls. Furniture that comes and goes with the walker (`userData.indoor`) is never cut.
- Desktop: things that never move go through the shadow and depth passes together (`solid.js`, `?solid=off`). The photographs for new paint are made with `solid=off`.
- `audit.py ... frame=x,z,yaw;...` counts draw calls per pass, `walk=x,z;...` runs the loader and counts live graphics objects. It also fails when an instanced part has fewer numbers than copies.
- `python audit.py GAME_DIR OUT.json [QUERY] [phone]`: every surface of the running game and how many pictures it needs. Fails above 16, on any WebGPU error and when the game is not on WebGPU. Run it before anything is published.
- `node streamtest.mjs CITY.json [phone] [height=1440] [layers=N]`: the loader's own decisions on a walk past every wall. A simulation, seconds.

Rules, kept in `control.py` and `/work/<id>/ledger.json`:
- `minutes=60` is one deadline for every attempt together, counted from the first start. Queues, failed attempts and pauses count. At the deadline all calls are cancelled. Restarting does not add time.
- Finished stages are kept. Starting the same id again goes on from the last finished stage. `redo='solve'` repeats that stage and what depends on it, from the state saved before it.
- A failed stage gets two automatic retries, and none if it fails the same way twice.
- `block.py` starts again by itself after a failure, three times at most: new machines, finished stages kept, the failed stage from the state saved before it. A building that fails the same way twice is left out and the others go on. A check or measurement that keeps failing is skipped and named in the report (`skipped`). If the platform moves the run to another machine it goes on there.
- After a failed attempt that was ended from outside the next start needs `note='what was changed by hand'`. The notes are the record of manual interventions.
- `limit=` is in dollars and covers all attempts. `/work/<id>/time.json` reports total time, attempts, waiting, tries and notes.
- Game pictures are made with software rendering (SwiftShader): Modal gives containers no NVIDIA graphics libraries on this plan. Each job writes the adapter it really used. A job with `"hardware":true` fails within seconds if the browser offers software.

Steps, all run by that one command: `survey` finds the building and writes its settings, `photos` takes the wall, side and street photographs at five times of day at once while Klein already paints what is ready, `klein` paints the building, `bake` projection, `cal`/`solve` light match, `check`/`again` second pass, `final` check pictures, a run past the front, frame cost with and without the paint on one machine, and a score. Any step can be rerun alone with `steps='bake,cal'`; `cost` runs only the walk and frame cost.

Klein never starts a view cold. The middle view is painted first; every later view gets the paint that already exists laid into it (`carry.py`), so it continues the same building. `guard.py` then compares edges with the game and throws out pictures with invented signs or storefronts; they are made again with another seed, three tries at most. Views that still fail are left out and named in the log.

Buildings facing the sun are photographed and matched in even light (`light: overcast`, sun off), so no shadow ends up in the paint.

The account runs five machines at once, one graphics card among them. `run.py` is built around that: three cameras, the graphics card and one coordinator that also does the short jobs, and the building's own pictures always go before street pictures on the card.

The game needs no server: it only loads `paint.webp`, `guide.png`, `building.json` and one reflection picture for the current time of day. Buildings load their full pictures within 60 m, drop them beyond 75 m, and keep 1/8 size copies. `?klein=off` shows the street without any of it, `?klein=bristol` with only that building.
