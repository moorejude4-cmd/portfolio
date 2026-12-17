#!/bin/sh
set -eu
for name in bristol cookies chop brgr
do
 ffmpeg -hide_banner -loglevel error -y -i "assets/room-$name.jpg" -vf 'hqdn3d=5:4:0:0,scale=1120:400:flags=lanczos' -quality 87 "assets/room-$name.webp"
done
