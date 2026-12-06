"""Build the Short's sound: code-made effects on every event + a quiet ambience per place, always under the voice,
mixed to -14 LUFS / -1 dBTP (two-pass ffmpeg loudnorm) and verified with ffmpeg ebur128.

    python sfx/mix.py sfx/events.json out.wav [--voice vo/voice_cut.wav]

events.json: {"duration": 10.0,
              "places": [{"t": 0, "place": "suburb"}],            # the ambience changes on these times
              "events": [{"t": 1.4, "kind": "whoosh", "db": -6}, ...]}   # kind = an effect in sfx/sfx.py
Write it with tools/sfx_events.ts (the template) or from plan.gen.ts (plan_src.py writes SFX for voiced Shorts).
Levels before the final loudnorm: voice -16 LUFS, effects about 8 dB under the voice, ambience about 20 dB under;
effects and ambience are ducked by the voice (sidechain), so the voice always sits on top.
Exit 1 if the result misses -14 +- 0.5 LUFS or peaks above -0.9 dBTP.
"""
import argparse, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sfx import EFFECTS, SR, ambience, write_wav  # noqa: E402


def ff(*a):
    return subprocess.run(["ffmpeg", "-hide_banner", "-v", "error", "-y", *a], check=True)


def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    i = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
    tp = float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", r)[-1])
    return i, tp


def loudnorm(src, dst, target=-14.0, tp=-1.0):
    m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(src), "-af", f"loudnorm=I={target}:TP={tp}:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
    f = (f"loudnorm=I={target}:TP={tp}:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
         f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    ff("-i", str(src), "-af", f + ",alimiter=limit=0.89:level=false", "-ar", "48000", "-c:a", "pcm_s16le", str(dst))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("events")
    ap.add_argument("out")
    ap.add_argument("--voice")
    ap.add_argument("--music", help="music bed (the saved preset: 1.2x speed, +2 semitones, about -30 LUFS under the voice)")
    a = ap.parse_args()
    ev = json.loads(Path(a.events).read_text(encoding="utf8"))
    dur = float(ev["duration"])
    n = int(dur * SR)
    fx = np.zeros(n, np.float32)
    for k, e in enumerate(ev["events"]):
        s = EFFECTS[e["kind"]](seed=k + 11) * 10 ** (e.get("db", 0) / 20)
        i = int(e["t"] * SR)
        if i >= n:
            continue
        m = min(len(s), n - i)
        fx[i:i + m] += s[:m]
    amb = np.zeros(n, np.float32)
    places = sorted(ev.get("places", [{"t": 0, "place": "suburb"}]), key=lambda p: p["t"])
    for p, q in zip(places, places[1:] + [{"t": dur}]):
        i0, i1 = int(p["t"] * SR), int(q["t"] * SR)
        seg = ambience(p["place"], (i1 - i0) / SR + 0.02, seed=7 + i0)[: i1 - i0]
        fade = min(len(seg) // 4, int(0.08 * SR))
        if fade:
            seg[:fade] *= np.linspace(0, 1, fade)
            seg[-fade:] *= np.linspace(1, 0, fade)
        amb[i0:i0 + len(seg)] += seg
    tmp = Path(tempfile.mkdtemp())
    write_wav(tmp / "fx.wav", fx)
    write_wav(tmp / "amb.wav", amb)
    # levels: effects -24 LUFS-ish (short events: normalised by peak instead), ambience -36 LUFS
    ff("-i", str(tmp / "amb.wav"), "-af", "loudnorm=I=-36:TP=-9:LRA=11", "-ar", "48000", str(tmp / "amb_n.wav"))
    ff("-i", str(tmp / "fx.wav"), "-af", "volume=-7dB", "-ar", "48000", str(tmp / "fx_n.wav"))
    bed = tmp / "bed.wav"
    ff("-i", str(tmp / "amb_n.wav"), "-i", str(tmp / "fx_n.wav"), "-filter_complex", "amix=inputs=2:normalize=0:duration=first", str(bed))
    pre = tmp / "pre.wav"
    if a.voice:
        fc = (f"[0:a]aresample=48000,aformat=channel_layouts=mono,loudnorm=I=-16:TP=-2,apad,atrim=0:{dur},asplit=2[v][sc];"
              f"[1:a]aresample=48000,aformat=channel_layouts=mono[b];"
              f"[b][sc]sidechaincompress=threshold=0.05:ratio=3:attack=15:release=250:makeup=1[bd];"
              f"[v][bd]amix=inputs=2:normalize=0:duration=first")
        ff("-i", a.voice, "-i", str(bed), "-filter_complex", fc, "-ar", "48000", str(pre))
        if a.music:
            mus = tmp / "mus.wav"
            ff("-stream_loop", "-1", "-i", a.music, "-af", f"rubberband=tempo=1.2:pitch=1.122462:pitchq=quality,atrim=0:{dur},asetpts=N/SR/TB,aresample=48000,aformat=channel_layouts=mono,loudnorm=I=-32:TP=-6,afade=t=in:d=0.2,afade=t=out:st={max(0, dur - 1.5)}:d=1.5", str(mus))
            pm = tmp / "pre_m.wav"
            ff("-i", str(pre), "-i", str(mus), "-filter_complex", "amix=inputs=2:normalize=0:duration=first", str(pm))
            shutil.copyfile(pm, pre)
    else:
        shutil.copyfile(bed, pre)
    # peaks can stop linear loudnorm short of the target: pre-limit, normalise, then correct the measured rest (max 2x)
    lim = tmp / "lim.wav"
    ff("-i", str(pre), "-af", "acompressor=threshold=-12dB:ratio=3:attack=5:release=80,alimiter=limit=0.7:level=false", str(lim))
    loudnorm(lim, a.out)
    i, tp = loudness(a.out)
    for _ in range(2):
        if abs(i + 14) <= 0.2:
            break
        fix = tmp / "fix.wav"
        ff("-i", a.out, "-af", f"volume={-14 - i:.2f}dB,alimiter=limit=0.8:level=false", "-c:a", "pcm_s16le", str(fix))
        shutil.copyfile(fix, a.out)
        i, tp = loudness(a.out)
    ok = abs(i + 14) <= 0.5 and tp <= -0.9
    print(f"MIX    {len(ev['events'])} effects, places {[p['place'] for p in places]}, voice {'yes' if a.voice else 'no'}"
          f" -> {a.out}: {i:.1f} LUFS, true peak {tp:.1f} dBTP: {'OK' if ok else 'FAIL'}")
    shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
