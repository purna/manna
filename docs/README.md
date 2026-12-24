# MANNA — Documentation

Current development source: `v8/`, game version **0.8.0 (in progress)**. Started 23 December 2026; v7 is the retained baseline.

- [Play MANNA](https://purna.github.io/manna/)
- [GitHub repository](https://github.com/purna/manna)
- [Current game status and local build](../README.md)
- [Final roadmap to 1.0 Beta](MANNA_BETA_ROADMAP.md)
- [0.8 milestone acceptance plan](MANNA_0_8_ACCEPTANCE.md)
- [Implementation plan and next priorities](IMPLEMENTATION_PLAN.md) · [Word copy](IMPLEMENTATION_PLAN.docx)
- [Source of Truth](SOURCE_OF_TRUTH.md)
- [Story events implementation plan](MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md) · [Detailed prior implementation and QA record](patches/MANNA_STORY_EVENTS_IMPLEMENTATION_PLAN.md)
- [Terrain viewer and scene import workflow](patches/MANNA_TERRAIN_SCENE_IMPORT.md)
- [Current feature tracker](../v8/FEATURES.md) · [Architecture](../v8/ARCHITECTURE.md) · [Testing](../v8/TESTING.md) · [Improvements](../v8/IMPROVEMENTS.md) · [Changelog](../v8/CHANGELOG.md)

The 40-year campaign has 66 chronological milestones, bilingual decisions, 40 annual Chronicle summaries, story-gated gameplay, daily tribal assignments, judgement, camp construction, tactical raids and recovery, and a 5×5 visible streamed terrain window. The current game uses a compressed calendar of twelve seven-day months per year. The prior four-week-per-month design is historical, not the live calendar.

The active milestone is **0.8.0: journey completion, gameplay balance and biblical/educational accuracy**. The previous initial balance and recovery pass is an inherited baseline; test it again in v8. The Word implementation-plan copy is a retained snapshot; use the current Markdown plan for status.

## Build and verify

From repository root:

```sh
npm install
npm run dev
npm test
npm run test:viewer
npm run test:campaign
npm run test:campaign -- --mixed
npm run build:pages
python3 -m http.server 5500 --directory dist
```

The root build targets v8 and stages the game directly into `dist/`; no version folder is published. The repository owner pushes to GitHub. The latest local tests do not prove the public deployed revision.

## Historical material

- `archive/` and `docs/v4/` retain prior plans and design records. Their version numbers, counts, URLs and architecture describe earlier versions, not current v8.
- `patches/*.patch` are historical v5 implementation inputs. Do not reapply them over v8.
- `MANNA_UNITY_PITCH.md` describes the proposed future Unity redevelopment, not the web build's implementation.

- [Bilingual text QA review](../examples/text-qa.html) — editable review marks, searchable game text, Bible reference links and export.
