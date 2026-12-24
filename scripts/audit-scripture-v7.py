#!/usr/bin/env python3
"""Validate active Manna v7 quotations and citation bounds against downloaded text.

Usage: python3 scripts/audit-scripture-v7.py <source-dir>
Input books in Bible-kjv/ and Reina-Valera/ named by their English book name:
Genesis, Exodus, Leviticus, Numbers, Deuteronomy, Joshua (.json).
Optional original-kjv.json preserves the documented KJV orthographic variants.
No network activity or writes. See v7/SCRIPTURE_QA.md for source links.
"""
import argparse
import json
from pathlib import Path
import re
import unicodedata
from collections import Counter

ROOT = Path(__file__).resolve().parents[1] / "v7"
BOOKS = ("Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua")
ALIASES = dict.fromkeys(("Genesis", "Gen", "Génesis", "Gén"), "Genesis")
for names, book in [
    (("Exodus", "Exod", "Ex", "Éx", "Éxodo"), "Exodus"),
    (("Leviticus", "Lev", "Levítico"), "Leviticus"),
    (("Numbers", "Num", "Núm", "Números"), "Numbers"),
    (("Deuteronomy", "Deut", "Deuteronomio"), "Deuteronomy"),
    (("Joshua", "Josh", "Jos", "Josué"), "Joshua"),
]:
    ALIASES.update(dict.fromkeys(names, book))


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def words(value):
    # Ignore punctuation and whitespace (different KJV typographic editions).
    return re.sub(r"[^\w]+", " ", unicodedata.normalize("NFC", value).lower()).strip()


def tidy(value):
    return " ".join(value.strip().removeprefix("¶").split())


def corpus(path):
    return {
        (book, int(ch["chapter"]), int(v["verse"])): v["text"]
        for book in BOOKS
        for ch in read(path / (book + ".json"))["chapters"]
        for v in ch["verses"]
    }


def passage(reference, data):
    # Full reading field uses one book/chapter with a verse or contiguous range.
    match = re.fullmatch(r"(\w+) (\d+):(\d+)(?:[-–](\d+))?", reference)
    if not match:
        raise ValueError("Unexpected reading format: " + reference)
    book, chapter, start, end = match.groups()
    return " ".join(data[book, int(chapter), i] for i in range(int(start), int(end or start)+1))


def validate_reference(reference, data):
    """Bounds check whole chapters, chapter ranges, verses and semicolon continuations."""
    reference = re.sub(r"\([^)]*\)", "", reference).strip().replace("–", "-")
    book = None
    chapter = None
    def endpoint(ch, vs=None):
        if vs is None:
            return (book, ch, 1) in data
        return (book, ch, vs) in data
    for section in reference.split(";"):
        part = section.strip()
        match = re.match(r"^([^\d]+?)\s+(?=\d)", part)
        if match:
            book = ALIASES[match.group(1).strip()]
            part = part[match.end():]
            chapter = None
        if book is None:
            raise ValueError(reference)
        atoms = part.split(",")
        for j, atom in enumerate(atoms):
            atom = atom.strip()
            if ":" not in atom:
                lo, *rest = atom.split("-")
                lo = int(lo)
                hi = int(rest[0]) if rest else lo
                if j and chapter is not None: # "Exod 21:32, 35-36"
                    assert endpoint(chapter, lo) and endpoint(chapter, hi) and lo <= hi, reference
                else: # standalone whole chapter/range after semicolon
                    assert endpoint(lo) and endpoint(hi) and lo <= hi, reference
            elif atom.index(":") > atom.find("-") >= 0: # "Ex 14-15:21"
                c0, tail = atom.split("-", 1)
                c1, v1 = map(int, tail.split(":"))
                assert endpoint(int(c0)) and endpoint(c1, v1) and int(c0) <= c1, reference
                chapter = c1
            else:
                left, *right = atom.split("-")
                chapter, v0 = map(int,left.split(":"))
                assert endpoint(chapter,v0),reference
                if right:
                    if ":" in right[0]:
                        c1,v1=map(int,right[0].split(":"))
                    else:
                        c1,v1=chapter,int(right[0])
                    assert endpoint(c1,v1) and (chapter,v0)<=(c1,v1),reference


