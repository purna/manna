#!/usr/bin/env python3
"""Attach conservative passage-context pointers, not enforcement rules.
Only match explicitly reviewed source-note passage ranges that contain the
register's verified reading verse. Never infer individual legal applicability
from a chapter, index order, unreviewed note or keyword.
"""
import json,re,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
source=root/'examples/judgements/mosaic-law'
records=json.loads((source/'timeline.json').read_text())['records']
def span(s):
    m=re.fullmatch(r'(Genesis|Exodus|Leviticus|Numbers|Deuteronomy) (\d+):(\d+)(?:[–-](?:(\d+):)?(\d+))?',s)
    if not m:return None
    book,c,v,ec,ev=m.groups()
    return book,(int(c),int(v)),(int(ec or c),int(ev or v))
notes=[]
for key,r in records.items():
    if r.get('applicabilityStatus')!='draft-source-note':continue
    # These existing group notes are a reading aid; commandment-specific notes
    # use a different enumeration and must not be matched by numeric ID.
    if not re.match(r'^(GEN|EXO|LEV|NUM|DEU)-',key):continue
    for entry in r.get('references',[]):
        if ref:=span(entry['reference']):
            notes.append((key,entry['reference'],ref,r['applicability']))
covered=0;total=0
for p in sorted((root/'v8/city-gate/data/laws').glob('*.json')):
    doc=json.loads(p.read_text())
    if 'laws' not in doc:continue
    for law in doc['laws']:
        total+=1
        ref=span(law.get('reading') or law['reference'])
        assert ref,law['id']
        matches=[]
        for key,reference,(book,start,end),scopes in notes:
            if book==ref[0] and start<=ref[1] and ref[2]<=end:
                matches.append({'sourceId':key,'reference':reference,'scope':scopes})
        law['readingContext']={'type':'procedural-study','relatedPassages':matches}
        covered+=bool(matches)
    p.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
assert total==613
print(f'{covered}/{total} register entries have existing draft source-context pointers; all remain procedural study, not rulings.')
