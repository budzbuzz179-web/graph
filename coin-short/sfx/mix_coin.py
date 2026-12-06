"""The Short's sound in the user's "Clean +1" preset: the voice as made by vo/preset_clean.sh (-14 LUFS, untouched),
the music bed at original pitch/speed at -33 LUFS (plain gain), code-made effects + a quiet ambience under it.
Plain gains and amix only: no loudnorm, limiter or compressor on the voice (narration-voice memory).
    python sfx/mix_coin.py sfx/events.json vo/voice.wav music/bed.mp3 out/audio/coin_mix.wav
If the true peak is above -1 dBTP, the effects come down 1 dB at a time (never the voice).
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from sfx import EFFECTS, SR, ambience, write_wav  # noqa: E402

ff = lambda *a: subprocess.run(["ffmpeg", "-hide_banner", "-v", "error", "-y", *a], check=True)
def meas(p, extra=""):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", r)[-1])

ev_p, voice, music, out = sys.argv[1:5]
ev = json.loads(Path(ev_p).read_text(encoding="utf8"))
dur = float(ev["duration"]); n = int(dur * SR)
fx = np.zeros(n, np.float32)
for k, e in enumerate(ev["events"]):
    s = EFFECTS[e["kind"]](seed=k + 11) * 10 ** (e.get("db", 0) / 20)
    i = int(e["t"] * SR)
    if i < n:
        m = min(len(s), n - i); fx[i:i + m] += s[:m]
amb = np.zeros(n, np.float32)
pl = sorted(ev["places"], key=lambda p: p["t"])
for p, q in zip(pl, pl[1:] + [{"t": dur}]):
    i0, i1 = int(p["t"] * SR), int(q["t"] * SR)
    seg = ambience(p["place"], (i1 - i0) / SR + 0.02, seed=7 + i0)[: i1 - i0]
    f = min(len(seg) // 4, int(0.08 * SR))
    if f:
        seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    amb[i0:i0 + len(seg)] += seg
tmp = Path(tempfile.mkdtemp())
write_wav(tmp / "fx.wav", fx); write_wav(tmp / "amb.wav", amb)
ff("-stream_loop", "-1", "-i", music, "-af", f"aresample=48000:resampler=soxr,atrim=0:{dur}", "-c:a", "pcm_f32le", str(tmp / "mus.wav"))
gm = -33 - meas(tmp / "mus.wav")[0]
ga = -40 - meas(tmp / "amb.wav")[0]
gfx = -9.0
while True:
    fc = (f"[0:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:{dur}[v];"
          f"[1:a]aformat=channel_layouts=stereo,volume={gm:.2f}dB,afade=t=in:d=0.3,afade=t=out:st={dur - 1.2}:d=1.2[m];"
          f"[2:a]aresample=48000,aformat=channel_layouts=stereo,volume={gfx:.1f}dB[f];"
          f"[3:a]aresample=48000,aformat=channel_layouts=stereo,volume={ga:.2f}dB[a];"
          f"[v][m][f][a]amix=inputs=4:normalize=0:duration=first")
    ff("-i", voice, "-i", str(tmp / "mus.wav"), "-i", str(tmp / "fx.wav"), "-i", str(tmp / "amb.wav"), "-filter_complex", fc, "-ar", "48000", "-c:a", "pcm_s16le", out)
    i, tp = meas(out)
    print(f"fx {gfx:.0f} dB -> {i:.1f} LUFS, peak {tp:.1f} dBFS")
    if tp <= -1.0 or gfx < -20:
        break
    gfx -= 1.0
