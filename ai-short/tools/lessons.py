"""After every Short: write what we learned into the skill's references/pitfalls.md (blocky-shorts-plus rule).

    python tools/lessons.py "Short name" "defect -> the rule that prevents it" ["..." ...]
    python tools/lessons.py "Short name" --from out/critics/round_3.md     # every [FAIL]/[NOTE] still open

Appends a dated section "## Learned: <Short name>" with one bullet per lesson. The pitfalls file is found at
$BLOCKY_SKILL/references/pitfalls.md, ../references/pitfalls.md, or ~/.claude/skills/blocky-shorts-plus/references/.
Write each lesson as: what went wrong -> the rule (numbers where possible), not a diary.
"""
import datetime, os, re, sys
from pathlib import Path


def pitfalls():
    c = []
    if os.environ.get("BLOCKY_SKILL"):
        c.append(Path(os.environ["BLOCKY_SKILL"]) / "references" / "pitfalls.md")
    here = Path(__file__).resolve().parent.parent
    c += [here.parent / "references" / "pitfalls.md", Path.home() / ".claude" / "skills" / "blocky-shorts-plus" / "references" / "pitfalls.md"]
    for p in c:
        if p.exists():
            return p
    sys.exit("references/pitfalls.md not found: set BLOCKY_SKILL to the skill folder")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    name, rest = sys.argv[1], sys.argv[2:]
    if rest[0] == "--from":
        txt = Path(rest[1]).read_text(encoding="utf8")
        items = [re.sub(r"^\d+\.\s*", "", l).strip() for l in txt.splitlines() if re.match(r"^\d+\.\s*\[(FAIL|NOTE)\]", l)]
    else:
        items = rest
    if not items:
        sys.exit("nothing to add")
    p = pitfalls()
    block = f"\n## Learned: {name} ({datetime.date.today().isoformat()})\n" + "".join(f"- {i}\n" for i in items)
    with open(p, "a", encoding="utf8", newline="\n") as f:
        f.write(block)
    print(f"added {len(items)} lesson(s) to {p}")


if __name__ == "__main__":
    main()
