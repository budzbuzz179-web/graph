"""Two strict critics for a half-size draft (blocky-shorts-plus). At most 3 rounds per Short.

    NAME=draft_v SCALE=0.5 CONC=2 bash render.sh <N> <Comp>Sub            # the half-size draft (no sound)
    python sfx/mix.py <events.json> vo/mix.wav [--voice vo/voice_cut.wav]  # its sound
    bash tools/mux.sh out/renders/draft_v<N>.mp4 vo/mix.wav out/renders/draft_v<N>_sound.mp4
    python tools/critics.py out/renders/draft_v<N>_sound.mp4 --round 1

Critic A - story and acting: every cut on its planned frame (SYNC), no frozen picture (STATIC >= 1 s), no character
           standing completely still (out/check_still.txt from tools/checks.sh), the edit pace (a cut every 1.25-1.5 s).
Critic B - look and sound: shots too dark or crushed in shadow (mean luma, % near-black pixels per shot), dull colour
           (mean saturation), caption edges, one-frame flicker spikes, loudness (-14 +- 0.5 LUFS, <= -1 dBTP), a sound
           effect on every cut (a transient within 0.25 s of it), sound under the picture at all (no silent holes).
Each critic prints numbered notes, [FAIL] first; FAILs must be fixed before the next round, [NOTE]s are judgement calls
for the eyes pass (look at the contact sheet and the frames the notes name). Notes go to out/critics/round_<n>.md.
Planned cuts come from src/plan.gen.ts (voiced Shorts) or, for the template, the cut whooshes in sfx/events.json.
After round 3, stop: whatever is left goes into references/pitfalls.md (tools/lessons.py) and the final render.
Exit code 1 if any [FAIL].
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
def _probe_fps(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout.strip().split(",")[0]
    a, b = (r.split("/") + ["1"])[:2]
    return round(float(a) / float(b)) if a else 30


FPS = _probe_fps(next((a for a in sys.argv[1:] if not a.startswith('-')), '')) if next((a for a in sys.argv[1:] if not a.startswith('-')), '') else 30  # 60 for the AI Short (read from the video)


def frames(path, w, h, fmt="gray"):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", fmt, "-"], capture_output=True, check=True)
    ch = 3 if fmt == "rgb24" else 1
    a = np.frombuffer(p.stdout, np.uint8)
    return a.reshape(-1, h, w, ch) if ch == 3 else a.reshape(-1, h, w)


def audio(path, sr=16000):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"], capture_output=True)
    return np.frombuffer(p.stdout, np.int16).astype(np.float32) / 32768, sr


def planned_cuts():
    g = ROOT / "src" / "plan.gen.ts"
    if g.exists():
        shots = json.loads(re.search(r"export const SHOTS = (\[.*?\]) as const;", g.read_text(encoding="utf8"), re.S).group(1))
        return [s["t"] for s in shots[1:]], "src/plan.gen.ts"
    e = ROOT / "sfx" / "events.json"
    if e.exists():
        ev = json.loads(e.read_text(encoding="utf8"))["events"]
        return [x["t"] + 0.26 for x in ev if str(x.get("why", "")).startswith("cut")], "sfx/events.json"
    sys.exit("no planned cuts: run plan/plan_src.py (voiced) or write sfx/events.json")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--round", type=int, default=1)
    a = ap.parse_args()
    if a.round > 3:
        sys.exit("STOP: 3 critic rounds done. Put what is left into references/pitfalls.md (tools/lessons.py) and render the final.")
    cuts, src = planned_cuts()
    g = frames(a.video, 135, 240).astype(np.float32)
    n = len(g)
    d = np.abs(np.diff(g, axis=0)).mean(axis=(1, 2))
    A, B = [], []

    # ---------------- Critic A: story and acting
    inside = [c for c in cuts if round(c * FPS) + 3 < len(d)]
    off = []
    for c in inside:
        f = round(c * FPS)
        lo, hi = max(1, f - 3), min(len(d), f + 4)
        k = lo - 1 + int(np.argmax(d[lo - 1:hi])) + 1
        off.append((c, f, k - f))
    for c, f, o in off:
        if abs(o) > 1:
            A.append(("FAIL", f"cut planned at {c:.2f} s (frame {f}) lands {o:+d} frames off: re-anchor it or fix the plan"))
    still = d < 0.35
    run = best = at = 0
    for k, s_ in enumerate(still):
        run = run + 1 if s_ else 0
        if run > best:
            best, at = run, k - run + 1
    if best / FPS >= 1.0:
        A.append(("FAIL" if best / FPS >= 2 else "NOTE", f"the picture is nearly frozen for {best / FPS:.2f} s from {at / FPS:.2f} s: push the lens, add a move or a reaction"))
    cs = ROOT / "out" / "check_still.txt"
    if cs.exists():
        for line in cs.read_text(encoding="utf8").splitlines():
            if line.startswith("STILL") and line.rstrip().endswith("FAIL"):
                A.append(("FAIL", f"a character stands completely still > 1 s: {line[6:].strip()}"))
    else:
        A.append(("NOTE", "out/check_still.txt missing: run bash tools/checks.sh (the stillness check) before the critics"))
    if len(cuts) > 1:
        gaps = np.diff([0.0] + sorted(cuts) + [n / FPS])
        slow = [(i, g_) for i, g_ in enumerate(gaps) if g_ > 1.6]
        fast = [(i, g_) for i, g_ in enumerate(gaps) if g_ < 1.2]
        for i, g_ in slow:
            A.append(("NOTE", f"shot {i + 1} holds {g_:.2f} s (> 1.5 s): cut inside it or add a strong move"))
        for i, g_ in fast:
            A.append(("NOTE", f"shot {i + 1} is only {g_:.2f} s: merge it or re-anchor"))

    # ---------------- Critic B: look and sound
    c = frames(a.video, 135, 240, "rgb24").astype(np.float32) / 255
    luma = (0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2])
    mx, mn = c.max(axis=3), c.min(axis=3)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-4), 0)
    bounds = [0] + [round(x * FPS) for x in sorted(cuts) if round(x * FPS) < n] + [n]
    for i, (s0, s1) in enumerate(zip(bounds, bounds[1:])):
        if s1 - s0 < 2:
            continue
        L = luma[s0:s1]
        mean, dark = float(L.mean()), float((L < 0.1).mean() * 100)
        S = float(sat[s0:s1].mean())
        if mean < 0.33:
            B.append(("FAIL", f"shot {i + 1} ({s0 / FPS:.2f}-{s1 / FPS:.2f} s) is dark: mean luma {mean:.2f} (< 0.33). Raise exposure/fill, lift faces out of shadow"))
        if dark > 10:
            B.append(("FAIL", f"shot {i + 1} ({s0 / FPS:.2f} s) has {dark:.0f} % near-black pixels: shadows hide things. More fill / camFill / hemi, lighter shadow tint"))
        if S < 0.28:
            B.append(("NOTE", f"shot {i + 1} ({s0 / FPS:.2f} s) colours look dull: mean saturation {S:.2f}"))
    band = c[:, int(0.55 * 240):int(0.8 * 240)]
    white = band.min(axis=3) > 0.965
    cols = white.any(axis=1)
    if cols.any():
        mins = [np.argmax(r) for r in cols if r.any()]
        maxs = [len(r) - 1 - np.argmax(r[::-1]) for r in cols if r.any()]
        m = min(min(mins), 134 - max(maxs)) / 135
        if m < 0.06:
            B.append(("FAIL", f"caption text {m * 100:.1f} % from a side edge (< 6 %)"))
    dd = np.abs(np.diff(luma, axis=0)).mean(axis=(1, 2))
    cutset = {round(x * FPS) for x in cuts}
    spikes = [k + 1 for k in range(1, len(dd) - 1) if dd[k] > 3 * np.median(dd) + 0.02 and dd[k - 1] > 3 * np.median(dd) + 0.02
              and all(abs(k + 1 - q) > 1 and abs(k - q) > 1 for q in cutset)]
    if spikes:
        B.append(("NOTE", f"{len(spikes)} one-frame spikes outside the cuts (flicker?) at frames {spikes[:8]}: look at them full size"))
    y, sr = audio(a.video)
    if len(y) == 0:
        B.append(("FAIL", "no sound track: mix the sound (sfx/mix.py) and mux it (tools/mux.sh) before the critics"))
    else:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(a.video), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
        I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
        TP = float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", r)[-1])
        if abs(I + 14) > 0.5:
            B.append(("FAIL", f"loudness {I:.1f} LUFS (target -14 +- 0.5)"))
        if TP > -0.9:
            B.append(("FAIL", f"true peak {TP:.1f} dBTP (max -1)"))
        hop = sr // 100
        e = np.sqrt(np.convolve(np.diff(y, prepend=0) ** 2, np.ones(hop) / hop, "same"))[::hop]  # high-passed energy, 10 ms
        med = np.median(e) + 1e-6
        miss = []
        for x in cuts:
            k = int(x * 100)
            if k + 25 >= len(e):
                continue
            w = e[max(0, k - 25):k + 25]
            if w.max() < 2.0 * med:
                miss.append(x)
        if miss:
            B.append(("FAIL", f"{len(miss)} of {len(cuts)} cuts have no sound effect on them: {', '.join(f'{m:.2f} s' for m in miss[:8])}"))
        rms = np.sqrt(np.convolve(y ** 2, np.ones(sr // 2) / (sr // 2), "same"))[:: sr // 10]
        holes = int((20 * np.log10(rms + 1e-9) < -50).sum())
        if holes > 3:
            B.append(("FAIL", f"{holes / 10:.1f} s of near-silence: the ambience must run under the whole Short"))
    out = ROOT / "out" / "critics"
    out.mkdir(parents=True, exist_ok=True)
    lines = [f"# Critics, round {a.round}: {Path(a.video).name}", f"planned cuts: {len(cuts)} from {src}", ""]
    for name, notes in (("A - story and acting", A), ("B - look and sound", B)):
        notes = sorted(notes, key=lambda x: x[0] != "FAIL")
        lines.append(f"## Critic {name}")
        lines += [f"{i}. [{sv}] {tx}" for i, (sv, tx) in enumerate(notes, 1)] or ["(no notes)"]
        lines.append("")
    fails = sum(1 for sv, _ in A + B if sv == "FAIL")
    lines.append(f"{fails} FAIL, {len(A) + len(B) - fails} NOTE. " + ("Fix every FAIL, then the next round." if fails and a.round < 3 else "Round 3: stop here." if a.round == 3 else "Clean: render the final."))
    (out / f"round_{a.round}.md").write_text("\n".join(lines) + "\n", encoding="utf8")
    print("\n".join(lines))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
