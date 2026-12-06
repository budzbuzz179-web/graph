"""Sound effects and ambiences made in code (numpy only: no downloads, no samples, no paid services).

    python sfx/sfx.py demo out/sfx_demo.wav      # every effect once (37: the 8 originals + 29 cartoon effects), then 3 s of every ambience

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


# ------------------------------------------------------------------ "My AI Can't Lie" effects (cartoon / kids comedy)
def _t(dur):
    return np.arange(int(dur * SR)) / SR


def _saw(f, t):
    ph = np.cumsum(np.broadcast_to(f, t.shape)) / SR if np.ndim(f) else f * t
    return (2 * (ph % 1.0) - 1).astype(np.float32)


def _sq(f, t, duty=0.5):
    ph = np.cumsum(np.broadcast_to(f, t.shape)) / SR if np.ndim(f) else f * t
    return np.where(ph % 1.0 < duty, 1.0, -1.0).astype(np.float32)


def _sin(f, t):
    ph = np.cumsum(np.broadcast_to(f, t.shape)) / SR if np.ndim(f) else f * t
    return np.sin(2 * np.pi * ph).astype(np.float32)


def _noise(n, seed):
    return _rng(seed).standard_normal(n).astype(np.float32)


def rip(seed=0, dur=0.4):
    n = int(dur * SR); x = band(_noise(n, seed), 900, 6000)
    crack = (_rng(seed + 1).random(n) < 0.004).astype(np.float32)
    g = np.convolve(crack, np.ones(200) / 20, "same")
    return norm(x * (0.25 + g) * env(n, 0.01, dur * 0.8, 2.5))


def boot(seed=0, dur=0.6):
    t = _t(dur); x = np.zeros_like(t)
    for i, f in enumerate([660, 880, 1320]):
        u = t - i * 0.11
        x += np.where(u > 0, _sin(f, np.maximum(u, 0)) * np.exp(-np.maximum(u, 0) * 7), 0)
    return norm(x)


def blip(seed=0, dur=0.06):
    t = _t(dur); f = 1100 + 300 * (seed % 3)
    return norm(_sq(f, t, 0.3) * env(len(t), 0.002, dur, 6) * 0.6, 0.6)


def servo(seed=0, dur=0.45):
    t = _t(dur); f = 220 + 160 * np.sin(np.pi * t / dur) + 15 * np.sin(2 * np.pi * 31 * t)
    return norm(band(_saw(f, t), 200, 3000) * env(len(t), 0.03, dur, 1.5))


def glitch(seed=0, dur=0.38):
    t = _t(dur); r = _rng(seed); x = np.zeros_like(t)
    seg = int(0.025 * SR)
    for i in range(0, len(t), seg):
        f = r.choice([220, 440, 880, 1760, 3520]) * (1 + 0.1 * r.random())
        x[i:i + seg] = _sq(f, t[i:i + seg], 0.5) * (r.random() > 0.25)
    x = np.round(x * 4) / 4
    return norm(band(x, 150, 7000) * env(len(t), 0.005, dur, 1.2), 0.75)


def scratch(seed=0, dur=0.42):
    t = _t(dur); n = len(t)
    sp = np.sin(np.pi * 2.4 * t / dur)
    x = band(_noise(n, seed), 400, 4000) * 0.5 + 0.6 * _saw(300 + 900 * np.abs(sp), t)
    return norm(band(x, 300, 5000) * np.abs(sp) ** 0.5 * env(n, 0.005, dur, 1.5))


def bonk(seed=0, dur=0.28):
    t = _t(dur); f = 320 * np.exp(-t * 9) + 90
    x = _sin(f, t) * np.exp(-t * 11) + 0.3 * band(_noise(len(t), seed), 1000, 5000) * np.exp(-t * 60)
    return norm(x)


def ooh(seed=0, dur=0.9):
    t = _t(dur); r = _rng(seed); x = np.zeros_like(t)
    for k in range(9):
        f0 = 180 + 160 * r.random()
        f = f0 * (1.15 - 0.25 * t / dur)
        x += _saw(f, t + r.random())
    x = band(x, 250, 900) + 0.3 * band(x, 1800, 2600)
    return norm(x * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7)


def bling(seed=0, dur=0.7):
    t = _t(dur)
    x = _sin(2637, t) + 0.6 * _sin(3951, t) + 0.4 * _sin(5274, t)
    return norm(x * np.exp(-t * 5) * (1 + 0.3 * np.sin(2 * np.pi * 18 * t)))


def kaching(seed=0, dur=0.75):
    t = _t(dur); n = len(t)
    bell = (_sin(1568, t) + 0.7 * _sin(2093, t) + 0.5 * _sin(3136, t)) * np.where(t > 0.12, np.exp(-(t - 0.12) * 4), 0)
    rattle = band(_noise(n, seed), 2000, 8000) * np.exp(-t * 20) * 0.8
    return norm(bell + rattle)


def splash(seed=0, dur=0.7):
    n = int(dur * SR); t = _t(dur)
    return norm(band(_noise(n, seed), 300, 5000) * (np.exp(-t * 6) + 0.4 * np.exp(-((t - 0.15) ** 2) / 0.004)))


def airhorn(seed=0, dur=0.8):
    t = _t(dur); f = 466 * (1 + 0.004 * np.sin(2 * np.pi * 6 * t))
    x = _saw(f, t) + _saw(f * 1.26, t) + _saw(f * 1.005, t)
    return norm(band(x, 300, 4000) * env(len(t), 0.02, dur, 0.6))


def doorbell(seed=0, dur=1.0):
    t = _t(dur)
    a = _sin(988, t) * np.exp(-t * 4)
    u = np.maximum(t - 0.35, 0)
    b = np.where(t > 0.35, _sin(784, u) * np.exp(-u * 3.5), 0)
    return norm(a + b)


def bwomp(seed=0, dur=0.55):
    t = _t(dur); f = 330 * np.exp(-t * 2.5)
    return norm(band(_sq(f, t, 0.4), 100, 2500) * env(len(t), 0.01, dur, 2))


def cricket(seed=0, dur=1.4):
    t = _t(dur); x = _sin(4300, t)
    gate = ((t % 0.42) < 0.12) * (np.sin(2 * np.pi * 60 * t) > 0)
    return norm(x * gate * 0.7, 0.5)


def laugh(seed=0, dur=1.8):
    t = _t(dur); r = _rng(seed); n = len(t); x = np.zeros(n, np.float32)
    for k in range(14):
        f0 = 170 + 260 * r.random(); rate = 4 + 3 * r.random(); ph = r.random() * 6
        v = band(_saw(f0 * (1 + 0.05 * np.sin(2 * np.pi * rate * t + ph)), t), 300, 2500)
        am = np.clip(np.sin(2 * np.pi * rate * t + ph), 0, 1) ** 2
        x += v * am * (0.6 + 0.4 * r.random())
    x += 0.4 * band(_noise(n, seed), 500, 3000) * np.clip(np.sin(2 * np.pi * 5 * t), 0, 1)
    return norm(x * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.4)


def sneeze(seed=0, dur=1.0):
    t = _t(dur); n = len(t)
    ah = band(_saw(260 + 180 * t / 0.6, t), 300, 2500) * np.where(t < 0.62, np.sin(np.pi * t / 0.62) ** 2 * 0.5, 0)
    choo = band(_noise(n, seed), 800, 7000) * np.where(t > 0.62, np.exp(-(t - 0.62) * 14), 0) * 1.6
    return norm(ah + choo)


def zap(seed=0, dur=0.9):
    t = _t(dur); n = len(t)
    f = 1400 * np.exp(-t * 5) + 70
    buzz = _sq(f, t, 0.3) * 0.7 + _saw(f * 0.5, t) * 0.5
    crackle = band(_noise(n, seed), 2000, 9000) * (_rng(seed + 3).random(n) < 0.08)
    return norm((buzz + crackle * 2) * env(n, 0.002, dur, 3))


def ping(seed=0, dur=0.3):
    t = _t(dur); f = 1800 + 200 * (seed % 4)
    return norm((_sin(f, t) + 0.4 * _sin(f * 2.76, t)) * np.exp(-t * 14))


def stab(seed=0, dur=1.1):
    t = _t(dur); x = np.zeros_like(t)
    for f in [146.8, 174.6, 220.0, 293.7]:
        x += _saw(f, t) + _saw(f * 1.004, t)
    return norm(band(x, 80, 3500) * env(len(t), 0.005, dur, 2.2))


def vinylstop(seed=0, dur=0.7):
    t = _t(dur); f = 440 * (1 - t / dur) ** 2 + 20
    return norm(band(_saw(f, t) + _saw(f * 1.5, t), 40, 3000) * (1 - t / dur) ** 0.5)


def heartbeat(seed=0, dur=0.9):
    t = _t(dur); x = np.zeros_like(t)
    for t0, a in [(0.0, 1.0), (0.22, 0.7)]:
        u = np.maximum(t - t0, 0)
        x += np.where(t > t0, _sin(60, u) * np.exp(-u * 18) * a, 0)
    return norm(x)


def creak(seed=0, dur=0.5):
    t = _t(dur); r = _rng(seed)
    f = 90 + 40 * np.sin(2 * np.pi * 3 * t) + 20 * r.standard_normal(len(t)).cumsum() / len(t) * 50
    return norm(band(_saw(np.abs(f) + 40, t), 300, 2500) * env(len(t), 0.05, dur, 1.2))


def cheer(seed=0, dur=2.2):
    n = int(dur * SR); t = _t(dur)
    crowd = band(_pink(n, seed), 400, 4000) * (0.5 + 0.5 * np.sin(np.pi * np.clip(t / dur, 0, 1)))
    return norm(crowd + 0.5 * laugh(seed, dur)[:n])


def snort(seed=0, dur=0.32):
    t = _t(dur); f = 130 + 30 * np.sin(2 * np.pi * 12 * t)
    x = band(_sq(f, t, 0.2), 200, 1800) + 0.5 * band(_noise(len(t), seed), 300, 1500)
    return norm(x * env(len(t), 0.01, dur, 1.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 25 * t)))


def popper(seed=0, dur=0.6):
    n = int(dur * SR); t = _t(dur)
    bang = band(_noise(n, seed), 200, 6000) * np.exp(-t * 40)
    sprinkle = band(_noise(n, seed + 1), 3000, 9000) * (_rng(seed + 2).random(n) < 0.01) * np.exp(-t * 3)
    return norm(bang + 2 * sprinkle)


def fanfare(seed=0, dur=1.5):
    t = _t(dur); x = np.zeros_like(t)
    for t0, f, d in [(0, 523, 0.18), (0.2, 659, 0.18), (0.4, 784, 0.18), (0.62, 1047, 0.85)]:
        u = t - t0; m = (u >= 0) & (u < d)
        x += np.where(m, (_saw(f, np.maximum(u, 0)) + _saw(f * 1.006, np.maximum(u, 0))) * np.minimum(1, np.maximum(u, 0) / 0.02), 0)
    return norm(band(x, 200, 4000) * env(len(t), 0.005, dur, 1.0))


def trombone(seed=0, dur=2.0):
    t = _t(dur); x = np.zeros_like(t)
    for t0, f0, f1, d in [(0, 294, 277, 0.35), (0.42, 277, 262, 0.35), (0.84, 262, 247, 0.35), (1.26, 247, 220, 0.74)]:
        u = t - t0; m = (u >= 0) & (u < d)
        fr = f0 + (f1 - f0) * np.clip(u / d, 0, 1) + (4 * np.sin(2 * np.pi * 6 * u) if d > 0.5 else 0)
        x += np.where(m, _saw(fr, np.maximum(u, 0)) * np.sin(np.pi * np.clip(u / d, 0, 1)) ** 0.5, 0)
    return norm(band(x, 150, 1800))


def gasp(seed=0, dur=0.55):
    n = int(dur * SR); t = _t(dur)
    x = band(_noise(n, seed), 700, 2000) * (1 - t / dur) + band(_noise(n, seed + 1), 1800, 4200) * (t / dur)
    return norm(x * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5)


EFFECTS.update({k: v for k, v in dict(rip=rip, boot=boot, blip=blip, servo=servo, glitch=glitch, scratch=scratch, bonk=bonk, ooh=ooh, bling=bling,
    kaching=kaching, splash=splash, airhorn=airhorn, doorbell=doorbell, bwomp=bwomp, cricket=cricket, laugh=laugh, sneeze=sneeze, zap=zap,
    ping=ping, stab=stab, vinylstop=vinylstop, heartbeat=heartbeat, creak=creak, cheer=cheer, snort=snort, popper=popper, fanfare=fanfare,
    trombone=trombone, gasp=gasp).items()})


# ------------------------------------------------------------------ "The Coin on Stonepeak" effects
def cointoss(seed=0, dur=0.5):
    """thumb flick + metallic ringing spin (a fast tremolo ting)"""
    t = _t(dur); n = len(t)
    flick = band(_noise(n, seed), 2000, 8000) * np.exp(-t * 80)
    ring = sum(_sin(f, t) * a for f, a in [(2637, 1), (3951, 0.5), (5274, 0.25)])
    trem = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * (14 + 10 * t / dur) * t))
    return norm(0.8 * flick + ring * trem * np.exp(-t * 4.5) * 0.6)


def ding(seed=0, dur=0.9):
    """heads: a bright happy two-note bell"""
    t = _t(dur); x = np.zeros_like(t)
    for i, f in enumerate([1318.5, 1975.5]):
        u = np.maximum(t - i * 0.09, 0)
        x += np.where(t >= i * 0.09, (_sin(f, u) + 0.4 * _sin(f * 2.01, u) + 0.2 * _sin(f * 3.02, u)) * np.exp(-u * 5), 0)
    return norm(x)


def buzzer(seed=0, dur=0.6):
    """tails: a game-show wrong-answer buzzer"""
    t = _t(dur)
    x = _saw(110, t) + 0.8 * _sq(116.5, t, 0.5) + 0.3 * _saw(220.5, t)
    return norm(band(x, 80, 2500) * env(len(t), 0.01, dur, 0.8) * (t < dur * 0.92), 0.8)


def jingle(seed=0, dur=2.2):
    """ice-cream truck music box tune (square + bell)"""
    notes = [784, 659, 784, 880, 784, 659, 523, 587, 659, 523]
    t = _t(dur); x = np.zeros_like(t); step = dur / len(notes)
    for i, f in enumerate(notes):
        u = t - i * step
        m = (u >= 0) & (u < step * 1.4)
        uu = np.maximum(u, 0)
        x += np.where(m, (_sq(f, uu, 0.25) * 0.35 + _sin(f * 2, uu) * 0.5) * np.exp(-uu * 6), 0)
    return norm(band(x, 200, 6000))


def engine(seed=0, dur=1.6):
    t = _t(dur); f = 42 + 18 * np.clip(t / dur, 0, 1)
    x = _saw(f, t) * (0.6 + 0.4 * np.sin(2 * np.pi * f * 0.5 * t)) + 0.3 * band(_noise(len(t), seed), 60, 400)
    return norm(band(x, 30, 900) * env(len(t), 0.15, dur, 1.0), 0.8)


def growl(seed=0, dur=0.8):
    t = _t(dur); f = 85 + 15 * np.sin(2 * np.pi * 5 * t)
    x = _saw(f, t) * (0.7 + 0.3 * band(_noise(len(t), seed), 20, 60) * 5)
    return norm(band(x, 80, 1200) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5)


def whimper(seed=0, dur=0.7):
    t = _t(dur); f = 900 * np.exp(-t * 1.2) + 500 + 60 * np.sin(2 * np.pi * 7 * t)
    return norm(band(_saw(f, t), 400, 3000) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.2, 0.6)


def bleat(seed=0, dur=0.7):
    t = _t(dur); f = 420 + 30 * np.sin(2 * np.pi * 9 * t)
    vib = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 11 * t))
    return norm(band(_saw(f, t), 300, 3500) * vib * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7)


def clang(seed=0, dur=1.2):
    t = _t(dur); x = np.zeros_like(t)
    for f, a, d in [(523, 1, 3), (1307, 0.7, 4), (2184, 0.5, 6), (3170, 0.35, 8), (4410, 0.2, 10)]:
        x += a * _sin(f * (1 + 0.002 * seed), t) * np.exp(-t * d)
    x += band(_noise(len(t), seed), 2000, 8000) * np.exp(-t * 60)
    return norm(x)


def crash(seed=0, dur=1.4):
    n = int(dur * SR); t = _t(dur)
    boom = _sin(60 * np.exp(-t * 3) + 35, t) * np.exp(-t * 4)
    debris = band(_noise(n, seed), 300, 7000) * np.exp(-t * 3.5)
    tinkle = band(_noise(n, seed + 3), 4000, 9000) * (_rng(seed).random(n) < 0.02) * np.exp(-t * 2) * 6
    return norm(1.2 * boom + debris + tinkle)


def stampede(seed=0, dur=2.6):
    n = int(dur * SR); x = np.zeros(n, np.float32); r = _rng(seed)
    for k in range(70):
        i = int(r.random() * (n - 4000)); s = thud(seed + k, 0.12) * (0.3 + 0.7 * r.random())
        x[i:i + len(s)] += s[: n - i]
    x += 0.4 * band(_noise(n, seed + 9), 100, 800)
    return norm(x * np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1)) ** 0.6)


def whir(seed=0, dur=1.2):
    t = _t(dur); f = 120 + 260 * (1 - np.exp(-t * 4))
    return norm(band(_saw(f, t) + 0.5 * _sq(f * 2, t), 100, 3000) * env(len(t), 0.05, dur, 1.2), 0.7)


def clunk(seed=0, dur=0.5):
    t = _t(dur)
    x = _sin(140 * np.exp(-t * 5) + 70, t) * np.exp(-t * 12) + 0.7 * band(_noise(len(t), seed), 500, 3000) * np.exp(-t * 30)
    return norm(x)


def newsjingle(seed=0, dur=1.6):
    t = _t(dur); x = np.zeros_like(t)
    for i, f in enumerate([523, 659, 784, 1047]):
        u = np.maximum(t - i * 0.14, 0)
        x += np.where(t >= i * 0.14, (_saw(f, u) * 0.3 + _sin(f, u)) * np.exp(-u * (3 if i == 3 else 9)), 0)
    return norm(band(x, 200, 7000))


def ticktock(seed=0, dur=2.0):
    t = _t(dur); x = np.zeros_like(t)
    for k in range(int(dur / 0.25)):
        u = np.maximum(t - k * 0.25, 0)
        f = 2400 if k % 2 == 0 else 1800
        x += np.where(t >= k * 0.25, _sin(f, u) * np.exp(-u * 120), 0)
    return norm(x, 0.7)


def squeeze(seed=0, dur=0.5):
    t = _t(dur); f = 600 + 900 * np.sin(np.pi * t / dur)
    return norm(band(_sq(f, t, 0.4), 400, 4000) * np.sin(np.pi * np.clip(t / dur, 0, 1)), 0.7)


def raspberry(seed=0, dur=0.6):
    t = _t(dur); f = 95 + 10 * np.sin(2 * np.pi * 23 * t)
    return norm(band(_saw(f, t) * (0.6 + 0.4 * _sq(23, t)), 80, 2500) * env(len(t), 0.02, dur, 1.2))


def panting(seed=0, dur=1.6):
    n = int(dur * SR); t = _t(dur)
    puff = np.abs(np.sin(2 * np.pi * 2.6 * t)) ** 3
    return norm(band(_noise(n, seed), 500, 2500) * puff * 0.6, 0.5)


def run(seed=0, dur=1.2):
    n = int(dur * SR); x = np.zeros(n, np.float32)
    for k in range(int(dur / 0.16)):
        i = int(k * 0.16 * SR); s = step(seed + k, 0.07)
        x[i:i + len(s)] += s[: n - i]
    return norm(x, 0.7)


EFFECTS.update(dict(cointoss=cointoss, ding=ding, buzzer=buzzer, jingle=jingle, engine=engine, growl=growl, whimper=whimper, bleat=bleat,
    clang=clang, crash=crash, stampede=stampede, whir=whir, clunk=clunk, newsjingle=newsjingle, ticktock=ticktock, squeeze=squeeze,
    raspberry=raspberry, panting=panting, run=run))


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
