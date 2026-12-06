#!/usr/bin/env bash
# Preset "Clean +1" (user's chosen sound, 2026-12-05).
# Voice: raw ElevenLabs take, +1 semitone via resample (asetrate 1.0595, soxr) + atempo 1.04 = ~1.1x speed.
#        No rubberband, no loudnorm, no limiter, no EQ/compressor. Plain gain to -14 LUFS.
# Music: bed at ORIGINAL pitch and speed, plain gain to -33 LUFS (low background), looped to voice length.
# Usage: bash vo/preset_clean.sh <raw_voice.mp3> <music.mp3> <out_dir> [demo_seconds]
set -euo pipefail
RAW="$1"; MUSIC="$2"; OUT="$3"; DEMO="${4:-}"
mkdir -p "$OUT"

lufs() { ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | grep -E '^\s+I:' | tail -1 | awk '{print $2}'; }

ffmpeg -hide_banner -loglevel error -y -i "$RAW" -af "silenceremove=start_periods=1:start_threshold=-45dB,aresample=48000,asetrate=48000*1.0595,aresample=48000:resampler=soxr:precision=28,atempo=1.04" -c:a pcm_f32le "$OUT/voice_clean_raw.wav"
GV=$(awk -v l="$(lufs "$OUT/voice_clean_raw.wav")" 'BEGIN{print -14-l}')
ffmpeg -hide_banner -loglevel error -y -i "$OUT/voice_clean_raw.wav" -af "volume=${GV}dB" -c:a pcm_s16le "$OUT/voice.wav"

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/voice.wav")
ffmpeg -hide_banner -loglevel error -y -stream_loop -1 -i "$MUSIC" -af "aresample=48000:resampler=soxr,atrim=0:${DUR}" -c:a pcm_f32le "$OUT/music_raw.wav"
GM=$(awk -v l="$(lufs "$OUT/music_raw.wav")" 'BEGIN{print -33-l}')

ffmpeg -hide_banner -loglevel error -y -i "$OUT/voice.wav" -i "$OUT/music_raw.wav" -filter_complex \
 "[0:a]aformat=channel_layouts=stereo[v];[1:a]aformat=channel_layouts=stereo,volume=${GM}dB,afade=t=in:d=0.2[m];[v][m]amix=inputs=2:duration=first:normalize=0[o]" \
 -map "[o]" -ar 48000 -c:a pcm_s16le "$OUT/mix.wav"
ffmpeg -hide_banner -loglevel error -y -i "$OUT/mix.wav" -c:a libmp3lame -b:a 320k "$OUT/mix.mp3"

if [ -n "$DEMO" ]; then
  ffmpeg -hide_banner -loglevel error -y -i "$OUT/mix.wav" -af "atrim=0:${DEMO},afade=t=out:st=$(awk -v d="$DEMO" 'BEGIN{print d-0.2}'):d=0.2" -c:a libmp3lame -b:a 320k "$OUT/demo_${DEMO}s.mp3"
fi
echo "voice gain ${GV} dB, music gain ${GM} dB -> $OUT/mix.mp3"
