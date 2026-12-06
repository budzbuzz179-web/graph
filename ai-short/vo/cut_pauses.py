"""Shorten every pause longer than MAX_GAP seconds to MAX_GAP, and trim leading/trailing silence (first word at 0.0 s).

    python vo/cut_pauses.py vo/voice.wav vo/voice_cut.wav [max_gap=0.2] [threshold_db=-40] [detect_from.wav]

A pause = a stretch where the 10 ms RMS stays below threshold_db (relative to full scale). Each cut is made at the
quietest point and crossfaded over 5 ms so it doesn't click. Prints every pause it shortened.
"""
import sys, wave
import numpy as np


def main(src, dst, max_gap=0.2, thr_db=-40.0, detect=None):
    with wave.open(src, "rb") as w:
        sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
        assert sw == 2, "16-bit PCM expected"
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, ch).astype(np.float32) / 32768
    mono = x.mean(axis=1)
    if detect:  # find the pauses in another take of the same length (same cuts -> same word timings)
        with wave.open(detect, "rb") as w:
            d = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, w.getnchannels()).astype(np.float32) / 32768
        assert abs(len(d) - len(mono)) <= sr // 100, "detect take must have the same length"
        mono = np.resize(d.mean(axis=1), len(mono))
    hop = int(sr * 0.01)
    n = len(mono) // hop
    rms = np.sqrt((mono[: n * hop].reshape(n, hop) ** 2).mean(axis=1) + 1e-12)
    loud = 20 * np.log10(rms) > thr_db

    idx = np.flatnonzero(loud)
    if not len(idx):
        sys.exit("no speech found above threshold")
    first, last = idx[0] * hop, (idx[-1] + 1) * hop

    # silent runs strictly between the first and last loud frame
    keep, cuts = [], []
    start = first
    i = idx[0]
    while i <= idx[-1]:
        if not loud[i]:
            j = i
            while not loud[j]:
                j += 1
            gap = (j - i) * hop / sr
            if gap > max_gap:
                excess = int(((j - i) * hop) - max_gap * sr)
                a = i * hop + int(max_gap * sr / 2)  # keep half the allowed gap after the word...
                keep.append((start, a))
                start = a + excess                   # ...and half before the next one
                cuts.append((i * hop / sr, gap))
            i = j
        else:
            i += 1
    keep.append((start, last))

    fade = int(sr * 0.005)
    out = x[keep[0][0]:keep[0][1]].copy()
    for a, b in keep[1:]:
        seg = x[a:b]
        ramp = np.linspace(0, 1, fade)[:, None]
        out[-fade:] = out[-fade:] * (1 - ramp) + seg[:fade] * ramp
        out = np.concatenate([out, seg[fade:]])

    with wave.open(dst, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
    for t, g in cuts:
        print(f"pause at {t:6.2f}s  {g:.2f}s -> {max_gap:.2f}s")
    print(f"{len(cuts)} pauses shortened; lead {first / sr:.2f}s, tail {(len(mono) - last) / sr:.2f}s trimmed; "
          f"{len(mono) / sr:.2f}s -> {len(out) / sr:.2f}s")


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0], a[1], *(float(v) for v in a[2:4]), *a[4:5])
