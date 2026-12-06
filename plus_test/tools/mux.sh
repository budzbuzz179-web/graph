#!/usr/bin/env bash
# Mux the voice into a muted render: two-pass loudnorm to -14 LUFS / -1 dBTP (linear), AAC 256k, video copied.
# usage: bash tools/mux.sh out/renders/short_v1.mp4 vo/voice_cut.wav out/renders/short_v1_voiced.mp4   (never overwrites)
set -euo pipefail
V="${1:?video}"; A="${2:?voice wav}"; O="${3:?output}"
[ -e "$O" ] && { echo "$O exists: pick a new name" >&2; exit 1; }
J=$(ffmpeg -hide_banner -i "$A" -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p' | tr -d '\r')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
F="loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true"
ffmpeg -v error -i "$V" -i "$A" -map 0:v -map 1:a -af "$F" -ar 48000 -c:v copy -c:a aac -b:a 256k -movflags +faststart "$O"
echo "$O"
