#!/usr/bin/env python3
"""Apply only the MANNA reading changes to the existing v10 checkout.
Use --check first. No commit, push or deployment is performed."""
import argparse,subprocess
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('project',type=Path)
parser.add_argument('--check',action='store_true')
args=parser.parse_args()
root=args.project.resolve()
patch=Path(__file__).with_name('MANNA-reading.patch')
changelog=root/'v10/CHANGELOG.md'
entry='- Improved mobile and desktop reading sizes, clearer decision guidance and teaching feedback, and expandable game-effect/score details without removing original narrative, legal reasoning or data.'
assert (root/'v10/js/game/31-journey-review.js').is_file(), 'Expected the existing Joshua epilogue update; do not replace an older checkout.'
text=changelog.read_text()
assert text.count('## Unreleased\n')==1, 'Changelog heading changed; merge manually.'
assert entry not in text, 'Reading update is already recorded; inspect current files rather than reapplying.'
subprocess.run(['git','apply','--check',str(patch)],cwd=root,check=True)
print('Preflight passed: existing checkout accepts the reading-only patch.')
if not args.check:
    subprocess.run(['git','apply',str(patch)],cwd=root,check=True)
    changelog.write_text(text.replace('## Unreleased\n','## Unreleased\n\n'+entry+'\n',1))
    print('Reading update applied. Existing game and tutorial changes preserved.')
