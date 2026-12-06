#!/usr/bin/env bash
# Saved voice + music preset "E3 clean" (picked 2026-12-04).
# Voice: ElevenLabs Adam (eleven_v4) raw take -> +3 semitones (formant shifted), clean speech tempo, ~230 wpm after pause cuts.
# Music: music/bed.mp3 at 1.2x speed, +2 semitones, -30 LUFS under voice at -14 LUFS.
#
#   bash vo/preset_e3.sh <raw_take.mp3> <script.txt> [wpm=230] [out_dir=vo]
# Writes <out_dir>/voice.wav, voice_cut.wav, mix.wav, mix.mp3 and demo_5s.mp3. Run from blocky-project.
set -euo pipefail
RAW=$1; SCRIPT=$2; WPM=${3:-230}; OUT=${4:-vo}
WORDS=$(wc -w < "$SCRIPT")
P=1.189207          # +3 semitones
EQ="highpass=f=75,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1.2:g=2,deesser=i=0.3,acompressor=threshold=-18dB:ratio=2:attack=10:release=150:makeup=1.5"
dur(){ ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }
voice(){
  ffmpeg -v error -y -i "$RAW" -af "aresample=48000,rubberband=pitch=$P:pitchq=quality:transients=crisp:detector=compound:phase=laminar:window=short:smoothing=off:formant=shifted,atempo=$1,$EQ" -ac 1 -c:a pcm_s16le "$OUT/voice.wav"
  python vo/cut_pauses.py "$OUT/voice.wav" "$OUT/voice_cut.wav" 0.2 >/dev/null
  dur "$OUT/voice_cut.wav"
}
# tune tempo to the target wpm (two passes; pause cuts make it non-linear)
T=1.5
for i in 1 2; do d=$(voice $T); T=$(python -c "print(round($T*$WPM/($WORDS/$d*60),3))"); done
D=$(voice $T)
python -c "print('tempo',$T,'dur',$D,'wpm',round($WORDS/$D*60,1))"

mix(){ # $1 = length, $2 = out
  local fo; fo=$(python -c "print(max($1-1.5,0))")
  ffmpeg -v error -y -i "$OUT/voice_cut.wav" -stream_loop -1 -i music/bed.mp3 -filter_complex \
    "[0:a]atrim=0:$1,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[v];[1:a]rubberband=tempo=1.2:pitch=1.122462:pitchq=quality,atrim=0:$1,asetpts=N/SR/TB,loudnorm=I=-30:TP=-2,aresample=48000,afade=t=in:d=0.2,afade=t=out:st=$fo:d=1.5[b];[v][b]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89[o]" \
    -map "[o]" -ac 2 "$2"
}
mix "$D" "$OUT/mix.wav"
ffmpeg -v error -y -i "$OUT/mix.wav" -c:a libmp3lame -b:a 192k "$OUT/mix.mp3"
mix 5 "$OUT/demo_5s.wav" && ffmpeg -v error -y -i "$OUT/demo_5s.wav" -c:a libmp3lame -b:a 192k "$OUT/demo_5s.mp3" && rm "$OUT/demo_5s.wav"
echo "done -> $OUT/mix.mp3, $OUT/demo_5s.mp3"
