"""Sound effects and ambiences made in code (numpy only: no downloads, no samples, no paid services).

    python sfx/sfx.py demo out/sfx_demo.wav      # every effect once, then 3 s of every ambience

Effects (mono float32, 48 kHz, peak ~0.9): whoosh (a cut), pop (something appears), thud (a fall / landing),
boing (a bounce / surprise), sparkle (magic, a payoff), swish (a fast arm), step (a footstep), chime (a small "ding").
Ambiences (a quiet bed per place, any length, loop-free): suburb, store, space, boardwalk, schoolyard, snow, room.
Every sound is seeded, so the same events always make the same file (renders stay deterministic).
"""
import sys, wave
import numpy as np

SR = 48000


def _rng(seed):
    return np.random.default_rng(seed)


def band(x, lo, hi, soft=0.25):
    """FFT band filter with soft edges (lo/hi in Hz; lo=0 -> low-pass, hi=None -> high-pass)."""
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    m = np.ones_like(f)
    if lo:
        m *= 1 / (1 + (lo / np.maximum(f, 1)) ** (4 / soft * 0.25))
    if hi:
        m *= 1 / (1 + (f / hi) ** (4 / soft * 0.25))
    return np.fft.irfft(X * m, n).astype(np.float32)


def env(n, a, d, curve=4.0):
    """attack a s (linear), then exponential decay over d s"""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), np.exp(-curve * (t - a) / max(d, 1e-4)))
    return e.astype(np.float32)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return (x / m * peak).astype(np.float32)


def sweep(f0, f1, dur, shape="exp"):
    n = int(dur * SR)
    u = np.linspace(0, 1, n)
    f = f0 * (f1 / f0) ** u if shape == "exp" else f0 + (f1 - f0) * u
    return np.sin(2 * np.pi * np.cumsum(f) / SR).astype(np.float32)


# ------------------------------------------------------------------ effects
def whoosh(seed=0, dur=0.42):
    n = int(dur * SR)
    noise = _rng(seed).standard_normal(n).astype(np.float32)
    lo, mid, hi = band(noise, 150, 700), band(noise, 600, 2200), band(noise, 2000, 7000)
    u = np.linspace(0, 1, n)
    # the band rises past the listener: low -> mid -> high, loudest a little after the middle
    x = lo * np.clip(1 - 2 * u, 0, 1) + mid * np.sin(np.pi * u) + hi * np.clip(2 * u - 1, 0, 1)
    e = np.sin(np.pi * np.clip(u / 0.62, 0, 1)) ** 1.5 * np.where(u < 0.62, 1, np.exp(-6 * (u - 0.62)))
    return norm(x * e, 0.8)


def pop(seed=0, dur=0.14):
    n = int(dur * SR)
    tone = sweep(1100 + 200 * _rng(seed).random(), 320, dur)
    click = band(_rng(seed + 1).standard_normal(n).astype(np.float32), 1500, 6000) * env(n, 0.001, 0.012)
    return norm(tone * env(n, 0.002, 0.08, 5) + 0.35 * click, 0.85)


def thud(seed=0, dur=0.45):
    n = int(dur * SR)
    body = sweep(95, 42, dur) * env(n, 0.003, 0.3, 4)
    grit = band(_rng(seed).standard_normal(n).astype(np.float32), 60, 900) * env(n, 0.001, 0.07, 5)
    return norm(body + 0.6 * grit, 0.9)


def boing(seed=0, dur=0.55):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 180 + 260 * (1 - np.exp(-6 * t)) + 35 * np.sin(2 * np.pi * 14 * t) * np.exp(-3 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return norm(x * env(n, 0.004, 0.4, 3), 0.75)


def sparkle(seed=0, dur=0.7):
    n = int(dur * SR)
    r = _rng(seed)
    x = np.zeros(n, np.float32)
    for k in range(7):
        t0 = int(r.uniform(0, 0.45) * SR)
        f = r.uniform(2200, 5200)
        m = n - t0
        tt = np.arange(m) / SR
        x[t0:] += (np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.09) * r.uniform(0.5, 1)).astype(np.float32)
    return norm(x, 0.6)


def swish(seed=0, dur=0.18):
    n = int(dur * SR)
    x = band(_rng(seed).standard_normal(n).astype(np.float32), 1200, 9000)
    u = np.linspace(0, 1, n)
    return norm(x * np.sin(np.pi * u) ** 2, 0.6)


def step(seed=0, dur=0.07):
    n = int(dur * SR)
    x = band(_rng(seed).standard_normal(n).astype(np.float32), 80, 1400) * env(n, 0.002, 0.03, 6)
    return norm(x + 0.5 * sweep(140, 90, dur) * env(n, 0.002, 0.03, 6), 0.5)


def chime(seed=0, dur=0.8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 1318.5 * (1 + 0.01 * _rng(seed).standard_normal())
    x = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.08)
    return norm(x * env(n, 0.002, 0.6, 4), 0.55)


EFFECTS = {"whoosh": whoosh, "pop": pop, "thud": thud, "boing": boing, "sparkle": sparkle, "swish": swish, "step": step, "chime": chime}


