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

Open after 29 December. A run from three business names went from nothing to painted walls and measured light by itself (about 21 minutes, five fronts). It did not pass:
- 801 Chophouse: the survey let the stone band be taken out of the photographs, and the check threw out good pictures because of the restaurant behind the glass. Both corrected afterwards (`keep` in `survey.py`, `guard.py`) and tried on the saved data only. The older paint is still in the game.
- Blue Sushi: the front came out too pale next to its return wall, and that return wall is still bare. Not solved. The older paint is still in the game.
- `level.py` crashed on a number format, corrected. It has set the day value of BRGR (0.855 of the bare wall), not a night value yet.
- `tone` also brightened a curb and a planter in front of the wall. `gpu.js` keeps it to the wall itself now. Not looked at in every place.
- Runs past the front, frame cost and memory were not measured in that run: the checks at five hours take longer than everything else, because each opening spends one to two minutes on its first picture.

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
