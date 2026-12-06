#!/usr/bin/env bash
# Reference-matched final mix ("Level Up" style): stereo music bed much louder under the voice, lightly ducked,
# whole mix to -12.6 LUFS / -1 dBTP like the reference.  bash vo/ref/final_mix.sh <voice_sfx.wav> <out.wav> [music_lufs=-22]
set -euo pipefail
VS=$1; OUT=$2; M=${3:--22}
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VS")
FO=$(python -c "print(max($D-1.5,0))")
ffmpeg -v error -y -i "$VS" -stream_loop -1 -i music/bed.mp3 -filter_complex \
 "[0:a]aresample=48000,aformat=channel_layouts=mono,asplit=2[v][sc];
  [1:a]rubberband=tempo=1.2:pitch=1.122462:pitchq=quality,atrim=0:$D,asetpts=N/SR/TB,aresample=48000,aformat=channel_layouts=stereo,
   bass=g=5:f=140:w=0.8,treble=g=-2:f=6000,loudnorm=I=$M:TP=-6:LRA=11,afade=t=in:d=0.2,afade=t=out:st=$FO:d=1.5[m];
  [sc]aformat=channel_layouts=stereo[sc2];
  [m][sc2]sidechaincompress=threshold=0.06:ratio=2:attack=20:release=300[md];
  [v]aformat=channel_layouts=stereo[v2];
  [v2][md]amix=inputs=2:normalize=0:duration=first,acompressor=threshold=-14dB:ratio=2.5:attack=5:release=100,treble=g=-4:f=5000:w=0.7[o]" \
 -map "[o]" -ar 48000 -c:a pcm_f32le "$OUT.pre.wav"
J=$(ffmpeg -hide_banner -i "$OUT.pre.wav" -af loudnorm=I=-12.6:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p' | tr -d '\r')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
ffmpeg -v error -y -i "$OUT.pre.wav" -af "alimiter=limit=0.8:level=false,loudnorm=I=-12.6:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=false" -ar 48000 -c:a pcm_s16le "$OUT"
rm -f "$OUT.pre.wav"
ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:" | tr -s ' '
