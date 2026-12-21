# MANNA V5 bilingual Judgement and camp update

Prepared against GitHub main commit 0e526d97244278615982b0fa651f769f87a6ef94 (21 December 2026).
Contains 31 changed or new V5 files only. The new location and city work is not included or overwritten.
The two old flat citygate.json catalogues move into each language's judgement folder.

## Apply on your Mac
1. Download and extract this archive into its own folder.
2. In Terminal, change into the extracted folder and run:
   bash apply-judgement.sh /Users/nigelmorris/Projects/__Mana
3. The script refuses to overwrite target paths with uncommitted changes or commits newer than the checked baseline.
4. Review git status and run:
   cd /Users/nigelmorris/Projects/__Mana/v5
   npm test
5. From the repository root, review and commit the changes, then push using your normal GitHub workflow.

Alternatively, copy the enclosed v5 directory contents over the matching repository paths (merge folders, never replace the entire v5 directory).
Remove the two superseded files:
- v5/locales/en/citygate.json
- v5/locales/es/citygate.json

## Verification
22 automated tests passed locally, including the nested catalogue manifest, 1,884 practice variants, bilingual text and stable answer order, and three complete 480-month campaign simulations.
The full Vite build and browser deployment were not run in the partial workspace. Headless browser binary was unavailable, so layout rendering was not verified.

## Camp improvements
- Fix the translation helper shadowing that broke individual tribe assignment and stranded the camp in the incorrect mode.
- Direct plus/minus crew assignment in the overview, capped at available crews; Sabbath and Levi watch restrictions retained.
- Camp Needs card groups now occupy the full content width.
- Projected Stores shows current and incoming supplies, totals at dusk, daily shortfalls, individual construction capacities and stored defenses.
- Compact responsive Build and Organise panel keeps costs, selection and material actions visible.
