# Klein buildings

One command repaints a building with FLUX.2 Klein and projects it onto the game's own geometry.

1. Upload the game folder to the Modal volume `klein-buildings` as `/game` and deploy `run.py` once (`modal deploy run.py`).
2. Start it with an id and the building's name on its sign: `modal.Function.from_name('klein-buildings','building').spawn('insomnia',name='Insomnia Cookies',limit=3)`. It surveys the running game and writes `buildings/<id>.json` itself (`new.py`). It writes `/work/<id>/log.txt` while it runs, `/work/<id>/time.json` at the end, and stops itself at the dollar limit.
3. Copy `/game/tools/klein/buildings/<id>.json`, `/game/assets/klein/<id>`, `/game/assets/klein/buildings.json` and `/game/assets/ktx14` back into the game.

Rules, kept in `control.py` and `/work/<id>/ledger.json`:
- `minutes=60` is one deadline for every attempt together, counted from the first start. Queues, failed attempts and pauses count. At the deadline all calls are cancelled. Restarting does not add time.
- Finished stages are kept. Starting the same id again goes on from the last finished stage. `redo='solve'` repeats that stage and what depends on it, from the state saved before it.
- A failed stage gets two automatic retries, and none if it fails the same way twice.
- After a failed attempt the next start needs `note='what was changed by hand'`. The notes are the record of manual interventions.
- `limit=` is in dollars and covers all attempts. `/work/<id>/time.json` reports total time, attempts, waiting, tries and notes.
- Game pictures are made with software rendering (SwiftShader): Modal gives containers no NVIDIA graphics libraries on this plan. Each job writes the adapter it really used. A job with `"hardware":true` fails within seconds if the browser offers software.

Steps, all run by that one command: `survey` finds the building and writes its settings, `photos` takes the wall, side and street photographs at five times of day at once while Klein already paints what is ready, `klein` paints the building, `bake` projection, `cal`/`solve` light match, `check`/`again` second pass, `final` check pictures, a run past the front, frame cost with and without the paint on one machine, and a score. Any step can be rerun alone with `steps='bake,cal'`; `cost` runs only the walk and frame cost.

Klein never starts a view cold. The middle view is painted first; every later view gets the paint that already exists laid into it (`carry.py`), so it continues the same building. `guard.py` then compares edges with the game and throws out pictures with invented signs or storefronts; they are made again with another seed, three tries at most. Views that still fail are left out and named in the log.

Settings that may need a look on a new building: `hide` (things between the street and the wall that are not part of it, such as canopies), `keep` (parts in front of the wall that do belong to it, such as stone bands), `near` (how far in front of the windows the planters or cars stand, for the reflections).

Buildings facing the sun are photographed and matched in even light (`light: overcast`, sun off), so no shadow ends up in the paint.

The account runs five machines at once, one graphics card among them. `run.py` is built around that: three cameras, the graphics card and one coordinator that also does the short jobs, and the building's own pictures always go before street pictures on the card.

The game needs no server: it only loads `paint.webp`, `guide.png`, `building.json` and one reflection picture for the current time of day. Buildings load their full pictures within 60 m, drop them beyond 75 m, and keep 1/8 size copies. `?klein=off` shows the street without any of it, `?klein=bristol` with only that building.
