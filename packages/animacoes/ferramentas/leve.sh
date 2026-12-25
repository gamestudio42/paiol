#!/bin/bash
# A versao do jogo: 1280 x 720, 8 desenhos por segundo, com som, abaixo de 2 MB. Precisa dos desenhos em FOTOS. CENA escolhe a cena.
set -e
cd "$(dirname "$0")/.."; Q=${FOTOS:-quadros}; C=${CENA:-folia}; S=${SAIDA:-jogo}; mkdir -p "$S"
case $C in folia) K=33;; tropeiro) K=31;; *) K=27;; esac
python3 ferramentas/som.py "$Q/som.wav"
ffmpeg -nostdin -loglevel error -y -framerate 8 -i "$Q/s%03d.png" -i "$Q/som.wav" -vf "scale=1280:720:flags=lanczos:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset veryslow -tune animation -crf ${CRF:-$K} -g 48 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 80k -shortest -movflags +faststart "$S/$C.mp4"
ls -l "$S/$C.mp4"