def iter_citations(obj):
    if isinstance(obj, dict):
        for key, value in obj.items():
            if key == "citations" and isinstance(value, list):
                yield from value
            else:
                yield from iter_citations(value)
    elif isinstance(obj, list):
        for value in obj:
            yield from iter_citations(value)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_dir", type=Path)
    parser.add_argument("--version", choices=("v7","v8"), default="v7")
    args = parser.parse_args()
    global ROOT
    ROOT = Path(__file__).resolve().parents[1] / args.version
    en = corpus(args.source_dir / "Bible-kjv")
    es = corpus(args.source_dir / "Reina-Valera")
    original_path=args.source_dir/"original-kjv.json"
    original={}
    if original_path.exists():
        original={(book["name"],c+1,v+1):verse
                  for book in read(original_path) if book["name"] in BOOKS
                  for c,chapter in enumerate(book["chapters"]) for v,verse in enumerate(chapter)}
    stats=Counter()
    failures=[]
    laws=[]
    for f in (ROOT/"city-gate/data/laws").glob("*.json"):
        x=read(f)
        if isinstance(x,dict):
            laws.extend(x.get("laws",[]))
    spanish=read(ROOT/"locales/es/judgement/scripture.json")
    for law in laws:
        id_=law["id"]
        ref=law.get("reading",law["reference"])
        current=words(law.get("excerpt",""))
        if current==words(passage(ref,en)):
            stats["law EN matched current KJV"]+=1
        elif original and current==words(passage(ref,original)):
            stats["law EN matched original KJV"]+=1
        else:
            failures.append(("law EN excerpt",id_,ref))
        if words(spanish.get(id_,""))==words(passage(ref,es)):
            stats["law ES matched Reina-Valera"]+=1
        else:
            failures.append(("law ES excerpt",id_,ref))
    boot_text=(ROOT/"js/game/01-boot-core.js").read_text()
    boot_es=read(ROOT/"locales/es/boot.json")
    boot_en=read(ROOT/"locales/en/boot.json")
    for q,b,c,v in re.findall(r"verse:'([^']+)', verseRef:'(\w+) (\d+):(\d+)'",boot_text):
        ref=f"{b} {c}:{v}"
        if tidy(q)==tidy(passage(ref,en)) and boot_en.get(q)==q:
            stats["tribe EN complete verse"]+=1
        else:
            failures.append(("tribe EN",ref))
        if tidy(boot_es.get(q,""))==tidy(passage(ref,es)):
            stats["tribe ES complete verse"]+=1
        else:
            failures.append(("tribe ES",ref))
    html=(ROOT/"index.html").read_text()
    q="“"+tidy(en["Exodus",13,21])+"” — Exodus 13:21 (KJV)"
    locale_es="«"+tidy(es["Exodus",13,21])+"» — Éxodo 13:21 (Reina-Valera)"
    if html.count(q)==4 and read(ROOT/"locales/en/ui.json").get(q)==q:
        stats["launch/settings EN complete verse"]+=1
    else: failures.append(("launch/settings EN","Ex 13:21"))
    if read(ROOT/"locales/es/ui.json").get(q)==locale_es:
        stats["launch/settings ES complete verse"]+=1
    else: failures.append(("launch/settings ES","Ex 13:21"))
    for locale,data in (("en",en),("es",es)):
        events=read(ROOT/f"locales/events/{locale}.json")
        for key,ref in events.items():
            if key.endswith(".reference"):
                try:
                    validate_reference(ref,data)
                    stats["event "+locale.upper()+" refs within verse bounds"]+=1
                except (ValueError,KeyError,AssertionError):
                    failures.append(("event reference",key,ref))
    legacy=(ROOT/"city-gate/data/bundle.js").read_text()
    cites=set(iter_citations(json.loads(legacy[legacy.index("{"):legacy.rindex("}")+1])))
    authored=[x["reference"] for x in read(ROOT/"city-gate/data/laws/petitions.json")]
    for source,refs in (("legacy court unique",sorted(cites)),("authored petition",authored)):
        for ref in refs:
            try:
                validate_reference(ref,en)
                validate_reference(ref,es)
                stats[source+" refs within both edition bounds"]+=1
            except (ValueError,KeyError,AssertionError):
                failures.append((source,ref))
    lore_es=read(ROOT/"locales/es/lore.json")
    for kind in ("locations","foes"):
        for article in read(ROOT/f"js/lore/{kind}.json")[kind]:
            ref=article["scripture"]
            try:
                translated=lore_es[ref]
                if article["id"]=="ezion-geber" and ref.endswith("; 1 Kings 9:26") and translated.endswith("; 1 Reyes 9:26"):
                    # Outside the six-book excerpt corpus. Preserve and report it
                    # separately rather than claim an automatic bounds check.
                    validate_reference(ref.rsplit("; ",1)[0],en)
                    validate_reference(translated.rsplit("; ",1)[0],es)
                    stats["map lore later historical cross-reference (external check)"]+=1
                else:
                    validate_reference(ref,en)
                    validate_reference(translated,es)
                stats["map lore refs within supplied edition bounds"]+=1
            except (ValueError,KeyError,AssertionError):
                failures.append(("map lore reference",article["id"],ref))
    print(json.dumps({"counts":stats,"failures":failures},ensure_ascii=False,indent=2))
    if failures or stats["law ES matched Reina-Valera"]!=613 or stats["tribe EN complete verse"]!=12:
        raise SystemExit(1)


if __name__=="__main__":
    main()
