#!/bin/bash
# Originals only. Mapillary cpels23 315400829994476, aqua07 490512065427363,
# lvl5 1102605483483068 and aqua07 523027652029896. CC BY-SA 4.0.
set -eu
d=assets/main7
mkdir -p "$d"
magick reference-photos/already-used-in-game/*315400829994476* -crop 274x433+3526+147 +repage -resize 256x512! "$d/louver.webp"
magick reference-photos/yardhouse-main/*490512065427363* -crop 41x70+852+69 +repage -resize 192x192! "$d/panel.webp"
magick reference-photos/midland-main/*1102605483483068* -crop 112x64+349+350 +repage "$d/return.webp"
magick reference-photos/midland-main/*523027652029896* -crop 103x178+912+5 +repage "$d/stone.webp"
