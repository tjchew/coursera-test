#!/bin/sh
# Usage: make_frames.sh SOURCE   (an .mp4 of all 240 frames, or a pattern such as C:/tj/frames/f_%04d.png)
# Writes frames/d (120 frames, 1600x900) and frames/m (60 frames, 1120x630).
set -e
cd "$(dirname "$0")"; rm -rf frames; mkdir -p frames/d frames/m
total=${TOTAL:-240}
pick() { ffmpeg -v error -y -i "$SRC" -vf "select='eq(n,round(floor(n*($1-1)/($total-1)+0.5)*($total-1)/($1-1)))',scale=$2:-2:flags=lanczos" -fps_mode passthrough -frames:v "$1" -c:v libwebp -quality "$3" -compression_level 5 "$4/%03d.webp"; }
SRC=$1
pick 120 1600 72 frames/d
pick 60 1120 70 frames/m
ls frames/d | wc -l; ls frames/m | wc -l; du -sh frames/d frames/m
