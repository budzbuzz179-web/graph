import sys, re
from pathlib import Path
import soundfile as sf
from mcp_kokoro_tts.lib import ensure_provisioned, SpeechEngine, resolve_voice_path, package_voices_dir

script, outdir, target_wpm = Path(sys.argv[1]), Path(sys.argv[2]), float(sys.argv[3])
text = script.read_text(encoding="utf-8").strip()
words = len(re.findall(r"[A-Za-z']+", text))
paths = ensure_provisioned(log=lambda m: None)
eng = SpeechEngine(paths)
voice = resolve_voice_path("am_adam", model_dir=paths.model_dir, package_voices=package_voices_dir())

def dur(speed):
    import numpy as np
    outdir.mkdir(parents=True, exist_ok=True)
    audio = np.concatenate([a for _, _, a in eng._pipeline(text, voice=str(voice), speed=speed)])
    p = outdir / f"adam_{speed:.3f}.wav"
    sf.write(str(p), audio, 24000)
    d = len(audio) / 24000
    return p, d

speed = 1.0
for _ in range(3):
    p, d = dur(speed)
    wpm = words / d * 60
    print(f"speed={speed:.3f} dur={d:.2f}s wpm={wpm:.1f}", flush=True)
    if abs(wpm - target_wpm) < 3:
        break
    speed *= target_wpm / wpm
print("WORDS", words)
print("OUT", p)
