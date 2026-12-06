"""Sound cues for "The Coin on Stonepeak": every flip (toss + ding/buzzer), every action, every cut, on WORDS of the VO.
    python sfx/events_coin.py > sfx/events.json
"""
import json, re, sys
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

# every flip: the toss on its flip word, the result on the result word (must match src/coin/story.ts FLIPS)
FLIPS = [(0.0, (1, "allowed"), True), ((2, "flipped"), (2, "Tails"), False), ((3, "flipped"), (3, "Tails"), False),
         ((7, "flipped"), (7, "Heads"), True), ((8, "flipped"), (8, "Tails"), False), ((9, "flipped"), (9, "Heads"), True),
         ((10, "flipped"), (10, "Heads"), True), ((11, "flipped"), (11, "Tails"), False), ((12, "flipped"), (12, "Tails"), False),
         ((14, "flipped"), (14, "Heads"), True), ((15, "flipped"), (15, "Heads"), True), ((16, "flipped"), (16, "Heads"), True),
         ((17, "flipped"), (17, "Tails"), False), ((20, "flipped"), (20, "Heads"), True), ((23, "flipped"), (24, "Tails"), False),
         ((26, "flipped"), (26, "Heads"), True), ((29, "thought"), (29, "Heads"), True), ((30, "thought"), (30, "Heads"), True)]
for a, b, heads in FLIPS:
    ta = a if isinstance(a, float) else W(*a)
    cue(ta, "cointoss", -3, "toss")
    cue(W(*b), "ding" if heads else "buzzer", 0 if heads else -2, "heads" if heads else "tails")

# scene changes: a whoosh peaking on the cut
for x, y in zip(SHOTS, SHOTS[1:]):
    if x["set"] != y["set"]:
        cue(y["t"] - 0.26, "whoosh", -4, f"to {y['set']}")

# home
cue(W(1, "allowed") + 0.15, "sparkle", -10, "Milo waves")
cue(W(2, "burger"), "boing", -10, "burger up")
cue(W(2, "put") + 0.4, "thud", -8, "burger down")
cue(W(2, "down"), "trombone", -10, "sad dad")
cue(W(3, "Tails") + 0.3, "creak", -8, "mom straightens")
cue(W(3, "morning"), "cricket", -12, "awkward")
cue(W(4, "news") - 0.1, "newsjingle", -4, "TV on")
cue(W(4, "Forever"), "fanfare", -8, "forever")
cue(W(4, "sunset"), "ticktock", -10, "until sunset")
cue(W(5, "Heads"), "gasp", -8, "Milo gasps")
cue(W(5, "buzzer"), "buzzer", -12, "the buzzer he hates")
cue(W(5, "mine"), "stab", -6, "That coin is mine")
# street
cue(W(6, "Brick"), "scratch", -6, "record scratch: Brick")
cue(W(6, "luckiest"), "bling", -8, "luckiest")
cue(W(7, "Zoom"), "whoosh", 0, "ZOOM")
cue(W(7, "Zoom") + 0.05, "run", -8, "Brick runs")
cue(W(8, "whole"), "stampede", -2, "stampede")
cue(W(9, "truck") - 0.3, "jingle", -8, "truck jingle")
cue(W(9, "truck"), "engine", -12, "truck rolls in")
cue(W(9, "Heads") + 0.3, "engine", -10, "drives off")
cue(W(10, "Heads", end=True), "boing", -4, "jump on")
cue(W(11, "zoomed"), "whoosh", -2, "zoom past")
cue(W(11, "zoomed") + 0.3, "jingle", -12, "jingle passing")
cue(W(11, "Ugh"), "raspberry", -4, "UGH")
cue(W(11, "keep") + 0.2, "run", -10, "Brick keeps running")
# base
cue(W(12, "road") - 0.2, "clunk", -8, "truck stops")
cue(W(12, "road") + 0.6, "boing", -10, "Milo hops off")
cue(W(12, "guard"), "growl", -4, "guard dog")
cue(W(12, "sat"), "whimper", -6, "sits")
cue(W(13, "Huh"), "ping", -8, "huh")
cue(W(14, "Heads") + 0.4, "clunk", -8, "sits on chair")
cue(W(14, "Up"), "whir", -6, "lift goes up")
cue(W(15, "sweaty"), "panting", -6, "Brick pants")
cue(W(15, "Heads") + 0.4, "run", -10, "Brick to the trail")
# slope
cue(W(16, "goat"), "bleat", -6, "goat")
cue(W(16, "Bonk"), "bonk", 0, "BONK")
cue(W(16, "Bonk") + 0.1, "creak", -6, "chair swings")
cue(W(17, "Tails") + 0.3, "clunk", -2, "lift stops")
cue(W(18, "stuck"), "creak", -8, "stuck swinging")
cue(W(18, "sun"), "ticktock", -6, "sun going down")
cue(W(19, "Below"), "panting", -8, "Brick below")
cue(W(19, "Closer"), "heartbeat", -6, "closer")
cue(W(19, "closer", 2), "heartbeat", -4, "and closer")
cue(W(20, "Heads") + 0.2, "whir", -4, "lift starts")
cue(W(20, "Go"), "boing", -8, "go")
cue(W(20, "go", 3), "whoosh", -4, "go go go")
# peak
cue(W(21, "exact"), "stab", -6, "same second")
cue(W(22, "Shining"), "sparkle", -4, "coin shines")
cue(W(22, "TV"), "newsjingle", -10, "on TV")
cue(W(23, "grab"), "heartbeat", -4, "suspense")
cue(W(24, "Tails") + 0.05, "scratch", -6, "record scratch")
cue(W(25, "No", 3), "trombone", -6, "NO")
cue(W(26, "grab"), "swish", -6, "Brick grabs")
cue(W(27, "baby"), "fanfare", -2, "heads forever baby")
cue(W(27, "baby") + 0.1, "cheer", -12, "TV crowd")
cue(W(28, "everything"), "sparkle", -6, "gold glow")
cue(W(28, "pops"), "boing", -8, "pops")
cue(W(29, "grabbed"), "squeeze", -2, "HUG")
cue(W(29, "hug"), "ooh", -10, "aww")
cue(W(29, "Why"), "scratch", -6, "why")
cue(W(30, "Don't"), "heartbeat", -6, "uh oh")
cue(W(30, "tumbling"), "stab", -6, "tumbling")
# tumble
cue(W(31, "down") - 0.1, "whoosh", 0, "over the edge")
cue(W(31, "Bonk"), "bonk", 0, "BONK goat")
cue(W(31, "goat"), "bleat", -4, "goat flies")
cue(W(31, "Clang"), "clang", 0, "CLANG")
for k in range(3):
    cue(W(31, "Tumbling") + 0.5 * k, "thud", -4, "tumble")
    cue(W(31, "Tumbling") + 0.25 + 0.5 * k, "boing", -12, "tumble")
