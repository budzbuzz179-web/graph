"""Sound cues for "My AI Can't Lie": every effect on a WORD of the voice-over (vo/timings.json), one every ~1-3 s.
    python sfx/events_ai.py > sfx/events.json
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = json.loads((ROOT / "vo" / "timings.json").read_text(encoding="utf8"))["turns"]
plan = (ROOT / "src" / "plan.gen.ts").read_text(encoding="utf8")
SHOTS = json.loads(re.search(r"export const SHOTS = (\[.*?\]) as const;", plan, re.S).group(1))
END = T[-1]["words"][-1]["end"] + 0.6
norm = lambda w: re.sub(r"[^a-z0-9'-]", "", w.lower())


def W(turn, word, nth=1, end=False):
    k = 0
    for tr in T:
        if tr["turn"] != turn:
            continue
        for w in tr["words"]:
            if norm(w["w"]) == norm(word):
                k += 1
                if k == nth:
                    return w["end"] if end else w["t"]
    raise SystemExit(f"cue word not found: {turn} {word} {nth}")


ev = []
def cue(t, kind, db=0, why=""):
    ev.append({"t": round(max(0.0, t), 3), "kind": kind, "db": db, "why": why})

# scene changes: a whoosh peaking on the cut
for a, b in zip(SHOTS, SHOTS[1:]):
    if a["set"] != b["set"]:
        cue(b["t"] - 0.26, "whoosh", -4, f"to {b['set']}")
# hook: typing blips under every bot, a boot chime on "AI"
cue(W(8, "Kai", end=True) + 0.6, "laugh", -10, "giggles")
cue(W(8, "Kai", end=True) + 2.2, "doorbell", -14, "hallway bell")
for k, x in enumerate([0.3, 0.55, 0.8, 1.5, 1.75, 3.3, 3.55, 5.6, 5.75, 5.9, 6.05]):
    cue(x, "blip", -14, "bots typing")
cue(W(1, "AI"), "boot", -6, "own AI")
cue(W(2, "answers"), "chime", -10, "perfect answer")
cue(W(2, "crush"), "sparkle", -8, "crush heart")
cue(W(2, "Perfect"), "bling", -10, "perfect")
cue(W(3, "dad"), "servo", -12, "dad's bot")
cue(W(3, "sorry"), "bwomp", -8, "sorry")
cue(W(3, "mom", end=True), "scratch", -10, "mom unimpressed")
# birthday
cue(W(4, "birthday"), "popper", -8, "party")
cue(W(4, "box") - 0.1, "rip", -4, "box opens")
cue(W(4, "box") + 0.15, "pop", -4, "lid pops")
cue(W(4, "cheapest"), "bwomp", -6, "cheapest")
cue(W(4, "Dented"), "bonk", -6, "dented")
cue(W(4, "blinks"), "glitch", -10, "eye blinks funny")
cue(W(4, "Pebble"), "boot", -6, "Pebble boots")
cue(W(4, "named") + 0.05, "boing", -6, "hops to shoulder")
# glitched Pebble
cue(W(5, "glitched"), "glitch", -4, "glitched")
cue(W(5, "perfect"), "chime", -10, "perfect thing")
cue(W(5, "thinking"), "glitch", -8, "thinking")
cue(W(6, "yells"), "servo", -10, "Pebble winds up")
cue(W(6, "tuna", end=True), "scratch", -2, "record scratch")
cue(W(6, "tuna", end=True) + 0.35, "laugh", -10, "class giggles")
# dodgeball
cue(W(7, "dodgeball"), "boing", -8, "ball bounce")
cue(W(7, "screams"), "glitch", -8, "Pebble screams")
cue(W(7, "Then") + 0.45, "swish", -2, "throw")
cue(W(7, "hits"), "bonk", 0, "ball hits face")
cue(W(7, "face"), "thud", -2, "falls flat")
cue(W(8, "Everybody"), "laugh", -4, "everybody laughs")
cue(W(8, "gold"), "bling", -4, "gold AI")
cue(W(8, "sunglasses"), "swish", -10, "sunglasses")
cue(W(8, "Kai", end=True), "airhorn", -8, "roast")
# Nia busy montage
cue(W(9, "fanciest"), "sparkle", -6, "fanciest AI")
cue(W(10, "ask"), "chime", -10, "asking")
for k in (1, 2, 3):
    cue(W(10, "Nia", k) - 0.15, "doorbell", -10, f"ask {k}")
    cue(W(10, "busy", k), "bwomp", -6, f"busy {k}")
cue(W(9, "Nia"), "sparkle", -10, "Nia")
cue(W(9, "babies"), "chime", -10, "best friends")
cue(W(9, "ten"), "boot", -10, "her AI boots")
# vote
cue(W(11, "vote"), "fanfare", -10, "the vote")
cue(W(12, "pizza"), "kaching", -4, "free pizza")
cue(W(12, "slide"), "whoosh", -4, "water slide")
cue(W(12, "hallway") + 0.1, "splash", -4, "splash")
cue(W(12, "cried"), "ooh", -6, "people cried")
cue(W(12, "out"), "thud", -2, "teacher passes out")
cue(W(13, "turn"), "stab", -8, "my turn")
cue(W(13, "signed"), "chime", -8, "signed up")
cue(W(14, "said"), "glitch", -10, "Pebble talks")
cue(W(14, "friend", end=True) + 0.1, "heartbeat", -6, "miss my friend")
cue(W(15, "Silence"), "cricket", -6, "crickets")
cue(W(15, "L") - 0.05, "airhorn", -2, "L")
cue(W(15, "laughed"), "laugh", -2, "whole school laughs")
cue(W(15, "stared"), "heartbeat", -8, "Nia stares")
# CLIMAX
cue(W(16, "sneezed") - 0.62, "sneeze", 0, "ah-ah-CHOO")
cue(W(16, "spark"), "sparkle", -4, "blue spark")
cue(W(16, "Zap"), "zap", 2, "ZAP")
cue(W(16, "Zap") + 0.6, "ping", -4, "ricochet")
cue(W(17, "bounced"), "ping", -4, "ricochet")
cue(W(17, "bounced") + 0.5, "ping", -4, "ricochet")
cue(W(17, "hit"), "zap", -4, "hits Goldie")
cue(W(17, "AI"), "zap", -6, "hits Lumi")
for k in range(5):
    cue(W(17, "AI") + 0.15 + 0.12 * k, "ping", -10, "hits every AI")
cue(W(18, "glitched"), "glitch", -2, "ALL glitched")
cue(W(18, "Every"), "glitch", -8, "glitch chatter")
cue(W(18, "thinking"), "glitch", -8, "glitch chatter")
cue(W(19, "yelled"), "stab", -6, "confession 1")
cue(W(19, "night-light", end=True), "gasp", -6, "gasp")
cue(W(20, "yelled"), "stab", -6, "confession 2")
cue(W(20, "mystery", 2, end=True), "ooh", -6, "ewww")
cue(W(21, "yelled"), "stab", -6, "confession 3")
cue(W(21, "cupcakes", end=True), "scratch", -6, "cupcakes")
cue(W(22, "stood"), "boing", -4, "Goldie stands")
cue(W(22, "took"), "swish", -2, "sunglasses off")
cue(W(22, "sunglasses"), "bling", -6, "sunglasses fly")
cue(W(22, "teddy"), "boing", -10, "teddy icon")
cue(W(22, "Snuggles", end=True), "vinylstop", -2, "Mister Snuggles")
cue(W(23, "gasped"), "gasp", 0, "whole gym gasps")
cue(W(23, "gasped") + 0.05, "stab", -4, "dramatic chord")
# twist
cue(W(24, "flashing"), "glitch", -6, "Lumi flashing")
cue(W(24, "yes"), "chime", -6, "she said yes")
cue(W(24, "changed"), "glitch", -10, "I changed it")
cue(W(24, "cool", end=True), "bwomp", -8, "busy kids look cool")
cue(W(25, "too"), "heartbeat", -4, "missed you too")
cue(W(25, "too") + 0.3, "sparkle", -6, "aww")
# rescue
cue(W(26, "laugh"), "laugh", -8, "turn to laugh")
cue(W(26, "Please"), "bwomp", -12, "please")
cue(W(27, "chair"), "creak", -4, "chair")
cue(W(27, "yelled"), "boing", -6, "jumps up")
cue(W(27, "Pants"), "airhorn", -6, "Captain Fluffy Pants")
cue(W(28, "Steve"), "pop", -4, "Steve")
cue(W(29, "Gerald"), "pop", -2, "Gerald")
cue(W(30, "started"), "cheer", -2, "whole school")
cue(W(30, "started") + 0.2, "popper", -2, "confetti")
cue(W(30, "snorted"), "snort", 0, "SNORT")
cue(W(30, "snort"), "laugh", -4, "laugh at the snort")
# ending
cue(W(31, "won"), "fanfare", -2, "Pebble won")
cue(W(31, "won") + 0.1, "popper", -6, "confetti")
cue(W(31, "president"), "cheer", -6, "president")
cue(W(32, "rule"), "boot", -6, "first rule")
cue(W(32, "Every"), "glitch", -8, "all glitched")
cue(W(32, "Forever"), "chime", -4, "forever")
cue(W(33, "think"), "laugh", -12, "everyone honest")
cue(W(33, "saying"), "glitch", -10, "Pebble talks")
cue(W(33, "days", end=True), "trombone", -2, "sad trombone")

# every cut gets a transient: a soft swish on any cut with no cue within 0.25 s of it
for s_ in SHOTS[1:]:
    if not any((abs(e["t"] - s_["t"]) <= 0.12 or abs(e["t"] + 0.26 - s_["t"]) <= 0.12) and e["db"] >= -6 for e in ev):
        cue(s_["t"] - 0.03, "swish", -1, f"cut {s_['id']}")
ev.sort(key=lambda e: e["t"])
places = []
for s in SHOTS:
    pl = {"class": "room", "home": "room", "gym": "schoolyard", "hall": "room", "yard": "schoolyard"}[s["set"]]
    if not places or places[-1]["place"] != pl:
        places.append({"t": s["t"], "place": pl})
gaps = [b["t"] - a["t"] for a, b in zip(ev, ev[1:])]
import sys
print(f"{len(ev)} cues, longest gap {max(gaps):.2f} s", file=sys.stderr)
print(json.dumps({"duration": round(END, 3), "places": places, "events": ev}, indent=1))
