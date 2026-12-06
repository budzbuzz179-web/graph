"""One Kokoro synthesis with capped CPU threads (long runs have hard-crashed this PC).
    python tools/synth_once.py <script.txt> <out.wav> <speed> [voice=am_adam] [threads=2]
Run with the Kokoro uvx env python.
"""
import sys
import torch
voice_id = sys.argv[4] if len(sys.argv) > 4 else "am_adam"
torch.set_num_threads(int(sys.argv[5]) if len(sys.argv) > 5 else 2)
import numpy as np, soundfile as sf
from pathlib import Path
from mcp_kokoro_tts.lib import ensure_provisioned, SpeechEngine, resolve_voice_path, package_voices_dir

text = Path(sys.argv[1]).read_text(encoding="utf-8").strip()
paths = ensure_provisioned(log=lambda m: None)
eng = SpeechEngine(paths)
voice = resolve_voice_path(voice_id, model_dir=paths.model_dir, package_voices=package_voices_dir())
audio = np.concatenate([a for _, _, a in eng._pipeline(text, voice=str(voice), speed=float(sys.argv[3]))])
sf.write(sys.argv[2], audio, 24000, subtype="PCM_16")
print(f"wrote {sys.argv[2]} {len(audio) / 24000:.2f}s")
