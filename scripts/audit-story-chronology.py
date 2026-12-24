#!/usr/bin/env python3
"""Check source passage bounds against the KJV chapter JSON corpus used for
the Scripture QA. This checks references, not theological interpretation.
Usage: python3 scripts/audit-story-chronology.py /path/to/Bible-kjv
"""
import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
version = json.loads((root/'scripts/game-version.json').read_text())['version']
text = (root/version/'js/game/00-story-data.js').read_text()
events = json.loads(text[text.index('['):text.rindex(']')+1])
corpus = Path(sys.argv[1])
books = {}
for book in ('Exodus','Leviticus','Numbers','Deuteronomy','Joshua'):
    raw = json.loads((corpus/(book+'.json')).read_text())
    books[book] = {int(c['chapter']):{int(v['verse']) for v in c['verses']} for c in raw['chapters']}
count = 0
for event in events:
    assert event['passages'] and event['biblicalTiming'], event['id']
    for ref in event['passages']:
        book, span = ref.split(' ',1)
        assert re.fullmatch(r'\d+(?::\d+)?(?:-\d+(?::\d+)?)?',span), ref
        chapters = books[book]
        a,*rest = span.split('-')
        begin = list(map(int,a.split(':')))
        assert begin[0] in chapters,ref
        if len(begin)==2:
            assert begin[1] in chapters[begin[0]],ref
        if rest:
            end=list(map(int,rest[0].split(':')))
            if len(end)==1 and len(begin)==2:
                assert end[0] in chapters[begin[0]] and end[0]>=begin[1],ref
            elif len(end)==1:
                assert end[0] in chapters and end[0]>=begin[0],ref
            else:
                assert end[0] in chapters and end[0]>=begin[0] and end[1] in chapters[end[0]],ref
        count+=1
print(f'{version}: {len(events)} narrative events, {count} valid passage spans. Editorial interpretation remains a separate review.')
