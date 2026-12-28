# Klein buildings

One command repaints a building with FLUX.2 Klein and projects it onto the game's own geometry.

1. Copy `buildings/bristol.json` to `buildings/<id>.json` and change: `span` (left and right end along 14th, metres), `height`, `front` (depth of the wall), `kind`, `sign`, `street`. Leave `views` empty: the cameras are planned from the size.
2. Upload the game folder to the Modal volume `klein-buildings` as `/game` and deploy `run.py` once (`modal deploy run.py`).
3. Start it: `modal.Function.from_name('klein-buildings','building').spawn('<id>',limit=2.5)`. It writes `/work/<id>/log.txt` while it runs and stops itself at the dollar limit.
4. Copy `/game/assets/klein/<id>`, `/game/assets/klein/buildings.json` and `/game/assets/ktx14` back into the game.

Steps: `base` street photographs at five times of day, `front` geometry and wall photographs, `sides` side faces, `klein` first views and reflections, then the remaining views with the existing paint laid in, `bake` projection, `cal`/`solve` light match, `check`/`again` second pass, `final` check pictures, walk, frame cost and score. Any step can be rerun alone with `steps='bake,cal'`.

The game needs no server: it only loads `paint.webp`, `guide.png`, `building.json` and one reflection picture for the current time of day. `?klein=off` shows the building without it.
