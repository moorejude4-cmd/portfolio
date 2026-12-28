# Klein buildings

One command repaints a building with FLUX.2 Klein and projects it onto the game's own geometry.

1. Copy `buildings/bristol.json` to `buildings/<id>.json` and change: `span` (left and right end along 14th, metres), `height`, `front` (depth of the wall), `kind`, `sign`, `street`. Leave `views` empty: the cameras are planned from the size.
2. Upload the game folder to the Modal volume `klein-buildings` as `/game` and deploy `run.py` once (`modal deploy run.py`).
3. Start it: `modal.Function.from_name('klein-buildings','building').spawn('<id>',limit=2.5)`. It writes `/work/<id>/log.txt` while it runs and stops itself at the dollar limit.
4. Copy `/game/assets/klein/<id>`, `/game/assets/klein/buildings.json` and `/game/assets/ktx14` back into the game.

Steps, all run by that one command: `base` street photographs at five times of day, `front` geometry and wall photographs, `sides` side faces, `klein` pictures, `bake` projection, `cal`/`solve` light match, `check`/`again` second pass, `final` check pictures, a run past the front, frame cost with and without the paint on one machine, and a score. Any step can be rerun alone with `steps='bake,cal'`; `cost` runs only the walk and frame cost.

Klein never starts a view cold. The middle view is painted first; every later view gets the paint that already exists laid into it (`carry.py`), so it continues the same building. `guard.py` then compares edges with the game and throws out pictures with invented signs or storefronts; they are made again with another seed, three tries at most. Views that still fail are left out and named in the log.

Settings that may need a look on a new building: `hide` (things between the street and the wall that are not part of it, such as canopies), `keep` (parts in front of the wall that do belong to it, such as stone bands), `near` (how far in front of the windows the planters or cars stand, for the reflections).

The game needs no server: it only loads `paint.webp`, `guide.png`, `building.json` and one reflection picture for the current time of day. `?klein=off` shows the building without it.
