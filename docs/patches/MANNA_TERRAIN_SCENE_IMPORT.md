# Manna v6 terrain scene import workflow

The locations viewer v3 exports a **manna-terrain-scene/1** JSON scene with an
absolute coordinate frame. The import tool registers it as an explicit terrain
override for Manna v6; it never rewrites the existing geographical source map.
The initial registry is empty.

## Import on the Mac

From the Manna repository root (for example
`/Users/nigelmorris/Projects/__Mana`), export a generated scene from
`examples/location/` (its `index.html`) and then run:

```sh
npm run terrain:import -- "/Users/nigelmorris/Downloads/my-terrain.json" --dry-run
npm run terrain:import -- "/Users/nigelmorris/Downloads/my-terrain.json"
npm run terrain:list
npm run build
```

Replace an already imported scene deliberately:

```sh
npm run terrain:import -- "/path/to/updated-terrain.json" --replace --dry-run
npm run terrain:import -- "/path/to/updated-terrain.json" --replace
```

Remove a scene and restore the underlying authored terrain:

```sh
npm run terrain:remove -- sinai --dry-run
npm run terrain:remove -- sinai
npm run build
```

Use the scene ID shown by `terrain:list` rather than the display title.
The tool only changes the tracked `v6/js/location-terrain-scenes.js` registry;
a dry run does not write it. Import does not push or publish anything.

## Regional navigation and batch download

The authoring viewer's **Game regions** selector matches the game overview:

- Egypt: Rameses, Succoth and Etham (the Nile Delta).
- Red Sea Crossing: Pi-hahirot (the existing Red Sea Shore station alias),
  Yam Suf (the sea-crossing scene, covering dry crossing and far shore),
  and the two shore practice outposts.
- Wilderness: the remaining historical and practice locations.

These are views of the same shared absolute geography, not separate
duplicated canonical locations. Open the regional chooser or link directly
using `examples/location/index.html?region=crossing` or
`examples/location/index.html?site=shore` (the latter opens Pi-hahirot).
The viewer includes all 42 Numbers 33 encampments plus Arnon and Paran
(44 camping scenes total), seven battle scenes and 16 practice scenes:
67 exportable terrain scenes. The nine added camps (By the Red Sea, Rissah,
Kehelathah, Mount Shapher, Haradah, Hor-Haggidgad, Jotbathah, Abronah and
Ezion-Geber) are editor-only terrain authoring locations. Their illustrative
game-map coordinates use the existing 108 × 108 biome geography; neither
their proposed atlas candidate locations nor their terrain statistics claim
historical certainty. They are not automatic campaign halts or events.
All previous 57 scene IDs, game halt indexes, and saved viewer edits are
preserved.

Select **Export** next to a thumbnail's zoom/reset controls for that scene's
JSON, or **Export all locations (ZIP)** for one archive containing every
scene's current authored/edited data, even when the list is filtered. The
archive includes a manifest and a README. Extract it before calling the
individual-scene importer; the ZIP and manifest are not directly importable.
Dry-run each selected scene, since independently regenerated overlapping
terrain regions can conflict. Importing is an explicit authoring step, not
an automatic publish.

## Coordinate and safety rules

- The exported square is 28 × 28 biome cells, north to south by west to east.
  Each cell maps to 4 × 4 game tiles (100 m × 100 m; 25 m per tile), so the
  footprint represents a 2.8 km × 2.8 km square. The absolute origin must be
  the authored viewer site's snapped center minus 14 cells on both axes.
- The CLI cross-checks the known site ID, kind, snapped center, scale, seed,
  biome characters and cover/decoration arrays against the source map and
  location dossier. Off-map cells are clipped to world bounds 0–107.
- A sea-locked scene cannot change the authored wet/dry classification of
  any in-bounds cell. Sea can become shallows and nearby land can become
  shore sand, but an existing wet cell stays wet and dry land stays dry.
- The entire square is an authoring override, including cells that leave
  the base biome unchanged. Different scenes may overlap **only when their
  overlapping cells specify identical biome codes**. Different explicit elevation
  levels also conflict; matching explicit levels can overlap, and an unedited
  (null) cell adds no height constraint. Conflicting overlaps
  are rejected instead of silently overwriting another location. Inspect the
  reported cell and site IDs, then remove a conflicting scene or make the
  shared area identical and re-export. Scene order never changes the result.
- Optional `heightLevels` contains 784 row-major values, either `null` (no
  elevation edit) or an integer from 0 (level ground) to 4 (high mountain).
  Wet cells (`S`/`s`) must remain null. Older exports without this field work
  unchanged. The CLI reports both effective changed map cells and the subset
  changed by elevation edits; listed elevations exclude clipped cells.
- A patch cannot flood an originally dry fixed camp or station anchor cell.
  A large legitimate change can still affect routes and existing structures;
  start a fresh test journey and export a backup of any active saved game
  before adopting a terrain patch for ongoing gameplay.
- A malformed registry causes the game to use the authored base map rather
  than applying a partial change. The source map files
  `v6/js/location-map.json` and `v6/js/location-map.js` stay untouched.

## What is integrated

Both the game geography lookup and the local locations map use the merged
absolute biome grid before generating terrain. Explicit edited heights become
absolute game terrain levels on the sixteen 25 m terrain tiles in each dry
100 m cell, including when the active 3×3 terrain window is re-materialised.
The game renders a **5×5 visible region window**: the 3×3 playable area streams
with the player, and the additional 16 outer regions use lower-detail terrain
(with fewer samples in performance/mobile mode). World boundaries and camp
travel limits remain unchanged. The outer terrain uses the same merged
absolute geography and approaches become playable as the active window moves.
The 28×28 export footprint is unchanged; explicit height levels can be 0–8,
and level zero is not the same as an unedited cell. Valid dry biome paint
metadata is retained alongside the resulting grid. Camp and station
approaches, the Tabernacle courtyard, Sinai and its ramp, and freshwater
springs retain their gameplay protections (an explicit edit inside a protected
area may not appear in play). The existing renderer still smooths tile
elevations and adds its natural cliff relief, water, dunes, vegetation and
local decoration; unedited cells use their normal procedural height.
The exported seed, weights, coast-lock state, vertex cover (841 values) and
decoration (784 values) are preserved in the registry for authoring provenance,
but the viewer's exact layered mesh/individual props are **not** transplanted.
Station positions, camp layout rules, story timing and saves are not edited
by the importer. Battle and practice scene imports contribute regional
biomes; they do not replace the tactical battle renderer's terrain mesh or
spawn an encounter.

The build includes the shared validator and registry as revisioned classic
scripts and refreshes the service-worker cache. A valid imported registry
therefore survives refreshes and is included in the rebuilt game.
