#!/bin/bash
# Run at game root. $1 holds the two Commons originals in CREDITS.md.
# Mapillary derivatives from the bundled photo panels only. No histogram flattening.
set -eu
out=assets/daylight
mkdir -p "$out"
warp(){
 magick "$1" -virtual-pixel edge -define distort:viewport="$2+0+0" -distort Perspective "$3" +repage -quality 96 "$out/$4.webp"
}
warp "$1/MidlandTheaterFront.jpg" 512x496 '41,194 0,0 307,194 512,0 306,444 512,496 43,445 0,496' office
warp "$1/MidlandTheaterFront.jpg" 1024x128 '43,449 0,0 530,446 1024,0 530,522 1024,128 43,522 0,128' mezzanine
warp "$1/MidlandTheaterFront.jpg" 512x96 '45,194 0,0 525,194 512,0 526,225 512,96 45,225 0,96' cornice
warp "$1/AMCMainStreetFront.jpg" 136x544 '155,502 0,0 192,493 136,0 177,730 136,544 134,733 0,544' ashlar
warp tools/review/r2/Yard-House-comparison.jpg 192x480 '314,554 0,0 391,554 192,0 391,752 192,480 314,752 0,480' silver
warp tools/review/r2/14th-Street-comparison.jpg 720x256 '70,540 0,0 401,676 720,0 401,778 720,256 78,723 0,256' awnings
