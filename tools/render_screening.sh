#!/usr/bin/env bash
# Render the opening exhibit from the two native UHD station plates.
set -eu
cd "$(dirname "$0")/.."
out=assets/exhibits
# The projection drifts across the two plates at 24 fps. Render the UHD master
# first, then scale its lower renditions from that same timeline.
ffmpeg -hide_banner -loglevel error -y -loop 1 -framerate 24 -i "$out/poch-hd.webp" -loop 1 -framerate 24 -i "$out/trig-hd.webp" \
  -filter_complex_threads 2 -filter_complex "[0:v]format=yuv420p,setsar=1,zoompan=z='1.012+0.005*sin(on/65)':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:s=3840x2160:fps=24[a];[1:v]format=yuv420p,setsar=1,zoompan=z='1.012+0.005*cos(on/65)':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:s=3840x2160:fps=24[b];[a][b]xfade=transition=fade:duration=1:offset=5,format=yuv420p" \
  -t 11 -c:v libx264 -threads 4 -preset fast -crf 16 -maxrate 42M -bufsize 60M -g 48 -movflags +faststart "$out/stellar-survey-2160.mp4"
for line in '2560:1440:24M' '1920:1080:16M'; do
 IFS=: read -r width height peak <<< "$line"
 ffmpeg -hide_banner -loglevel error -y -i "$out/stellar-survey-2160.mp4" -vf "scale=$width:$height:flags=lanczos" -c:v libx264 -threads 4 -preset fast -crf 16 -maxrate "$peak" -bufsize 42M -g 48 -movflags +faststart "$out/stellar-survey-$height.mp4"
done
