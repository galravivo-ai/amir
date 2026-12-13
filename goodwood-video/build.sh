#!/bin/bash
# Assemble the reel: 4 shots x 2.0s + end card 2.9s, text overlay, music.
set -e
cd "$(dirname "$0")"
SS=${SS:-1.0}   # where each 2s cut starts inside its 4s clip
shot(){ # in out zoom cropx cropy fadeAlpha glow
  ffmpeg -v error -y -ss $SS -t 2 -i "$1" -i topfade.png -i "$7" -i overlay.png -filter_complex \
  "[0:v]fps=24,scale=1080:1920:flags=lanczos,scale=iw*$3:ih*$3:flags=lanczos,crop=1080:1920:$4:$5,setsar=1[v];[1:v]colorchannelmixer=aa=$6[f];[v][f]overlay[v2];[v2][2:v]overlay[v3];[v3][3:v]overlay,format=yuv420p[o]" \
  -map "[o]" -an -c:v libx264 -crf 14 -preset slow -r 24 "$2"
}
shot clip1.mp4 s1.mp4 1.0  0           0           1.0  noglow.png
shot clip2.mp4 s2.mp4 1.0  0           0           1.0  noglow.png
shot clip3.mp4 s3.mp4 1.22 "iw-1080"   "(ih-1920)/2" 1.0  logoglow.png
shot clip4.mp4 s4.mp4 1.10 "(iw-1080)/2" 0         1.25 logoglow.png
ffmpeg -v error -y -loop 1 -t 2.9 -i endcard.png -vf "fps=24,format=yuv420p" -c:v libx264 -crf 14 -preset slow -r 24 s5.mp4
printf "file s1.mp4\nfile s2.mp4\nfile s3.mp4\nfile s4.mp4\nfile s5.mp4\n" > list.txt
ffmpeg -v error -y -f concat -i list.txt -i music.mp3 -filter_complex "[1:a]atrim=0:10.9,afade=t=in:d=0.15,afade=t=out:st=9.9:d=1.0,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest goodwood_december_sale.mp4
rm -f s1.mp4 s2.mp4 s3.mp4 s4.mp4 s5.mp4 list.txt
