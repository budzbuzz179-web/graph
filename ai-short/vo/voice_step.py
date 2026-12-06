"""The voice step, in one command (blocky-shorts-plus):

    python vo/voice_step.py vo/voice.wav script.txt [--max-gap 0.2] [--wpm 260] [--model small]

1. cut every pause longer than --max-gap (vo/cut_pauses.py) -> vo/voice_cut.wav (first word at 0.0 s)
2. measure the speed: words in the script / cut duration * 60. FAIL above --wpm (260), WARN below wpm - 10.
   Fix a FAIL by re-making the voice slower (fewer words per second) - never by stretching the cut file.
3. time every word with faster-whisper aligned to the script (vo/transcribe.py) -> vo/timings.json
4. copy the cut voice to public/voice.wav and run plan/plan_src.py vo/timings.json (shots, captions, tags)

Exit code 1 on a FAIL (speed over the limit, or plan_src.py failing).
"""
import argparse, re, shutil, subprocess, sys, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def duration(p):
    with wave.open(str(p), "rb") as w:
        return w.getnframes() / w.getframerate()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("voice")
    ap.add_argument("script")
    ap.add_argument("--max-gap", type=float, default=0.2)
    ap.add_argument("--wpm", type=float, default=260.0)
    ap.add_argument("--model", default="small")
    a = ap.parse_args()
    py = sys.executable
    cut = ROOT / "vo" / "voice_cut.wav"
    subprocess.run([py, str(ROOT / "vo" / "cut_pauses.py"), a.voice, str(cut), str(a.max_gap)], check=True)
    words = len(re.findall(r"[A-Za-z0-9']+", Path(a.script).read_text(encoding="utf8")))
    d = duration(cut)
    wpm = words / d * 60
    status = "FAIL" if wpm > a.wpm else ("WARN" if wpm < a.wpm - 10 else "OK")
    print(f"SPEED  {words} words in {d:.2f} s = {wpm:.1f} wpm (target about {a.wpm:.0f}, never above): {status}")
    if status == "FAIL":
        print("FAIL   too fast: make the voice again a little slower (TTS speed / read slower), then rerun this step")
        sys.exit(1)
    subprocess.run([py, str(ROOT / "vo" / "transcribe.py"), str(cut), a.script, str(ROOT / "vo" / "timings.json"), a.model], check=True)
    (ROOT / "public").mkdir(exist_ok=True)
    shutil.copyfile(cut, ROOT / "public" / "voice.wav")
    r = subprocess.run([py, str(ROOT / "plan" / "plan_src.py"), str(ROOT / "vo" / "timings.json")])
    sys.exit(r.returncode)


if __name__ == "__main__":
    main()
