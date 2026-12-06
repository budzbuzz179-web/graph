"""Plan source for a vertical blocky Short: shots, accents and tags anchored to WORDS of the voice-over, not to seconds.
Re-run after every VO change; the times move with the words. Writes src/plan.gen.ts (and prints a short report).

    python plan/plan_src.py vo/timings.json

timings.json: {"turns": [{"turn": 1, "words": [{"w": "Hello", "t": 0.12, "end": 0.48}, ...]}, ...]}
"""
import json, sys
from pathlib import Path

FPS = 60  # the AI Short renders at 60 fps
LEAD = 2  # captions appear 2 frames before the word

# ---- the story, by words ---------------------------------------------------------------------------------------
# A shot starts on its anchor: (turn, word, nth) = the word's onset, (turn, word, nth, "end") = its end, and
# (turn, word, nth, "end", secs) = secs into the breath after it (a cut in silence, when no word edge lands in 1.25-1.5 s).
# A shot starts on its anchor word (turn, word, occurrence). Keep 4-7 s per shot on a Short, a cut only where the
# picture needs to change (a new subject, a reaction, the payoff). Each shot names its act mood.
# (id, anchor, set, lens). set: home | news | street | base | slope | peak. lens (src/ai/lens.ts):
#   med:/close:/full:/low:/high:<who>  bot:<who> (its AI's screen)  two:<a>,<b>  ots:<a>,<b> (over a's shoulder onto b)
#   wide:<view>  obj:<thing>
L = [
 ("S001",(1,"In",1),"home","coin:milo"), ("S002",(1,"decides",1),"home","close:milo"), ("S003",(1,"allowed",1),"home","med:milo"),
 ("S005",(2,"My",1),"home","med:dad"), ("S007",(2,"Tails",1,"pre",0.4),"home","coin:dad"), ("S008",(2,"So",1),"home","med:dad"),
 ("S009",(3,"My",1),"home","high:mom"), ("S010",(3,"Tails",1,"pre",0.4),"home","coin:mom"), ("S011",(3,"She's",1),"home","close:mom"),
 ("S012",(4,"Then",1),"home","wide:tv"), ("S013",(4,"mayor",1),"news","med:mayor"), ("S014",(4,"Stonepeak",1),"news","obj:screen"),
 ("S015",(4,"Whoever",1),"news","close:mayor"), ("S016",(4,"Forever",1),"news","med:mayor"), ("S017",(4,"hunt",1),"news","wide:news"),
 ("S018",(5,"Heads",1),"home","close:milo"), ("S020",(5,"That",1),"home","low:milo"),
 ("S021",(6,"Only",1),"street","wide:street"), ("S022",(6,"Brick",1),"street","low:brick"), ("S023",(6,"luckiest",1),"street","med:brick"),
 ("S024",(7,"Brick",1),"street","med:brick"), ("S025",(7,"Heads",1,"pre",0.5),"street","coin:brick"), ("S026",(7,"Zoom",1),"street","wide:brickrun"),
 ("S027",(8,"I",1),"street","med:milo"), ("S028",(8,"Tails",1,"pre",0.4),"street","coin:milo"), ("S029",(8,"whole",1),"street","wide:stampede"), ("S030",(8,"past",1),"street","close:milo"),
 ("S031",(9,"Then",1),"street","wide:truck"), ("S032",(9,"driver",1),"street","obj:cab"),
 ("S034",(10,"I",1),"street","med:milo"), ("S035",(10,"Heads",1,"pre",0.55),"street","coin:milo"),
 ("S037",(10,"Heads",1,"end"),"street","wide:board"), ("S038",(11,"He",1),"street","med:brick"), ("S039",(11,"Tails",1,"pre",0.5),"street","coin:brick"),
 ("S040",(11,"Ugh",1),"street","close:brick"), ("S041",(11,"had",1),"street","wide:brickbehind"),
 ("S042",(12,"At",1),"base","wide:gate"), ("S043",(12,"guard",1),"base","med:dog"), ("S044",(12,"Tails",1,"pre",0.4),"base","coin:dog"), ("S045",(12,"He",1),"base","two:dog,milo"),
 ("S046",(13,"Huh",1),"base","ots:dog,milo"),
 ("S048",(14,"At",1),"base","wide:base"), ("S049",(14,"flipped",1),"base","med:milo"), ("S050",(14,"Heads",1,"pre",0.5),"base","coin:milo"), ("S051",(14,"Up",1),"slope","wide:lift"),
 ("S052",(15,"Brick",1),"base","med:brick"), ("S053",(15,"He",1),"base","close:brick"), ("S054",(15,"Heads",1,"pre",0.5),"base","coin:brick"),
 ("S055",(16,"Then",1),"slope","wide:goat"), ("S056",(16,"headbutt",1),"slope","med:goat"), ("S057",(16,"Heads",1,"pre",0.4),"slope","coin:goat"), ("S058",(16,"Bonk",1),"slope","wide:chair"),
 ("S059",(17,"Then",1),"base","med:operator"), ("S060",(17,"keep",1),"base","close:operator"), ("S061",(17,"Tails",1,"pre",0.4),"base","coin:operator"),
 ("S062",(18,"The",1),"slope","wide:chair"), ("S063",(18,"stuck",1),"slope","close:milo"), ("S064",(18,"sun",1),"slope","wide:sunset"),
 ("S065",(19,"Below",1),"slope","pov:brick"), ("S067",(19,"And",1),"slope","close:milo"),
 ("S068",(20,"Then",1),"base","med:operator"), ("S069",(20,"Heads",1,"pre",0.4),"base","coin:operator"), ("S070",(20,"Go",1),"slope","med:milo"),
 ("S072",(21,"Brick",1),"peak","wide:peak"), ("S073",(21,"exact",1),"peak","two:brick,milo"),
 ("S074",(22,"There",1),"peak","obj:coin"), ("S075",(22,"Shining",1),"peak","close:milo"), ("S076",(22,"whole",1),"base","wide:screen"),
 ("S077",(23,"I",1),"peak","med:milo"), ("S078",(24,"Tails",1,"pre",0.5),"peak","coin:milo"),
 ("S079",(25,"No",1),"peak","close:milo"), ("S080",(25,"No",3),"peak","low:milo"),
 ("S081",(26,"Brick",1),"peak","med:brick"), ("S082",(26,"Heads",1,"pre",0.4),"peak","coin:brick"), ("S083",(27,"Heads",1),"peak","wide:brickhigh"),
 ("S084",(28,"But",1),"peak","close:brick"), ("S085",(28,"everything",1),"peak","med:brick"),
 ("S086",(29,"Brick",1),"peak","close:brick"), ("S087",(29,"Heads",1,"pre",0.4),"peak","coin:brick"), ("S088",(29,"He",1),"peak","two:brick,milo"), ("S089",(29,"Why",1),"peak","close:brick"),
 ("S091",(30,"Then",1),"peak","close:brick"), ("S092",(30,"tumbling",1),"peak","med:brick"), ("S093",(30,"Heads",1,"pre",0.4),"peak","coin:brick"),
 ("S094",(31,"And",1),"slope","wide:tumble"), ("S095",(31,"Bonk",1,"pre",0.6),"slope","wide:goat"), ("S096",(31,"Clang",1),"slope","wide:tumble2"), ("S097",(31,"Tumbling",1),"slope","follow:brick"),
 ("S099",(32,"All",1),"base","wide:basecrowd"), ("S100",(32,"Right",1),"base","wide:crowd"),
 ("S101",(33,"Crash",1),"base","obj:truck"), ("S102",(33,"Upside",1),"base","obj:legs"), ("S103",(33,"Covered",1),"base","wide:crash"),
 ("S104",(34,"Mom",1),"base","med:mom"), ("S105",(34,"Dad",1),"base","med:dad"), ("S106",(34,"mayor",1),"base","med:mayor"), ("S107",(34,"ice",1),"base","med:driver"),
 ("S108",(34,"Even",1),"base","med:dog"), ("S109",(34,"Everyone",1),"base","wide:crowd"),
 ("S110",(35,"Silence",1),"base","obj:legs"), ("S111",(36,"Then",1),"base","wide:crowd"), ("S112",(36,"laughing",1),"base","med:dad"),
 ("S113",(37,"And",1),"peak","wide:sunsetpeak"), ("S114",(37,"looked",1),"peak","wide:lookdown"), ("S115",(37,"smiled",1),"peak","close:milo"),
 ("S116",(38,"Turns",1),"peak","low:milo"), ("S117",(38,"bad",1),"peak","wide:sunsetpeak"),
]
SHOTS = [(i, a, st, ln) for i, a, st, ln in L]
ACCENT = set()
TAGS = []
CHUNK_WORDS = 2  # 1-2 lowercase words per caption chunk


