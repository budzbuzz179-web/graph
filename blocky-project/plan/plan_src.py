"""Plan source for "Happy Steps": shots, beats, captions and tags anchored to WORDS of the voice-over, not to seconds.
Re-run after every VO change; the times move with the words. Writes src/plan.gen.ts and plan/SHOTS.md.

    python plan/plan_src.py vo/timings.json

timings.json: {"turns": [{"turn": 1, "words": [{"w": "Hello", "t": 0.12, "end": 0.48}, ...]}, ...]}
An anchor is (turn, word, nth) = that word's onset, or (turn, word, nth, "end") = its end (a cut in the breath after it).
"""
import json, sys
from pathlib import Path

FPS = 30
LEAD = 2  # captions appear 2 frames before the word
CUT_MIN, CUT_MAX = 1.25, 1.5  # a hard cut every 1.25-1.5 s (style.md section 5)
CU_SHARE = 0.5  # at least half the shots are face close-ups

# ---- the story, by words ---------------------------------------------------------------------------------------
# kind: cu = face/bust close-up, med = medium, wide = wide/action, insert = a prop/sky insert
SHOTS = [
    # id,   anchor,                        kind,     mood,   note
    ("S01", (1, "In", 1),                  "med",    "day",  "hook: low 3/4 front, hero walks with flowers popping at every step, trail behind him"),
    ("S02", (1, "grow", 1, "end"),       "cu",     "day",  "CU hero walking, smiling; big flowers pop in the foreground"),
    ("S03", (1, "you're", 1, "end"),          "cu",     "day",  "CU hero beaming (joy), flowers rising behind him"),
    ("S04", (2, "town", 1, "end"),                  "wide",   "day",  "wide: he stops on the lawn and tips his hat; his flower trail across the grass"),
    ("S05", (3, "breakfast", 1, "end"), "cu",   "day",  "CU at his front door: licks a one-scoop breakfast cone, white daisies pop around him"),
    ("S07", (4, "Skipping", 1, "end"),      "cu",     "day",  "CU hero mid-skip, red roses pop at every landing"),
    ("S08", (4, "Roses", 1, "end", 0.32),  "cu",     "day",  "CU Juno walking slowly, sad, empty cone"),
    ("S09", (5, "grown", 1, "end"),        "med",    "day",  "medium low on Juno: every step lands on grey grass, nothing grows"),
    ("S10", (6, "just", 1, "end"),         "wide",   "day",  "high wide: her grey path across the green lawn, Juno at its end"),
    ("S11", (7, "cone", 1, "end"),          "med",    "day",  "medium at the ice-cream cart: the seller hands him a three-scoop cone"),
    ("S12", (7, "scoops", 1, "end", 0.18),       "cu",     "day",  "CU hero walking with the three-scoop cone held high, joy, pink flowers burst behind him"),
    ("S14", (7, "turned", 1, "end"),       "wide",   "day",  "wide: the whole street is pink; he trips over the rock"),
    ("S15", (9, "My", 1, "end"), "insert", "day",  "low angle against the sky: the top scoop arcs over"),
    ("S16", (9, "landed", 1, "end"),    "med",    "day",  "medium on Juno: the scoop drops into her empty cone"),
    ("S17", (9, "cone", 1, "end", 0.2),        "cu",     "day",  "CU Juno: shock, then she laughs"),
    ("S18", (10, "time", 1, "end"),       "cu",     "day",  "CU hero sitting on the grass, watching her, a small smile"),
    ("S20", (11, "feet", 1, "end", 0.02),        "cu",     "day",  "CU Juno: grey under her feet turns green, a huge sunflower pops up beside her"),
    ("S21", (12, "Mine", 1),        "cu",     "day",  "CU hero sad, his flowers wilt grey in the foreground"),
    ("S22", (13, "Best", 1),        "wide",   "gold", "over-the-shoulder payoff: he smiles at her; a tiny flower pops by his hand"),
]
# story beats the motion is timed on (seconds come from the words)
BEATS = {
    "hook": (1, "flowers", 1), "happy": (1, "happy", 1), "gardener": (2, "gardener", 1),
    "ice": (3, "Ice", 1), "daisies": (3, "Daisies", 1), "skip": (4, "Skipping", 1), "roses": (4, "Roses", 1),
    "juno": (5, "Juno", 1), "single": (5, "single", 1), "grey": (6, "grey", 1),
    "bought": (7, "bought", 1), "three": (7, "three", 1), "happy2": (7, "happy", 1), "street": (7, "street", 1), "pink": (7, "pink", 1),
    "tripped": (8, "tripped", 1), "flew": (9, "flew", 1), "landed": (9, "landed", 1), "junos": (9, "Juno's", 1), "cone": (9, "cone", 1),
    "laughed": (10, "laughed", 1), "first": (10, "first", 1), "under": (11, "under", 1), "sunflower": (11, "sunflower", 1),
    "popped": (11, "popped", 1), "mine": (12, "Mine", 1), "went": (12, "went", 1), "honestly": (13, "honestly", 1),
    "best": (13, "Best", 1), "made": (13, "made", 1),
}
# ONE accent word per sentence or moment, never more (PopCaptions renders white only; kept for other caption styles)
ACCENT = {(1, "happy"), (7, "pink"), (11, "sunflower")}
# Painted tags: only the story's key facts, on the key object, about one per 15 s. Never on everything.
TAGS = [
    # (turn, word, text, on-object note)
    (7, "bought", "ICE CREAM", "sign on the cart's awning"),
]
CHUNK_WORDS = 2  # 1-2 lowercase words per caption chunk


