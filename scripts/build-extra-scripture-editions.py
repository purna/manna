"""Build MANNA's additional offline English Scripture editions.
Pass the directory containing manna-eng_webpb.json and manna-eng_asv.json
from https://bible.helloao.org/api/<id>/complete.simple.json.
Both editions are public domain; preserve text and validate every verse address.
"""
from pathlib import Path
import json, sys
root = Path(__file__).resolve().parents[1]
out = root / 'v10/assets/scripture'
canonical = json.loads((out / 'en.json').read_text())['books']
source = Path(sys.argv[1])
for key, edition in {'web':'eng_webpb', 'asv':'eng_asv'}.items():
    data = json.loads((source / ('manna-' + edition + '.json')).read_text())
    meta = data['translation']
    assert meta['id'] == edition
    result = {'edition': edition, 'title': meta['englishName'],
              'source': f'https://bible.helloao.org/api/{edition}/complete.simple.json',
              'license': meta['licenseUrl'], 'books': {}}
    for book in data['books']:
        book_id = book['id']
        if book_id not in canonical:
            continue
        chapters = {}
        for item in book['chapters']:
            ch = item['chapter']
            number = str(ch['number'])
            verses = [[v['number'], [[f"{number}:{v['number']}", v['text']]]]
                      for v in ch['content'] if v['type'] == 'verse']
            assert [v[0] for v in verses] == [v[0] for v in canonical[book_id][number]], (edition, book_id, number)
            assert all(v[1][0][1].strip() for v in verses)
            chapters[number] = verses
        assert chapters.keys() == canonical[book_id].keys()
        result['books'][book_id] = chapters
    assert result['books'].keys() == canonical.keys()
    (out / (key + '.json')).write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(key, edition, sum(len(ch) for book in result['books'].values() for ch in book.values()), 'verses')