cue(W(32, "bottom"), "whoosh", -2, "incoming")
cue(W(32, "town"), "gasp", -6, "town gasps")
# crash
cue(W(33, "Crash"), "crash", 2, "CRASH")
cue(W(33, "Crash") + 0.2, "jingle", -10, "the truck tune glitches")
cue(W(33, "Upside"), "boing", -6, "legs")
cue(W(33, "sprinkles"), "sparkle", -4, "sprinkles")
cue(W(34, "Mom"), "pop", -6, "Mom")
cue(W(34, "Dad"), "pop", -6, "Dad")
cue(W(34, "mayor"), "pop", -6, "mayor")
cue(W(34, "ice"), "pop", -6, "ice cream guy")
cue(W(34, "dog"), "whimper", -8, "dog")
cue(W(34, "stared"), "vinylstop", -4, "stare")
cue(W(35, "Silence"), "cricket", -2, "silence")
cue(W(36, "burst"), "laugh", 0, "town laughs")
cue(W(36, "burst") + 0.4, "laugh", -2, "more laughs")
cue(W(36, "laughing"), "airhorn", -6, "laugh punch")
cue(W(37, "looked"), "whoosh", -10, "looks down")
cue(W(37, "smiled"), "chime", -6, "smile")
cue(W(38, "luck"), "ding", -2, "final ding")
cue(W(38, "luck") + 0.3, "sparkle", -6, "ending sparkle")

# every cut gets a transient: a soft swish on any cut with no cue within 0.12 s of it
for s_ in SHOTS[1:]:
    if not any(abs(e["t"] - s_["t"]) <= 0.05 and e["db"] >= -3 for e in ev):
        cue(s_["t"] - 0.03, "swish", -1, f"cut {s_['id']}")
for x in (10.86, 22.74, 27.18, 34.90, 56.94, 145.24):  # critics round 2: cuts with too soft a transient
    cue(x - 0.02, "pop", -4, "cut transient")
ev.sort(key=lambda e: e["t"])
PL = {"home": "room", "news": "room", "street": "suburb", "base": "suburb", "slope": "snow", "peak": "snow"}
places = []
for s in SHOTS:
    pl = PL[s["set"]]
    if not places or places[-1]["place"] != pl:
        places.append({"t": s["t"], "place": pl})
gaps = [b["t"] - a["t"] for a, b in zip(ev, ev[1:])]
print(f"{len(ev)} cues, longest gap {max(gaps):.2f} s", file=sys.stderr)
print(json.dumps({"duration": round(END, 3), "places": places, "events": ev}, indent=1))