def load(p):
    words = []
    for tr in json.loads(Path(p).read_text(encoding="utf8"))["turns"]:
        for w in tr["words"]:
            words.append({"turn": tr["turn"], "w": w["w"], "t": w["t"], "end": w["end"]})
    return words


def clean(w):
    return w.lower().strip(".,!?;:\"")


def find(words, turn, word, nth=1):
    k = 0
    for w in words:
        if w["turn"] == turn and clean(w["w"]) == word.lower():
            k += 1
            if k == nth:
                return w
    raise SystemExit(f"anchor not found: turn {turn} word {word!r} #{nth}")


def at(words, a):
    w = find(words, *a[:3])
    if len(a) > 3 and a[3] == "end":  # optional 5th item: seconds into the breath after the word (cut stays in silence)
        return w["end"] + (a[4] if len(a) > 4 else 0.0)
    return w["t"]


def main(p):
    words = load(p)
    total = words[-1]["end"] + 0.6
    shots = []
    for i, (sid, anchor, kind, mood, note) in enumerate(SHOTS):
        t0 = 0.0 if i == 0 else at(words, anchor)
        shots.append({"id": sid, "t": round(t0, 3), "kind": kind, "mood": mood, "note": note})
    bad = 0
    for a, b in zip(shots, shots[1:] + [{"t": total}]):
        a["end"] = round(b["t"], 3)
        d = a["end"] - a["t"]
        if not (CUT_MIN - 1e-6 <= d <= CUT_MAX + 1e-6):
            print(f"FAIL {a['id']} is {d:.2f} s (need {CUT_MIN}-{CUT_MAX} s)")
            bad += 1
    n_cu = sum(1 for s in shots if s["kind"] == "cu")
    if n_cu < CU_SHARE * len(shots):
        print(f"FAIL only {n_cu}/{len(shots)} close-ups (need >= {CU_SHARE:.0%})")
        bad += 1
    beats = {k: round(at(words, a), 3) for k, a in BEATS.items()}
    caps, chunk = [], []
    for w in words:
        chunk.append(w)
        if len(chunk) == CHUNK_WORDS or w["w"][-1:] in ".,!?;:":
            caps.append(chunk)
            chunk = []
    if chunk:
        caps.append(chunk)
    captions = [{
        "text": " ".join(c["w"].lower() for c in ch),
        "accent": [c["w"].lower() for c in ch if (c["turn"], clean(c["w"])) in ACCENT],
        "frame": max(0, round(ch[0]["t"] * FPS) - LEAD),
    } for ch in caps]
    tags = [{"text": tx, "t": round(find(words, tn, wd)["t"], 3), "note": nt} for tn, wd, tx, nt in TAGS]
    n_acc = sum(1 for c in captions if c["accent"])
    print(f"{len(shots)} shots ({n_cu} close-ups), {len(captions)} caption chunks, {n_acc} accented, {len(tags)} tags, {total:.2f} s")
    if n_acc > max(1, total / 4):
        print("WARN too many accents: about one per sentence")
    if len(tags) > max(1, total / 15 + 1):
        print("WARN too many tags: about one per 15 s, key facts only")
    root = Path(__file__).resolve().parent.parent
    out = root / "src" / "plan.gen.ts"
    out.write_text(
        "// generated by plan/plan_src.py; do not edit\n"
        f"export const FPS = {FPS};\nexport const DURATION = {round(total * FPS)};\n"
        f"export const SHOTS = {json.dumps(shots)} as const;\n"
        f"export const BEATS = {json.dumps(beats)} as const;\n"
        f"export const CAPTIONS = {json.dumps(captions)} as const;\n"
        f"export const TAGS = {json.dumps(tags)} as const;\n", encoding="utf8")
    md = ["# Shots (generated by plan/plan_src.py)", "", "| id | start | len | kind | words | note |", "|---|---|---|---|---|---|"]
    for s in shots:
        said = " ".join(w["w"] for w in words if s["t"] - 1e-6 <= w["t"] < s["end"] - 1e-6)
        md.append(f"| {s['id']} | {s['t']:.2f} | {s['end'] - s['t']:.2f} | {s['kind']} | {said} | {s['note']} |")
    (root / "plan" / "SHOTS.md").write_text("\n".join(md) + "\n", encoding="utf8")
    print("wrote", out.name, "and SHOTS.md")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "vo/timings.json")
