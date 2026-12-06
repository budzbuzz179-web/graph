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
# (id, anchor, set, lens). set: class | home | gym | hall | yard. lens (src/ai/lens.ts):
#   med:/close:/full:/low:/high:<who>  bot:<who> (its AI's screen)  two:<a>,<b>  ots:<a>,<b> (over a's shoulder onto b)
#   wide:<view>  obj:<thing>
L = [
 ("S001",(1,"In",1),"class","med:kai"), ("S002",(1,"birthday",1),"class","two:kid1,kai"), ("S003",(1,"AI",1),"class","bot:kid1"),
 ("S004",(1,"talking",1),"class","wide:class"),
 ("S005",(2,"answers",1),"class","ots:bun,kid2"), ("S006",(2,"texts",1),"class","bot:kid3"), ("S007",(2,"talks",1),"class","two:kid4,kid5"),
 ("S008",(2,"Perfect",1),"class","med:kid4"),
 ("S009",(3,"My",1),"home","med:dad"), ("S010",(3,"twenty",1),"home","close:dad"), ("S011",(3,"His",1),"home","bot:dad"),
 ("S012",(3,"to",1),"home","two:dad,mom"),
 ("S013",(4,"So",1),"home","wide:home"), ("S014",(4,"opened",1),"home","obj:box"), ("S015",(4,"cheapest",1),"home","close:kai"),
 ("S016",(4,"Dented",1),"home","obj:boxbot"), ("S018",(4,"named",1),"home","med:kai"),
 ("S019",(5,"And",1),"class","two:kai,kid1"), ("S020",(5,"Every",1),"class","bot:kid2"), ("S021",(5,"Pebble",2),"class","med:kai"),
 ("S023",(6,"In",1),"class","wide:class"), ("S024",(6,"yells",1),"class","bot:kai"),
 ("S026",(6,"breath",1),"class","close:bun"),
 ("S028",(7,"In",1),"gym","wide:dodge"), ("S029",(7,"screams",1),"gym","bot:kai"), ("S030",(7,"scared",1),"gym","close:kai"), ("S032",(7,"ball",2),"gym","med:kai"),
 ("S033",(8,"Everybody",1),"gym","wide:dodgekids"), ("S034",(8,"Especially",1),"gym","low:dex"),
 ("S036",(8,"gold",1),"gym","bot:dex"), ("S037",(8,"It",1),"gym","two:dex,kai"), ("S038",(8,"Nice",1),"gym","bot:dex"),
 ("S039",(9,"But",1),"hall","med:kai"), ("S040",(9,"Nia",1),"hall","med:nia"), ("S041",(9,"since",1),"hall","two:kai,nia"),
 ("S042",(9,"Then",1),"hall","bot:nia"), ("S043",(9,"fanciest",1),"hall","low:nia"),
 ("S044",(10,"Now",1),"hall","ots:kai,nia"), ("S045",(10,"her",2),"hall","close:nia"), ("S046",(10,"Nia",1),"hall","bot:nia"),
 ("S047",(10,"Nia",2),"yard","two:kai,nia"), ("S048",(10,"Nia",3),"yard","bot:nia"),
 ("S050",(11,"Then",1),"gym","wide:stage"), ("S051",(11,"Dex",1),"gym","low:dex"),
 ("S053",(12,"His",1),"gym","med:dex"), ("S054",(12,"pizza",1),"gym","bot:dex"), ("S055",(12,"And",1),"gym","bot:dex"),
 ("S056",(12,"People",1),"gym","wide:crowd"), ("S057",(12,"A",2),"gym","med:bun"),
 ("S058",(13,"Then",1),"gym","close:kai"), ("S059",(13,"didn't",1),"gym","full:kai"), ("S060",(13,"Pebble",1),"gym","bot:kai"),
 ("S061",(14,"Before",1),"gym","low:kai"), ("S062",(14,"said",1),"gym","bot:kai"),
 ("S064",(14,"I",3),"gym","close:kai"), ("S065",(15,"Silence",1),"gym","wide:crowd"), ("S067",(15,"Dex's",1),"gym","bot:dex"), ("S068",(15,"And",1),"gym","wide:crowd"),
 ("S069",(15,"Nia",1),"gym","close:nia"),
 ("S071",(16,"Pebble",1),"gym","bot:kai"), ("S072",(16,"A",1),"gym","obj:spark"), ("S073",(16,"Zap",1),"gym","wide:stage"), ("S075",(17,"hit",1),"gym","bot:dex"), ("S076",(17,"AI",1),"gym","bot:nia"),
 ("S077",(18,"Now",1),"gym","wide:crowd"),
 ("S078",(18,"Every",1),"gym","med:kai"), ("S079",(18,"saying",1),"gym","bot:kid1"),
 ("S081",(19,"The",1),"gym","med:principal"), ("S082",(19,"I",1),"gym","bot:principal"),
 ("S084",(20,"The",1),"gym","med:lunch"), ("S085",(20,"mystery",1),"gym","bot:lunch"), ("S086",(20,"more",1),"gym","wide:crowd"),
 ("S087",(21,"My",1),"gym","med:bun"), ("S088",(21,"ate",1),"gym","bot:bun"),
 ("S089",(22,"And",1),"gym","med:dex"), ("S090",(22,"stood",1),"gym","botlow:dex"),
 ("S092",(22,"said",1),"gym","close:dex"), ("S093",(22,"bear",1),"gym","bot:dex"),
 ("S095",(23,"The",1),"gym","wide:crowd"),
 ("S096",(24,"Then",1),"gym","bot:nia"), ("S097",(24,"Nia",1),"gym","close:nia"), ("S098",(24,"She",1),"gym","bot:nia"),
 ("S099",(24,"I",1),"gym","ots:kai,nia"), ("S100",(24,"busy",2),"gym","bot:nia"),
 ("S101",(25,"Nia",1),"gym","close:nia"), ("S102",(25,"I",1),"gym","ots:nia,kai"),
 ("S103",(26,"Everyone",1),"gym","wide:crowd"), ("S104",(26,"His",1),"gym","close:dex"), ("S105",(26,"Please",1),"gym","bot:dex"),
 ("S106",(26,"He",1),"gym","close:dex"),
 ("S107",(27,"So",1),"gym","full:kai"), ("S108",(27,"yelled",1),"gym","low:kai"), ("S109",(27,"His",1),"gym","close:kai"),
 ("S110",(28,"Nia",1),"gym","med:nia"), ("S111",(29,"The",1),"gym","med:principal"),
 ("S112",(30,"And",1),"gym","wide:crowd"), ("S113",(30,"teddy",1),"gym","wide:stage"), ("S114",(30,"Dex",1),"gym","close:dex"),
 ("S115",(30,"snorted",1),"gym","med:dex"), ("S116",(30,"everyone",1),"gym","wide:crowd"), ("S117",(30,"Including",1),"gym","med:dex"),
 ("S118",(31,"We",1),"gym","wide:stage"), ("S119",(31,"Pebble",1),"gym","bot:kai"), ("S120",(31,"glitched",1),"gym","low:kai"),
 ("S121",(32,"His",1),"gym","bot:kai"), ("S122",(32,"Every",1),"gym","wide:crowd"), ("S123",(32,"Forever",1),"gym","high:kai"),
 ("S124",(33,"Now",1),"gym","wide:stage"), ("S125",(33,"Right",1),"gym","close:kai"), ("S126",(33,"Kai",1),"gym","bot:kai"),
 ("S127",(33,"teeth",1),"gym","close:kai"),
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
