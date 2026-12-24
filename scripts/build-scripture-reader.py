"""Build the offline passage API mirror from the Free Use Bible API simple editions.
Pass a directory containing the four complete.simple.json responses (named by ID).
Source editions: https://bible.helloao.org/api/available_translations.json.
Canonical references use the KJV address; Hebrew display preserves WLC numbering.
"""
import json,sys,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
source=pathlib.Path(sys.argv[1])
out=root/'v9/assets/scripture';out.mkdir(parents=True,exist_ok=True)
ids={'en':'eng_kjv','es':'spa_r09','he':'hbo_wlc','ar':'arb_vdv'}
books=('GEN','EXO','LEV','NUM','DEU','JOS')
def extract(edition):
 data=json.loads((source/(edition+'.json')).read_text())
 assert data['translation']['id']==edition
 return data['translation'],{b['id']:[(ch['chapter']['number'],v['number'],v['text']) for ch in b['chapters'] for v in ch['chapter']['content'] if v['type']=='verse'] for b in data['books'] if b['id'] in books}
_,canonical=extract(ids['en'])
for lang,edition in ids.items():
 meta,local=extract(edition)
 result={'edition':edition,'title':meta['englishName'],'source':'https://bible.helloao.org/api/'+edition+'/complete.simple.json','license':meta['licenseUrl'],'books':{}}
 for b in books:
  a,z=canonical[b],local[b];offset=0
  assert len(z)==len(a)+(1 if lang=='he' and b=='NUM' else 0)
  chapters={}
  for i,(ch,v,_) in enumerate(a):
   vv=z[i+offset:i+offset+1]
   if lang=='he' and b=='NUM' and (ch,v)==(26,1):
    vv=z[i:i+2];assert [(c,n) for c,n,_ in vv]==[(25,19),(26,1)];offset=1
   if lang=='es' and b=='NUM':
    # RVA 1909 numbering moves these two boundary verses to the next
    # chapter, and joins the final two English verses under one number.
    special=None
    if (ch,v)==(12,16):special=(13,1)
    elif ch==13:special=(13,min(v+1,33))
    elif (ch,v)==(29,40):special=(30,1)
    elif ch==30:special=(30,min(v+1,16))
    if special:vv=[row for row in z if row[:2]==special]
   assert vv and all(text.strip() for _,_,text in vv),(lang,b,ch,v)
   if lang not in ('he','es'):assert [(c,n) for c,n,_ in vv]==[(ch,v)],(lang,b,ch,v)
   chapters.setdefault(str(ch),[]).append([v,[[f'{c}:{n}',text] for c,n,text in vv]])
  result['books'][b]=chapters
 (out/(lang+'.json')).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
 print(lang,edition,sum(len(x) for b in result['books'].values() for x in b.values()),(out/(lang+'.json')).stat().st_size)