# ------------------------------------------------------------------ ambiences (quiet beds, any length)
def _pink(n, seed):
    w = _rng(seed).standard_normal(n).astype(np.float32)
    X = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    X /= np.sqrt(np.maximum(f, 20))
    return norm(np.fft.irfft(X, n), 1.0)


def _lfo(n, hz, phase=0.0, lo=0.6, hi=1.0):
    t = np.arange(n) / SR
    return (lo + (hi - lo) * (0.5 + 0.5 * np.sin(2 * np.pi * hz * t + phase))).astype(np.float32)


def _scatter(n, seed, every, make, jitter=0.6):
    r = _rng(seed)
    x = np.zeros(n, np.float32)
    t = r.uniform(0.2, every)
    while t < n / SR:
        s = make(r)
        i = int(t * SR)
        m = min(len(s), n - i)
        x[i:i + m] += s[:m]
        t += every * r.uniform(1 - jitter, 1 + jitter)
    return x


def _chirp(r):
    out = []
    for _ in range(r.integers(2, 5)):
        d = r.uniform(0.05, 0.11)
        f0 = r.uniform(2600, 4200)
        s = sweep(f0, f0 * r.uniform(1.15, 1.5), d) * env(int(d * SR), 0.005, d, 3)
        out += [s, np.zeros(int(r.uniform(0.03, 0.08) * SR), np.float32)]
    return np.concatenate(out) * r.uniform(0.25, 0.5)


def _gull(r):
    d = r.uniform(0.35, 0.6)
    n = int(d * SR)
    t = np.arange(n) / SR
    f = r.uniform(1100, 1400) * (1 - 0.35 * t / d) * (1 + 0.04 * np.sin(2 * np.pi * 9 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return ((np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * t / d) * r.uniform(0.15, 0.3)).astype(np.float32)


def ambience(place, dur, seed=7):
    n = int(dur * SR)
    if place == "suburb":
        wind = band(_pink(n, seed), 80, 900) * _lfo(n, 0.11, 0, 0.35, 0.7)
        return norm(0.5 * wind + _scatter(n, seed + 1, 1.6, _chirp), 0.5)
    if place == "store":
        t = np.arange(n) / SR
        hum = (0.4 * np.sin(2 * np.pi * 60 * t) + 0.2 * np.sin(2 * np.pi * 120 * t)).astype(np.float32)
        room = band(_pink(n, seed), 100, 2500) * 0.35
        ding = _scatter(n, seed + 2, 6.0, lambda r: chime(int(r.integers(1e6)), 0.8) * 0.35)
        return norm(0.4 * hum + room + ding, 0.5)
    if place == "space":
        t = np.arange(n) / SR
        drone = (np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 82.4 * t + 0.3 * np.sin(2 * np.pi * 0.07 * t))).astype(np.float32)
        air = band(_pink(n, seed), 200, 1800) * _lfo(n, 0.05, 1, 0.2, 0.5)
        return norm(0.6 * drone * _lfo(n, 0.09, 0, 0.7, 1.0) + air, 0.5)
    if place == "boardwalk":
        waves = band(_pink(n, seed), 60, 2500) * (_lfo(n, 0.13, 0, 0.15, 1.0) ** 2)
        return norm(waves + _scatter(n, seed + 3, 3.2, _gull), 0.5)
    if place == "schoolyard":
        r = _rng(seed)
        talk = band(_rng(seed + 4).standard_normal(n).astype(np.float32), 250, 1400)
        syl = np.repeat(r.uniform(0.2, 1.0, n // 2400 + 1), 2400)[:n].astype(np.float32)
        syl = band(syl - syl.mean(), 0, 8) + syl.mean()
        bounce = _scatter(n, seed + 5, 2.5, lambda q: thud(int(q.integers(1e6)), 0.2) * 0.25)
        return norm(talk * syl * 0.6 + bounce + 0.3 * _scatter(n, seed + 6, 2.2, _chirp), 0.5)
    if place == "snow":
        a, b = band(_pink(n, seed), 200, 700), band(_pink(n, seed + 1), 600, 1600)
        u = _lfo(n, 0.07, 0, 0.0, 1.0)
        return norm((a * (1 - u) + b * u) * _lfo(n, 0.19, 2, 0.4, 1.0), 0.5)
    if place == "room":
        return norm(band(_pink(n, seed), 60, 1200) * 0.3, 0.3)
    raise SystemExit(f"unknown place {place!r}: suburb, store, space, boardwalk, schoolyard, snow, room")


PLACES = ["suburb", "store", "space", "boardwalk", "schoolyard", "snow", "room"]


def write_wav(path, x, channels=1):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(channels)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "demo":
        parts = []
        for name, fn in EFFECTS.items():
            parts += [fn(1), np.zeros(int(0.35 * SR), np.float32)]
        for p in PLACES:
            parts += [ambience(p, 3.0), np.zeros(int(0.3 * SR), np.float32)]
        write_wav(sys.argv[2], np.concatenate(parts))
        print("wrote", sys.argv[2], f"({', '.join(EFFECTS)}; ambiences {', '.join(PLACES)})")
    else:
        print(__doc__)