def load(p):
    words = []
    for tr in json.loads(Path(p).read_text(encoding="utf8"))["turns"]:
        for w in tr["words"]:
            words.append({"turn": tr["turn"], "w": w["w"], "t": w["t"], "end": w["end"]})
    return words


def find(words, turn, word, nth=1):
    k = 0
    for w in words:
        if w["turn"] == turn and w["w"].lower().strip(".,!?;:\"'") == word.lower():
            k += 1
            if k == nth:
                return w
    raise SystemExit(f"anchor not found: turn {turn} word {word!r} #{nth}")


def at(words, a):
    w = find(words, *a[:3])
    if len(a) > 3 and a[3] == "end":
        return w["end"] + (a[4] if len(a) > 4 else 0.0)
    if len(a) > 3 and a[3] == "pre":  # a coin shot opens a little before the result word, so the toss is seen
        return w["t"] - a[4]
    return w["t"]


def main(p):
    words = load(p)
    total = words[-1]["end"] + 0.6
    shots = []
    for i, (sid, anchor, st, lens) in enumerate(SHOTS):
        t0 = 0.0 if i == 0 else at(words, anchor)
        shots.append({"id": sid, "t": round(t0, 3), "set": st, "lens": lens})
    for a, b in zip(shots, shots[1:] + [{"t": total}]):
        a["end"] = round(b["t"], 3)
        if a["end"] - a["t"] < 0.75:
            print(f"WARN {a['id']} is only {a['end'] - a['t']:.2f} s")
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
        "accent": [c["w"].lower() for c in ch if (c["turn"], c["w"].lower().strip(".,!?;:")) in ACCENT],
        "frame": max(0, round(ch[0]["t"] * FPS) - LEAD),
    } for ch in caps]
    tags = [{"text": tx, "t": round(find(words, tn, wd)["t"], 3), "note": nt} for tn, wd, tx, nt in TAGS]
    n_acc = sum(1 for c in captions if c["accent"])
    print(f"{len(shots)} shots, {len(captions)} caption chunks, {n_acc} accented, {len(tags)} tags, {total:.2f} s")
    if n_acc > max(1, total / 4):
        print("WARN too many accents: about one per sentence")
    if len(tags) > max(1, total / 15 + 1):
        print("WARN too many tags: about one per 15 s, key facts only")
    out = Path(__file__).resolve().parent.parent / "src" / "plan.gen.ts"
    out.write_text(
        "// generated by plan/plan_src.py; do not edit\n"
        f"export const FPS = {FPS};\nexport const DURATION = {round(total * FPS)};\n"
        f"export const SHOTS = {json.dumps(shots)} as const;\n"
        f"export const CAPTIONS = {json.dumps(captions)} as const;\n"
        f"export const TAGS = {json.dumps(tags)} as const;\n"
        f"export const WORDS: [string, number, number, number][] = {json.dumps([[w['w'], w['t'], w['end'], w['turn']] for w in words])};\n", encoding="utf8")
    print("wrote", out.name)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "vo/timings.json")
