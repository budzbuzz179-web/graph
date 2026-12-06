"""Tone-match a voice to a reference mix: compare the 1/3-octave spectrum of the loudest speech windows (200 Hz-14 kHz;
below 200 Hz the reference is mostly music) and print an ffmpeg firequalizer gain list.
    python vo/ref/eqmatch.py ref.mp3 voice.wav"""
import subprocess, sys, numpy as np
from scipy.signal import butter, sosfilt
SR = 48000
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-map", "0:a", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)
F = 200 * 2 ** (np.arange(0, 19) / 3)          # 200 Hz .. ~12.7 kHz
def bands(p):
    m = load(p); W = 4096; n = len(m) // W
    fr = m[:n * W].reshape(n, W)
    vb = sosfilt(butter(4, [300, 3400], "bandpass", fs=SR, output="sos"), m)[:n * W].reshape(n, W)
    e = (vb ** 2).mean(1); sel = fr[e > np.percentile(e, 70)]
    P = (np.abs(np.fft.rfft(sel * np.hanning(W), axis=1)) ** 2).mean(0); f = np.fft.rfftfreq(W, 1 / SR)
    b = np.array([P[(f > c / 2 ** (1 / 6)) & (f < c * 2 ** (1 / 6))].mean() for c in F])
    return 10 * np.log10(b / b[np.argmin(abs(F - 1000))])
d = bands(sys.argv[1]) - bands(sys.argv[2])
d = np.convolve(np.pad(d, 1, mode="edge"), [0.25, 0.5, 0.25], "valid")   # smooth
d = np.clip(d, -9, 6)
print("gains:", " ".join(f"{c:.0f}:{g:+.1f}" for c, g in zip(F, d)), file=sys.stderr)
print("firequalizer=gain_entry='" + ";".join(f"entry({c:.0f},{g:.2f})" for c, g in zip(F, d)) + "'")
