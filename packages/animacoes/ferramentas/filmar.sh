#!/bin/bash
# Junta os desenhos: 8 por segundo, em video de 24 quadros. O laco vai e volta, para emendar sem salto. CENA escolhe a cena.
set -e
cd "$(dirname "$0")/.."; Q=${FOTOS:-quadros}; S=${SAIDA:-cenas}; mkdir -p "$S"
read -r N L A B C < <(python3 -c "import sys; sys.path.insert(0, 'ferramentas'); from roteiro import R; print(*R['NOMES'], *R['LACO'], R['CAPA'])")
V="-c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -movflags +faststart -an"
ffmpeg -v error -y -framerate 8 -i "$Q/s%03d.png" -r 24 $V "$S/$N.mp4"
( for k in $(seq $A $B) $(seq $((B - 1)) -1 $((A + 1))); do printf "file '$(realpath "$Q")/s%03d.png'\nduration 0.125\n" $k; done ) > "$Q/laco.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$Q/laco.txt" -r 24 $V "$S/$L.mp4"
ffmpeg -v error -y -i "$Q/s$(printf %03d $C).png" -q:v 3 "$S/$N.jpg"
