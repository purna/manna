# Desert Outpost: Migration Guide

How to move the Desert Outpost builder into another game. The source is one HTML file (desert-outpost.html) using three.js r128 with no other dependencies. It also contains a rule book as a comment at the top of the script.

## 1. What you are migrating

- A 32x32 tile desert map with an oasis, small grass patches, palms, rocks and dunes.
- Builder tools: tent, sentry wall, watch tower, erase, fell tree, collect rocks, pan.
- Resources: wood and stone, with build costs and refunds.
- Procedural looks from a wave-function-collapse style solver (tents and tower faces) plus a graph grammar that adds fires, sheep folds, gates, beacons and chief tents.
- A fixed Tabernacle at the centre, four flock pens, four roaming flocks with a daily routine.
- A 100 second day with a sky, sun and moon cycle.
- A JSON export of every piece.

## 2. Architecture in one page

Everything is data in tile grids. After each edit the whole scene of pieces is rebuilt from the data (the ground and flocks are not). Nothing is stored in the meshes.

| Layer | Contents |
| --- | --- |
| Data | kind\[x\]\[z\], lvl\[x\]\[z\], gtype\[x\]\[z\], palm\[x\]\[z\], felled, mined, inv, pens, shore, tcache, scache |
| Generation (once per new map) | ground colours and heights, oasis, grass, pens, starter camp, flocks |
| build() (every edit) | solvers, merge, graph, grammar, then draw all pieces, Tabernacle, pens, dressing, HUD, export list |
| Per frame | camera, flocks, smoke, day clock, sky, label |

### Constants

| Name | Value | Meaning |
| --- | --- | --- |
| N | 32 | grid size |
| G | 0.3 | ground top height; everything stands on this |
| TL | 0.7 | tower storey height |
| MAXL | 4 | tower storeys |
| tent and wall levels | 1 to 3 | size and strength |
| DAY | 100 s | one day |
| tile size | 1 unit | W(i) = i - N/2 + 0.5 gives a tile centre |

### Deterministic helpers

- rng(seed): mulberry32 style generator, used only for fresh solver choices and flock spawning.
- hash(x,z): ((x*73856093) xor (z*19349663) xor (seed\*83492791)) as unsigned, mod 1000, divided by 1000. Every variant (tent style, tower material, wall style, palms, rocks, dunes, props) comes from this, so looks are stable between rebuilds. Keep this function exactly, or your variants will move.

## 3. Data model

- kind\[x\]\[z\]: 0 empty, t tent, s sentry wall, w watch tower, T Tabernacle tile, W pond tile, P pen tile. Any non-zero value blocks building, tent doors and flock walking.
- lvl\[x\]\[z\]: tent 1-3, wall 1-3, tower 1-4. Starter pieces may be 0, treat 0 as 1.
- gtype\[x\]\[z\]: 0 sand, 1 grass, 2 pond.
- palm\[x\]\[z\]: a palm stands (or a stump if the cell key is in felled).
- felled and mined: sets of x,z keys for cut palms and collected rocks.
- inv: wood and stone. Start 8 wood and 10 stone.
- pens: list of x0, z0, cx, cz, sgn (gate side). shore: pond-edge land tiles.
- tcache: per tent, last door, colour and a signature of the 3x3 kinds around it. scache: per tower face, last value. These stop the look changing when you edit elsewhere.

## 4. build() order

1. Tent WFC (reuse cached tents whose 3x3 signature is unchanged).
2. Merge touching tents into rectangles up to 2x3.
3. Make graph nodes: tent cells, wall, tower, fire (from facing doors).
4. Run the graph grammar until nothing matches (max 8 passes).
5. Draw tents, fires, sheep folds.
6. Draw sentry walls.
7. Tower WFC (cached), draw towers and rope bridges.
8. Draw the Tabernacle and the pens.
9. Draw dressing on free tiles.
10. Produce the export list and HUD text.

## 5. Systems

### 5.1 Input, camera, pan

- Isometric orthographic camera, elevation 0.6155 rad, yaw steps of 90 degrees with smoothing. A camera target (tgt) is clamped to the map. Zoom 0.35 to 2.2.
- Drag with any tool pans (ground moves with the pointer: tgt += -right*dx + forward*dy/0.577, scaled by world units per pixel). A drag of more than 6 px suppresses the click. W A S D also pan. The Pan tool just makes a click do nothing.
- Click = raycast to the plane y = G, floor to a tile.

### 5.2 Resources and costs

- Costs per level: tent 1 wood, sentry wall 2 stone, tower 1 wood and 2 stone. Raising a level costs the same again.
- Fell tree: +3 wood, leaves a stump. Collect rock: +3 stone, leaves pebbles. Neither regrows.
- Erase lowers one level or removes the piece and refunds half of one level (rounded down).
- Not enough materials: refuse with a message.
- Rocks are tiles where hash is 0.12 to 0.2 on sand. Palms are hash under 0.04 on sand, plus 40 percent of oasis ring tiles.

### 5.3 Tent solver (WFC style)

Each tent cell has a domain of door direction (4) and shade (4: black, dark brown, mid brown, undyed wool).

- Remove any door direction that faces an occupied cell (relax if all are blocked).
- Pick the lowest entropy cell (domain sizes multiplied, plus small noise), collapse randomly, propagate:
  - same shade removed from touching tents (including diagonals) while they keep one shade;
  - a tent two cells ahead is forced to face back (courtyard);
  - a tent beside it is forced to the same door direction (so they can join).
- Cache the result with a signature of the 3x3 kinds. Reuse it while the signature is unchanged. Pinned tents also remove their shade from unsettled neighbours.
- No backtracking, no tile sockets. It is WFC style propagation only.

### 5.4 Large tents

- Scan tents in x then z order. For each unused tent try rectangles in this order: 2x3, 3x2, 2x2, 1x3, 3x1, 2x1, 1x2, 1x1 (width along x, length along z). First fit wins. Maximum is 2x3 tiles.
- The group uses the anchor tent shade. Its door is the anchor door if every outer tile on that side is free, else the first free of 0,1,2,3.
- Height scale = 1 + 0.2 per extra size level + 0.08 per extra tile (+0.1 chief), capped 1.7. Depth = tiles deep - 0.2 + 0.07 per extra level. Footprint scale 0.7 to 1.0 (large tents nearer 1) with a small offset inside the tile.
- Variants from hash of the anchor: 0 flat striped roof, 1 fringed valance, 2 peaked two-slope roof, 3 awning, 4 round yurt, 5 beehive dome, 6 closed pitched A-frame. Door-side prop from another hash: jar, sacks, hide, or none. Size 3 or chief gets a banner pole.

### 5.5 Graph grammar

Nodes: tent (one per cell), wall, tower, fire, fold. Distance is Chebyshev. Rules, in order, repeated until none fire:

| Rule | Match | Effect |
| --- | --- | --- |
| clan-chief | 3 or more touching tent cells, none a chief | most connected becomes chief (larger, banner) |
| hearth | tent with another tent within 2, no fire within 2 | add fire on the free cell nearest the centroid |
| council-ring | fire with 3 or more tents within 2 | ring of stones |
| sheepfold | tent touching a wall, once per tent | add a fold (fence and sheep) on a free cell next to both |
| gatehouse | tower touching 2 or more wall cells | role gate: arched door and pennant |
| signal-beacon | tower of 2+ storeys, no wall or tower within 2 | fire basket instead of canopy |

Also, a fire is added when 2 or more tent doors face the same empty cell. Log how often each rule fired (shown in the HUD).

### 5.6 Sentry walls

- Each wall cell draws its own pillar (width 0.38 to 0.5), constant whatever its neighbours, plus a half segment (thickness 0.3, from pillar to tile edge) toward every neighbouring wall or tower. Joining never resizes a pillar.
- Style by hash of the cell: 0 square stone pillar, 1 round cairn tower, 2 timber lookout posts with a pitched roof and palisade segments.
- Strength 1 / 2 / 3: courses with tops at 0.29 / 0.54 / 0.76. Level 1 has thorn brush on top; level 2 has stakes; level 3 has merlons. Thin dimensions grow 10 percent per extra level.
- Outward = away from the camp centre (average of all non-wall pieces). If there is no link on the outward side, add a thin shield slab there. Thorn brush sits on the outer side of segments and a low step on the inner side.
- Pennant on a pillar with 0 or 1 links, lamp (emissive) with 3 or more.

### 5.7 Watch towers

- Per storey and face, a WFC value: slit (weight 2), beam ends (1), plain (1). Placing a value removes it from the face directly above and below, so patterns alternate. Cache per face so adding a storey only collapses the new faces.
- Hash variants: material (mudbrick, pale limestone, whitewashed with timber bands and buttresses), 40 percent round (cylinder, ring of 8 merlons, cone roof), footprint 0.8 to 1.0, crown (flat reed canopy, pyramid thatch with tall turrets, timber hoarding, pitched ridge roof).
- Ladder on the first free side. Gate role: arched door on the wall side. Beacon role: fire basket. Two towers of equal height in line with exactly one empty tile between get a rope bridge.

### 5.8 Tabernacle

Reserved 8x3 tiles at x 12 to 19, z 15 to 17 (centred on the map). Layout from the design sketch:

```
@@@@@@
@+++-%-@
@@@@@@
```

@ fence, + tent (3 tiles), - court, % fire. A linen fence on posts runs round a 7 by 2 unit loop, with one tile gate in the east fence opposite the tent (gold pillars, blue, purple and scarlet valances). The tent fills three interior tiles at the west end (red walls, dark roof ridge along x, gold pillars and coloured hangings at its east face). Then one court tile, a bronze altar fire with five rising smoke spheres, one more court tile. A text label floats above it (project the world position to screen each frame).

### 5.9 World generation and ground

- Oasis: pond centre 11 to 13 tiles from the middle, radius 1.7 to 2.3, ringed by grass 1.8 tiles wide. Up to three small grass patches (radius 1.1 to 2.0) away from the centre and pond.
- Ground is one mesh, not tiles. Each tile has its own colour at its centre; the four corner colours and heights are the average of the up to four tiles sharing that corner. Build each tile as four triangles fanned from the centre. Pond top is 0.06 lower. Add a sand skirt round the edge. Tile centres on land stay at G so buildings sit flush.
- Tile colours: sand (three tones), grass (two), pond (two blues), Tabernacle court pale sand, pen straw.

### 5.10 Pens and flocks

- Four pens, 3x2 reserved tiles, placed away from the centre and starter camp. Gate in the middle of the long side facing the map centre. Low rail fence, trough with water, hay.
- Four flocks of 5 to 8 sheep and goats (a flock is mostly one kind). Flock n lives at pen n. The flock centre moves; each animal drifts to a slot around it. Animals never enter built, pond, Tabernacle or pen tiles (pens only at night).

Flock state machine:

| State | Behaviour |
| --- | --- |
| rest | wait 2 to 6 s, then pick a grazing spot 2 to 5 tiles away |
| move | walk at 0.3 tiles per second; every 8 to 18 s go to stop |
| stop | 3 to 7 s, most animals graze (head down), some gaze (head up, turning) |
| water | once per day, after a random point between 0.25 and 0.75 of the day: walk to the nearest free pond shore tile |
| drink | 6 to 9 s head down, then rest |
| tohome, enter, sleep, leave | from dusk (day fraction 0.8) to dawn (0.06): go to the gate, enter, settle into slots (body scaled to 0.6 height, head low, slow breathing), leave at dawn |

If a route is blocked, snap the flock into the pen (night) or cancel the trip (day).

### 5.11 Day, sky, light

- Day fraction fr = (dayT mod 100) / 100. Phases: dawn under 0.08, morning 0.3, midday 0.55, afternoon 0.75, dusk 0.88, night after. dayT starts at 12.
- Keyframes (fr: sky, hemisphere sky, hemisphere ground, sun colour, sun intensity, hemisphere intensity): 0 peach, 0.12 warm cream, 0.4 pale, 0.7 sand, 0.82 orange dusk, 0.92 deep blue night (sun 0), 0.97 pre-dawn, 1.0 peach again. Linearly blend colours between keys.
- Sun intensity is multiplied by a horizon fade (in over 0.02 to 0.1, out over 0.78 to 0.88). Sun position follows an arc over fr 0.02 to 0.88 (x = cos*22, y = 4 + sin*15, z = 9). A blue moon light (max 0.34) fades in over 0.8 to 0.9 and out by 0.08. Only the sun casts shadows.

### 5.12 Export JSON

One list of pieces: kind, x, z, role, door direction, shade, levels, wall links, tent span \[width, length\]. Use it as the save format in your game.

## 6. Geometry recipes (all primitives)

Every piece is boxes, cylinders, cones, flattened spheres and a four sided cone (pyramid). A helper takes geometry, scale, colour, position and a YXZ rotation (yaw then pitch then roll); a local-frame helper places parts relative to a tent so one set of offsets works for all four door directions. Diamond ridge roofs are boxes rotated 45 degrees about the ridge axis, half sunk into the walls. All colours are flat; the look comes from flat shading and shadows. If your engine has meshes or prefabs, replace each recipe with a prefab and keep the placement rules.

## 7. Migration steps

1. Port the helpers: tile centre W(), hash(), rng(), grid arrays.
2. Port world generation and the blended ground mesh. Check land tiles sit at G.
3. Port the piece data and tools (place, upgrade, erase, costs) with no visuals; print the export JSON to test.
4. Port the tent solver, cache and merge. Test: place two tents side by side and they merge; edit elsewhere and they do not change.
5. Port the grammar. Test each rule with a small layout.
6. Port walls, then towers, then rope bridges.
7. Port visuals piece by piece (prefabs or primitives).
8. Port the Tabernacle, pens and dressing.
9. Port flocks, then the day clock and sky.
10. Replace the HUD, buttons and inventory chips with your UI.

### Engine mapping

| Source | Unity | Godot | Notes |
| --- | --- | --- | --- |
| box, cylinder, cone | primitive meshes or prefabs | MeshInstance3D | keep the same scale numbers |
| ground mesh | procedural Mesh with vertex colours | ArrayMesh with vertex colour | non-indexed is fine |
| directional light and shadow | Directional Light | DirectionalLight3D | one sun, one moon without shadow |
| orthographic camera | Orthographic Camera | Camera3D orthogonal | 35 degree elevation |
| label overlay | world to screen point | unproject |  |

## 8. Pitfalls

- The world uses x right, z toward the viewer, y up. Flip handedness carefully (the local-frame helper uses a yaw of d times 90 degrees where d=0 faces +z).
- Keep rebuild cost in mind: the source rebuilds about 600 meshes per click. Use pooling or instancing if your engine needs it.
- Never let the solver use hash for the cache signature, only the kinds in the 3x3.
- Rocks, palms and stumps are driven by felled and mined sets, not by deleting objects.
- Flock walkability reads kind and gtype each frame, so building under a flock safely re-routes it.

## 9. Test checklist

- New map: Tabernacle centred, pond not on any reserved tile, four pens placed with free gate tiles.
- Place tents in a 2x3 block: one large tent. Add a seventh: it starts a new rectangle.
- Joining walls: pillar size unchanged. Wall beside the Tabernacle or a pen: no overlap.
- Fell a palm: +3 wood, stump stays after rebuild. Collect a rock: +3 stone, pebbles stay.
- Let a day pass: flocks drink once, go to pens at dusk, lie down, leave at dawn.
- Export JSON: contains every piece with roles and spans.

## 10. Extension points

- New grammar rule: add a name and a function that returns how many rewrites it made.
- New variants: widen the hash modulo and add a branch.
- Real tiled WFC: replace the domain objects with tile lists and the neighbour deletions with socket checks; keep the cache idea.

## 11. Addendum: raids, damage and repair

Add these on top of sections 3 to 5.

### 11.1 New data

- dmg\[x\]\[z\]: damage points on a wall or tower tile, reset when the piece is placed or removed.
- hpMax: tower 5 + 3 per storey, wall 4 + 2 per level. Damage stage = damage / hpMax at under 25 percent (0), 50 (1), 75 (2), above (3).
- defs: a list rebuilt after every build() of every wall and tower with its position, firing height and a cooldown.
- raiders, arrows, raidActive, raidN, raidT (countdown), stolen, needBuild (throttle for rebuilds).

### 11.2 Raid schedule

- First raid about 33 s after the map starts, then 45 to 85 s after each raid ends. A Raid now button starts one at once.
- Size is 2 or 3 and grows by about one raider every raid (max 10). Raiders have 3 hp and move 0.75 to 0.95 tiles per second. They spawn just outside a random map edge.
- During a raid the flocks run to their pens, using the same state as night.

### 11.3 Raider AI (per frame)

1. Carrying an animal, or no animals left: run to the nearest map edge. Leaving the map with an animal counts as stolen; leaving empty-handed just removes the raider.
2. Otherwise, a wall or tower within 2.2 tiles becomes the target: walk to within 0.75 of its centre and hit it for 1 damage every 1.1 s.
3. Otherwise walk to the nearest animal. Within about 0.45 tiles the raider seizes it: the animal leaves the flock list and is parented to the raider.
4. Movement ignores most terrain but steps round the pond and the Tabernacle (try the x move, then the z move). A wall or tower in the next step is attacked instead of walked through. Pens can be entered.
5. A raider killed while carrying an animal drops it back into the flock. Each new day a flock of 2 to 7 animals gains one lamb or kid.

### 11.4 Defence

- Towers shoot the nearest raider within 3 + 0.6 per storey tiles every 1.1 s; walls within 1.8 + 0.3 per level every 1.6 s. Cooldowns grow 35 percent per damage stage.
- Damage per arrow is 1, or 2 for a tower of 3 or more storeys. An arrow is a thin box flying a short arc to the target (about 0.25 s plus 0.05 s per tile), applying damage on arrival.

### 11.5 Damage and repair

- Every hit adds one damage. When the stage changes, schedule a rebuild (throttled) and warn the player.
- Visuals by stage: 1 cracks (2 dark thin boxes on faces), 2 more cracks plus rubble blocks round the base and scorch patches, 3 flames on top (an emissive cone) and a charred block. All are drawn in the normal rebuild using the damage stage and a hash of the tile for positions.
- At zero hp: a tower loses one storey or a wall one level and is left at half hp; a level 1 piece is destroyed.
- Repair tool: wall 1 stone, tower 1 wood and 1 stone, back to full hp. Erasing keeps damage below the new maximum.

### 11.6 HUD

Three chips: day and phase, raid status (calm and countdown, or RAID with the number of raiders), and herd (animals still held, plus the stolen count). Raider health is a small sprite bar above each raider.

## 12. Addendum: tree and rock variations

All chosen by hash of the tile so they never change on rebuild.

- Trees (six types): tall date palm with date clusters, short bushy palm, leaning palm (two trunk segments), twin palm, acacia with a flat umbrella crown, tamarisk with a twisted trunk and rounded crowns. Oasis ring tiles use only the four palm types. Trunk and frond colours vary. The felled state is stored per tile and draws a stump (size varies by type).
- Rocks (six types, six colours, size 0.8 to 1.3): single boulder, rounded boulder, standing slab, cluster of three, flat slab, stacked pair. A collected rock is recorded per tile and draws pebbles.

## 13. Addendum: terrain, cliffs and multi-tile dunes

### 13.1 Data

- ter\[x\]\[z\]: terrain level 0 to 3 (each level 0.4 high). TH\[x\]\[z\]: tile top height = G + level x 0.4 (pond tiles G - 0.06). FD\[x\]\[z\]: how far the tile centre sits above its lowest corner (used for footings).
- dune\[x\]\[z\]: id of the dune group on that tile or -1. dunes: list of groups with their tiles.

### 13.2 Terrain generation

- Height field f = 0.5 + 0.25 sin(0.21x + a) cos(0.17z + b) + 0.2 sin(0.13(x+z) + c) + 0.1 sin(0.4x + d) sin(0.35z + a). Level 1 above f of 0.62 and level 2 above 0.8. These change by single steps, so they read as slopes.
- Three mesas (centre 10 to 14 tiles from the middle, radius 2.2 to 3.8 with a wobbly edge from sin(3 x angle)) add two levels (capped at 3). Two level jumps next to flat ground are the cliffs.
- Force level 0 within 9 tiles of the map centre (Tabernacle, starter camp, pens), within pond radius + 3.5 of the pond, and on every reserved tile. Pens and their gate tiles must be level 0.

### 13.3 Ground mesh with slopes and cliffs

- Each tile is four triangles fanned from its centre, which keeps the tile's own colour and height (so pieces stand flat).
- Corner colour = average of the four tiles sharing the corner. Corner height = average of those tiles that are less than two levels away from the tile being drawn. So one-level steps slope smoothly, and two-level steps leave a gap.
- Cliff: for each tile and side where the neighbour is two or more levels lower, add a vertical quad from this tile's corner heights down to the neighbour's heights at the same two corners. Colour fades from sandstone (top) to dark rock (bottom). Higher tiles are tinted slightly rocky. A sand skirt closes the map edge.

### 13.4 Following the terrain

- Every part is placed with a helper that adds the tile height under it (tile height minus G). All code keeps using G as if the ground were flat.
- Pieces (tent, wall, tower) on a sloping tile get a stone footing from the tile top down to the lowest corner. Merged tents only join tiles of the same level. Rope bridges need towers on the same level.
- Picking must raycast the ground mesh, not a flat plane. Creatures use a bilinear blend of the four nearest tile heights. Flocks and animals cannot step between tiles two or more levels apart; raiders ignore cliffs.

### 13.5 Dune groups

- Stamps (@ marks a mound tile) include: 1x1, 2x1, 3x1, 2x2, 3x2, 3x3, a staircase triangle (@@@ / -@@ / --@), a diagonal band (@@- / -@@ / --@), a bar with a foot, a plus, an S, a U, an L and a pair of columns joined at the top. Stamps are rotated (0 to 3 quarter turns) and may be flipped.
- Place up to 34 groups on free flat sand tiles: not reserved, not pond or grass, no palm, no overlap with another group, one terrain level across the group, and outside the starter camp box. Small stamps are favoured.
- Drawing: each tile is a flattened sphere (scale 0.62 wide) whose height = 0.16 + 0.045 per neighbouring group tile (8 directions). Between neighbouring group tiles, including diagonals, add a joining mound at the midpoint so the group reads as one dune. Tiles later built on are skipped. Rocks and scrub are not drawn on dune tiles.

## 14. Addendum: tribe flags

- Every tent group flies a flag from its roof top in a tribe colour. Chiefs fly a bigger flag on a taller pole. The flag hangs from a pivot group that swings a little each frame.
- Tribe by position relative to the Tabernacle centre: within 5.5 tiles Levi, otherwise by angle. East: Judah centre, Issachar, Zebulun. South: Reuben centre, Simeon, Gad. West: Joseph, Benjamin. North: Dan centre, Asher, Naphtali. Store a wedge table of start angle, end angle and tribe index.
- Colours: Reuben red, Simeon violet, Levi blue, Judah gold, Dan teal, Naphtali green, Gad orange, Asher olive gold, Issachar grey, Zebulun light blue, Joseph brown, Benjamin purple.
- A panel lists the twelve tribes with a count of tents each, and the export JSON carries the tribe name on each tent.

## 15. Addendum: terrain version 3 (rounded cliffs), ground texture, tooltips, wind and pillars

This section replaces the ground mesh method in sections 13.3 and 13.4 (per-tile corner blending and cliff strips).

### 15.1 Ground as a heightfield

- Sample the ground on a fine grid: 6 samples per tile, so a 32 tile map is 193 x 193 vertices. Build one indexed mesh with smooth normals (not flat shaded).
- Hills: the hill level per tile (hl) is smoothed with 4 passes of averaging each tile with its 8 neighbours (flat zones fixed), then interpolated between tile centres with a smoothstep. There are no cliffs in this field.
- Mesas: a boolean per tile. Compute a mask for each sample: the sum over mesa tiles within 2 tiles of the product of two logistic CDF differences (CDF(t) = 1 / (1 + exp(-1.702 t)), sigma 0.42), one for x and one for z. This is a Gaussian-blurred mask of the mesa tiles. Pass it through a smoothstep from 0.36 to 0.64 and multiply by two levels (0.8).
- Why this gives rounded corners: blurring before thresholding makes the contour round. The mask at a convex corner is a quarter, so the 0.5 contour is cut in; at a concave (inverted) corner it is three quarters, so the contour is filled in. The 0.5 contour still runs along the old tile edges on straight sides, so cliffs follow the grid. The narrow smoothstep keeps the face steep (about 65 degrees at the steepest).
- Treat tiles beyond the map edge as copies of the nearest edge tile so the blur does not dip at the border.
- Tile height TH is the heightfield value at the tile centre, so pieces still stand flat there. The footing depth FD is the drop from TH to the lowest of 8 samples inside the piece footprint (offsets of plus or minus 2 samples from the centre). Draw a stone footing of that depth under pieces on slopes.
- A sand skirt (separate mesh, double sided) closes the map edge down to just below zero.

### 15.2 Colour and texture

- Vertex colour: blend the four nearest tile colours (smoothstep weights) so sand, grass, court, straw and pond blend. Compute slope from central differences. Blend toward sandstone by smoothstep(0.1, 0.4, slope). Darken concave samples (neighbour average above the sample, ambient shade and scree) and lighten convex lips slightly.
- Fragment shader patch (onBeforeCompile on a standard material, world position and world normal as varyings): on flat ground multiply by sand ripples (sin of a world direction times 15, bent by value noise, remapped to 0.925 to 1.035), fine grain (hash of floor(xz x 70)) and large mottling (noise at 0.3 scale). On steep faces multiply by strata (sin of 30 x height bent by noise) and eroded streaks (noise on x+z and height). Blend between the two by the world normal y component (smoothstep 0.1 to 0.38 of slope).
- Cast and receive shadows on the ground with a small shadow bias and normal bias.

### 15.3 Picking and heights

Do not raycast the ground mesh (about 74 thousand triangles per mouse move). March the view ray in 0.2 unit steps until it drops below the heightfield, then bisect 10 times. Creatures and arrows use a bilinear lookup of the heightfield.

### 15.4 Dunes against cliffs

After the normal dune placement, find free sand tiles directly beside a cliff base (a neighbour at least two levels higher). With 50 percent chance, place a stamp (one of the first 8 shapes, rotated and flipped) so one of its tiles covers that tile, subject to the usual rules (same terrain level, free sand, outside the starter box). Dune tiles next to a cliff are 35 percent taller, shifted 0.14 toward the cliff, and get an extra mound at 0.42 piled against the foot.

### 15.5 Tooltips instead of labels

No labels are drawn in the world. On pointer move, pick the tile and show a small text box next to the cursor: Tabernacle, flock pen, oasis, tent (with its tribe), tower (storeys and health percent), wall (strength and health percent), tree, rock, sand dune. Hide it when the pointer leaves the canvas or nothing matches.

### 15.6 Wind

- Wind is a direction angle and a strength from 0.15 to 1, both sums of a few sines of the day clock (angle 0.8 + 0.9 sin(k + 0.6) + 0.35 sin(3.1k + 1.3); strength 0.55 + 0.3 sin(1.7k + 0.4) + 0.15 sin(5.3k) clamped), where k is the day fraction times 2 pi. The top chip shows the compass point the wind blows from.
- Flags: a pivot group at the pole top turns to the downwind direction (yaw = minus the wind angle) with a gentle sway; the cloth group tilts down by (1 minus strength) so it droops in light wind; a tail group hinged at the cloth end swings faster and wider in strong wind.

### 15.8 Pillars of fire and cloud

- Two pillars on the north edge of the map, 1.6 tiles in from each side corner and 4.5 tiles down: fire to the west, cloud to the east. They stand on the heightfield.
- Fire: two open ended additive cylinders (outer orange, inner yellow) that counter-rotate and flicker; five additive cones that twist round the column and rise; 36 ember sprites (additive, soft round texture) rising with sway; a dark stone base; a point light whose intensity is 0.25 by day and rises to about 1.75 at night.
- Cloud: nine overlapping puffs (flattened spheres, a lit material so they go grey at night) that billow and swirl, wider near the top; 36 grey smoke sprites that drift up, grow and fade.
- Both lean downwind by a height-proportional offset that grows with wind strength. Sprites use a canvas-generated radial gradient texture and need depth write off.

### 15.9 Test checklist additions

- Look at a mesa corner from above: both the outer corner and an inner corner should be round, not square.
- Hover each kind of tile and check the tooltip text. Move off the canvas and check it disappears.
- Watch flags through a day: they should point away from the wind source named in the chip, droop when the wind is weak and snap straight in strong wind.
- At dusk the fire pillar brightens and lights the ground; the cloud pillar darkens.
- Dune stamps appear beside cliff bases and lean against the rock.

## 16. Addendum: protection ranges, early warning and garrisons

This changes the raid rules in section 11 and adds a way to see how far each tower and sentry point protects the camp.

### 16.1 Rules: height warns, size responds

All ranges are in tiles.

| Piece | Early warning range (height) | Soldiers held (size) | Quick response range |
| --- | --- | --- | --- |
| Watch tower, storeys 1 to 4 | 4 + 2.2 per storey (6.2, 8.4, 10.6, 12.8) | 1 + storeys / 2, rounded down (1, 2, 2, 3) | 2 + 0.9 per soldier (2.9, 3.8, 3.8, 4.7) |
| Sentry wall, level 1 to 3 | 1.8 + 0.5 per level (2.3, 2.8, 3.3) | 1 + level (2, 3, 4) | 2 + 0.9 per soldier (3.8, 4.7, 5.6) |

Each damage stage multiplies both ranges by 0.88 (so a badly damaged piece covers about a third less). Repairing restores the full ranges. Put these in one function that takes the kind, level and a damage factor, and use it everywhere (game rules, tooltips, overlay).

### 16.2 Spotting and the alarm

- A raider is spotted when it is inside the early-warning radius of any tower or wall, or when it is carrying an animal or fighting a soldier. Unspotted raiders are not drawn at all.
- The first sighting of a raid raises the alarm. Show a message with the distance to the piece that saw them and an arrival estimate (distance divided by raider speed of about 0.8 tiles per second).
- On the alarm, flocks go to their pens (the same state as night) and soldiers muster. Before the alarm, raiders go for the flocks with no warning. Raid start only plays a vague war-horn message with no number or direction.
- The alarm clears when the raid ends. The raid status chip shows unseen or the number spotted.

### 16.3 Garrisons

- One garrison per tower or wall, kept in a map keyed by tile. Soldiers are small figures (blue body, grey helmet, spear, yellow shield, blue health sprite, 3 hp) standing round their post.
- When the alarm is up, each soldier picks the nearest spotted raider inside its piece's response radius (measured from the piece), runs at 1.8 tiles per second, fights at 0.5 tiles (1 damage per 0.8 s), and returns to its post at 1.1 tiles per second when no raider is left in range.
- Raiders that come within 1 tile of a soldier fight it first (1 damage per second) before attacking structures or animals.
- Dead soldiers are not replaced during a raid. When the raid ends, rebuild the defence list so missing soldiers are respawned. Changing a piece's level adds or removes soldiers to match. Removing a piece removes its garrison.

### 16.4 Seeing the ranges

- Protection button (also the V key) toggles an overlay: land tiles are tinted green where any piece's quick response reaches, amber where only early warning reaches, and left clear elsewhere. The tint is a single mesh of quads following the terrain height plus a small lift, with vertex colours and about 30 percent opacity.
- Each piece also gets two ground-hugging rings built as ribbons (72 segments, 0.09 wide, heights from the terrain): dashed amber for early warning, solid green for quick response. A small legend appears while the overlay is on.
- Hovering a tower or wall shows its rings and a tooltip with the numbers and the next level's numbers. With the tower or sentry tool selected, hovering a free tile previews the rings and numbers of a new level 1 piece.
- The HUD shows the percentage of land covered by quick response and by early warning, computed as the share of non-water tiles whose centre is inside any radius.

### 16.5 Test checklist additions

- Build a tall tower near the coast: raiders are spotted from far out and the flocks reach the pens before they arrive.
- Build only low sentry walls: raiders appear late, but the soldiers meet them quickly near the walls.
- Damage a tower: its rings shrink. Repair it: they grow back.
- Toggle the overlay: green sits inside amber, nothing is tinted over water.

## 17. Addendum: sand patches, tree and bush variation, tooltip rule

### 17.1 Patchy sand ripples

In the ground fragment shader (section 15.2) the ripples cover most of the ground and are broken up by gaps. Compute a gap mask from low frequency value noise (world xz x 0.13 plus an offset): ripple mask = 1 minus smoothstep(0.58, 0.70, noise), so only the top fifth or so of the noise range removes ripples. Ripple strength is mix(1.0, ripple pattern, mask) and grain strength is mix(0.985, grain, 0.35 + 0.65 x mask). Where the mask is one (most of the map) the soft ripples are exactly as in 15.2; in the gaps (a few tiles across, with soft edges) the sand is smooth and flat. Everything else in the shader (mottling, strata on steep faces) is unchanged.

### 17.2 Trees

Ten types chosen by a hash of the tile, each with a size factor of 0.8 to 1.25 and trunk and foliage colours picked by hash:

| Type | Tree | Build |
| --- | --- | --- |
| 0 | Tall date palm | straight trunk, 7 fronds, three date clusters |
| 1 | Short palm | stout trunk, 8 fronds |
| 2 | Leaning palm | two trunk segments tilted opposite ways, 6 fronds |
| 3 | Twin palm | two trunks of different height, two frond crowns |
| 4 | Acacia | thin trunk, flat umbrella crown of two flattened spheres |
| 5 | Tamarisk | short twisted trunk, three grey-green blobs |
| 6 | Olive | gnarled bent trunk, four grey-green blobs |
| 7 | Fig | thick trunk, broad dense dome of three blobs |
| 8 | Dead tree | bare trunk with three bare branches |
| 9 | Juniper | short trunk with two stacked dark green cones |

Oasis ring tiles draw from a weighted list of palms, olive and fig. A felled tree leaves a stump whose radius depends on the type. All types can be felled for wood.

### 17.3 Bushes

Six types by hash, with size 0.8 to 1.3 and green shades by hash: round shrub (two spheres), thorn bush (dark sphere with four thin spikes), dry twig ball (two tan spheres), flowering bush (a green sphere with four small pink, yellow or white flowers), reed tuft (six thin leaning blades), low mat (a wide flat sphere). They stand on scrub tiles and now also appear occasionally on grass tiles. Bushes cannot be felled or collected.

### 17.4 Tooltip rule

Show a tooltip only where the player can do something. Always: the Tabernacle, flock pens, the oasis, tents (with tribe), towers and sentry walls (with ranges and health). Conditionally: a tree only while the Fell tool is selected, a rock only while the Collect tool is selected. Never for dunes, bushes, ground or anything decorative.

### 17.5 Test checklist additions

- Look across the map: smooth patches and rippled patches of sand both exist.
- All ten tree types and six bush types appear on a new map.
- Hover a dune, a bush and a tree with the Build tool: no tooltip. With the Fell tool the tree shows one.

## 18. Addendum: neighbouring grids, Mount Sinai, taller hills, particle fire, calmer midday, new ground textures

### 18.1 Taller hills

The height of one terrain level (LV) is now 1.2 instead of 0.4, so hills are three times as tall (a level 2 hill is 2.4 high, mesas stand 2.4 above their surroundings). Everything that reads tile heights follows automatically because pieces use the heightfield. Two thresholds change with it: tents merge only if the tile heights differ by under 0.3 (was 0.1), and the camera pan limit grows to 1.4 grids with zoom down to 0.15 so the whole 3x3 block can be viewed.

### 18.2 Neighbouring grids

- Draw the eight 32x32 grids round the camp as one low resolution heightfield: 3 samples per tile over a 96 x 96 tile area (289 x 289 vertices), skipping the quads inside the camp grid. Use the same material as the camp ground so the ripples, cracked earth and strata carry on.
- Height outside the camp = blend from the camp edge height to the neighbour's own noise over 7 tiles of distance from the camp border, so the border is seamless. Neighbour noise = three octaves of value noise (scales 0.07, 0.16, 0.35) turned into hills (level 1.2 per 1/7 of the noise above 0.4) times a hill amplitude, plus plateaus from a smoothstep of a low frequency noise.
- Each grid has its own character, blended between grid centres by cosine weights from a 3x3 table of hill amplitude, grass and bare rock. Grids (row by column): north west rocky badlands, north Mount Sinai, north east mesas, west dunes, centre your camp, east green valley, south west mesas, south hills, south east dunes.
- Sparse decoration uses instanced meshes (one draw call per kind): rocks, tree trunks, tree crowns, chosen by tile hash and biome, never on the Sinai route.
- Grid marks: white ribbon lines at the borders of the camp grid, hugging the terrain, and a text sprite (canvas texture) at the centre of each grid with its coordinates and name. A button and the G key toggle them. Show them by default so the player sees the neighbours.
- Creatures outside the camp (raiders arriving) use a height lookup that switches between the camp heightfield and the neighbour grid.

### 18.3 Mount Sinai

- Centre at world (6, -33) in the northern grid, radius 13.5, height about 12 to 17: a profile of 12 x (1 - r / 13.5) to the power 1.5, times a ridged noise factor (0.7 to 1.2), plus a craggy cap within 3.2 of the centre. Reddish granite colour blended in near the mountain.
- The route is a polyline of 195 points. First a straight approach of 25 points from the north edge of the camp grid (world x 4, z minus 16.4) to the foot on the mountain's south side (88 percent of the radius), then 170 points of a spiral of 1.2 turns (radius from the foot radius to 1.1). Heights follow the mountain profile and are smoothed with a 9 point moving average five times, so the climb is steady and never descends. Maximum slope is about 0.75 near the very top, about 0.2 on average.
- Carving: for each terrain sample near the route, find the nearest route point; blend the terrain height toward the route height by one minus smoothstep(0.7, 1.9, distance), and blend the colour toward a light path tone by one minus smoothstep(0.55, 0.95, distance).
- Props: a stone cairn (three stacked stones) every 14 route points, 0.75 to the side. At the summit a stone altar (two slabs and four posts) with a large fire and smoke column.

### 18.4 Particle effects for fire and smoke

- Use two point-sprite objects for all fire and smoke: one with additive blending (flames, sparks, glows) and one with normal blending (smoke). Each has per-point attributes for colour, size and alpha, a soft round fragment shader (alpha = (1 - distance from centre) squared) and a vertex shader that sets point size = world size x projection scale x half the canvas height in pixels (works for an orthographic camera). Depth test on, depth write off, never frustum culled.
- Particles are stateless: each frame an emitter writes the positions, colours, sizes and alphas of its particles from the time and an index, with a phase offset per particle. No lifetimes or free lists. Reset the counters each frame and set the draw range to the used count.
- Camp fire: one glow, 14 flame particles on a curling path (white-yellow, orange, red as they rise, shrinking), 5 sparks with a drifting arc, 7 smoke particles drifting downwind, darker and fainter at night. Scale 1 for camp fires, 1.25 for a council ring, 1.5 on the altar, 2.2 on Sinai. Each fire also has a glowing coal bed and logs as normal meshes.
- Pillar of fire (8 high): two open translucent additive cylinders and six twisting additive cones as the 3D model, a ground glow, 140 flame particles on a helix, 60 sparks, 46 smoke particles forming a cap above the top, and a point light (0.3 by day to about 2 at night, with flicker).
- Pillar of cloud: 14 overlapping puffs as the 3D model (billowing, swirling, wider near the top) and 120 smoke particles spiralling up. Lean both pillars downwind.
- Sinai: 90 smoke particles rolling off downwind plus an occasional flash in the cloud.

### 18.5 Calmer midday

Midday was washing out the sand. Lower the lights at the main keyframes and warm the colours: sun intensity (hemisphere intensity) at dawn 0.4 (0.42), morning 0.62 (0.5), midday 0.55 (0.42), afternoon 0.58 (0.46), dusk 0.5 (0.42); sun colours now warm cream rather than near white and the hemisphere sky colour is a muted cream. Night keyframes are unchanged.

### 18.6 More tents

The starter camp places two tents on each tribe wedge (radius 6.3 and 7.9 tiles from the Tabernacle centre, the second offset by 5 degrees) and six Levite tents beside the Tabernacle, skipping any tile that is taken. Dune placement now keeps 10 tiles clear of the camp centre.

### 18.7 Ground textures

Two changes in the ground fragment shader:

- Grass tiles get the sand ripple effect too. Detect grass from the vertex colour (green minus red above about 0.03 to 0.12), never mask the ripples out on grass, use stronger contrast on grass (0.80 to 1.10 instead of 0.925 to 1.035) and tint the crests a lighter yellow-green.
- A second texture: cracked dry earth in patches. A low frequency noise (world xz x 0.07) thresholded between 0.60 and 0.70 selects patches (not on grass). Inside them, multiply by a crack pattern from cell noise (distance to the second nearest minus nearest cell point at xz x 3.2, with cracks darkening to 0.58) and tint the base slightly redder and darker.

### 18.8 Test checklist additions

- Zoom out: eight neighbouring grids appear with different characters, grid lines and labels; G hides them.
- Pan north: Mount Sinai towers over the northern grid; the route starts near the north edge of the camp, runs to the mountain foot and spirals to the summit without descending; the summit burns and smokes.
- Midday keeps detail in the sand and shadows.
- Camp fires animate with flames, sparks and smoke; the pillar of fire and pillar of cloud move and lean with the wind.
- Grass shows the ripples; patches of cracked earth appear in the sand.

## 19. Addendum: performance for older devices, grain stores, dunes in the heightfield, richer pillar effects

### 19.1 Where the time went

A headless count of scene objects (a proxy for draw calls) showed about 2100 objects per frame, doubled again by the shadow pass, because every plain box, cylinder, sphere and cone of every piece was its own mesh. The CPU cost per frame was tiny (under 1 ms); the GPU draw-call count was the problem, which is what slows older devices and phones.

### 19.2 Batching static geometry

- Keep template geometries (box, cylinder, sphere, pyramid, cone) and read their position, normal and index arrays once.
- A part is a template plus scale, position, rotation (YXZ order: Ry x Rx x Rz) and a colour. Transform its vertices and normals on the CPU (normals by rotation of normal divided by scale), append them with the colour as a vertex colour, and offset the indices.
- At the end of each rebuild, create ONE mesh from the buffers with a single flat-shaded vertex-coloured material, casting and receiving shadows. Dispose the old merged geometry when you clear the scene. Parts that need a special material (the glowing coal beds) stay as separate meshes.
- Result: the camp went from about 2100 objects to about 250, most of which are sprites, the neighbouring-grid meshes and flags. Rebuilds cost about 20 to 30 ms.
- Merge actors the same way: a sheep or goat is two meshes (body with legs and horns, and a separate head so it can nod); soldiers and raiders are one body mesh plus a health sprite. Flag cloth and emblem merge into one mesh per flag; the tail stays separate because it swings.

### 19.3 Quality tiers and adaptive performance

| Tier | Pixel ratio | Shadows | Particles | Ground shader |
| --- | --- | --- | --- | --- |
| Low | 0.9 | off | 35 percent | simplified (no crack pattern, no grain) |
| Medium | up to 1.25 | 2048, redrawn every 4th frame | 60 percent | full |
| High | up to 2 | 3072, redrawn every 3rd frame | 100 percent | full |

- Device detection: a device counts as older (LOWDEV) if it is a phone with 4 or fewer cores or 3 GB or less memory, or any device with 2 or fewer cores or 2 GB or less. LOWDEV devices also use 4 samples per tile for the camp ground (6 otherwise), 2 for the neighbouring grids (3 otherwise), no antialiasing, and fewer starter tents. Start tier: Low for older devices, Medium for other phones and 4-core machines, High otherwise.
- Auto mode measures the average frame time every 1.5 seconds. Two slow measurements in a row (under 30 fps) step the tier down; on Low, three slow measurements lower the pixel ratio in steps of 0.1 down to 0.7. About twelve seconds of fast measurements (over 57 fps) step the tier up, with a cooldown after a step down. A Quality button cycles Auto, Low, Medium, High and a small readout shows fps, tier and resolution scale.
- Shadows: turn shadow casting off for Low (the lights recompile automatically), change the shadow map size by disposing the old map, and update shadows only every 3rd or 4th frame and after each rebuild (turn automatic shadow updates off and set the needs-update flag).
- Ground shader variants: keep the full and the lite version of the shader hook; to build the lite one, post-process the full fragment shader text (replace the crack mask, crack pattern and grain lines with constants). Switching tier swaps the hook and flags the material for recompile. The crack pattern is also only evaluated inside crack patches in the full version.
- Responsiveness: the hover pick, rings and tooltip are handled once per frame (the latest pointer event is stored and consumed in the frame loop); pan and pinch-zoom still respond on every pointer event, which is what the user expects while dragging; rebuild hover rings only when the hovered tile, tool or piece state changes; switching tool updates the HUD text without rebuilding the scene.

### 19.4 Grain stores

- A new piece kind. Tool Grain store (key 8). Cost 2 wood and 1 stone per size; click an existing store with the tool to enlarge it (sizes 1 to 3); Erase shrinks it by one size and refunds half of one size's cost, removing it at size 1.
- Look by size: 1 a single mudbrick silo; 2 two silos (different radius and height) joined by a low wall; 3 a storehouse (box with flat roof and parapet) with three silos in front, a small ramp and a row of sacks. Each silo is a cylinder with a stone base ring, a band, a dark door facing the store's free side, and a conical thatch or domed roof chosen by hash (as are the mudbrick and thatch colours). Stores get stone footings on slopes like other pieces.
- Economy: each store holds 20 grain per size and fills at 0.1 grain per second per size. A Grain chip shows held and capacity. Grain currently only accumulates; it is a hook for later uses (feeding, trade, upkeep).
- The tooltip shows the size, capacity and whether it can be enlarged. Two stores (sizes 2 and 1) are placed in the starter camp.

### 19.5 Dunes in the heightfield (replaces the sphere dunes of section 13.5)

- Dune groups (stamps, including the cliff-hugging ones) now add height to the ground heightfield instead of being sphere meshes. For each group compute, at every heightfield sample in its bounding box plus a margin, a blurred mask: the sum over the group's tiles of the product of two logistic CDF differences (sigma 0.3), with weight 1.35 for tiles beside a cliff.
- Height = Hd x a smoothstep of the mask, with Hd = 0.22 + 0.045 per tile, capped at 0.6. The profile is asymmetric: take a wind direction (0.7 radians); across the group (distance along the wind from the group centre divided by a radius of 1 + 0.8 x square root of the tile count, then smoothstepped from -0.45 to 0.45) blend from a gentle windward profile (smoothstep 0.15 to 0.95) to a steep lee profile (smoothstep 0.32 to 0.85). Where groups overlap take the maximum. Add the result to the heightfield before tile heights and footings are read, so pieces, creatures, picking and the shader all see the dunes.
- Colour: lighter on crests, lighter on the windward slope and darker on the lee slip face, from the height gradient along the wind. Keep dune slopes under about 30 degrees so the shader's steep-face strata do not appear on them.
- The sand ripple phase now includes 14 x height, so ripples bend along the dune contours.

### 19.6 Richer pillar effects

- Pillar of fire (in addition to section 18.4): four thin additive light shafts rotating round the column and pulsing; three expanding rings of fire particles on the ground (24 points each, radius from 0.6 to 3.8); embers that fall from the top and drift downwind; a pulsing flare at the top; the smoke cap above it.
- Pillar of cloud: an anvil cap (a flattened disc of smoke particles at the top), a dust ring spreading across the ground at the base, rain streaks falling from the cloud (blue-grey points), vortex strands spiralling up the column, and lightning about every 3 seconds: a large soft flash inside the cloud, a zig-zag bolt of 14 bright points from the cloud down to the ground (seeded by the event number so it is stable for its duration of about 0.3 seconds), and a short blue point light that lights the ground.
- All counts scale with the quality tier's particle factor.

### 19.7 Test checklist additions

- Count draw calls (scene objects) before and after a build: they should stay in the low hundreds however many tents you place.
- Force Low quality: shadows disappear, particles thin out, the ground shows ripples but no cracks, and the readout shows the tier. Auto mode should step down on a slow device and back up when it recovers.
- Place a grain store, click it twice more, then Erase twice: it grows through sizes 1 to 3 and shrinks back, with costs and refunds. The Grain chip fills over time.
- Dunes read as rounded mounds with a steeper lee side and ripples that follow their contour, and buildings on them get footings.
- The pillar of cloud flashes with lightning; the pillar of fire shows shafts, ground rings and falling embers.

## 20. Addendum: commanding squads in camp raids

These rules describe the raid simulation (desert-siege test bench) that the campaign merges into. Raid strength and wave makeup come from section 11 unless noted.

### 20.1 Squad orders

- Defenders are squads the player deploys near the palace and commands directly. Click a squad to select it, click ground to move it.
- Orders: Engage (the default: hunt any raider within 14 tiles on its own, pursue freely while raiders are at the camp, return to its post after), Hold (stay put, fight only what comes within reach), Charge (pursue anywhere, never mind the post), Fall back (retreat to the palace).
- Water carriers never chase raiders; they douse fires within about 14 tiles.
- Guard squads without an explicit order still fight anything within about 6 to 7 tiles and pursue up to 9 tiles from their post.

### 20.2 Wounded raiders

- A raider below half health that is carrying loot drops it on the spot; the loot returns to the pen or grain store it was taken from, and the raider scatters away from combat for about 2.5 seconds before finding a new target.
- Killing a raider carrying loot still recovers everything it holds.

### 20.3 Panic

- When a raider squad is routed, any other raider within 5 tiles that is carrying loot panics and flees the map with it. Chase it down before it reaches the edge to recover the loot.

### 20.4 Test checklist additions

- Wound a raider that is carrying an animal with archers: the animal returns to the pen and the raider runs for the edge.
- Route a squad next to two carriers: the survivors panic and run; catch them before the map edge and everything is recovered.
- Give a squad Engage: it hunts raiders by itself while you handle fires and ordering other squads.

## 21. Addendum: recovery raids and the campaign difficulty timeline

### 21.1 Tracking what raiders steal

- Every defend raid adds the loot value the raiders carried off the map to the campaign's stolen total. Loot recovered on the field does not count as stolen.

### 21.2 The recovery raid

- From the build panel, "Recover stolen" starts a counter-raid on a raider camp holding the stolen flocks and grain (this satisfies the "counter-raid or recovery battle" requirement).
- The camp: a flimsy palisade ring with two open gates, corner towers, burnable tents around a chief's tent at the centre, and loot stores (flock pens and grain stores) that carry the stolen goods. Deploy on the map border like an assault.
- Breaking a loot store returns its goods immediately and says so. When the camp falls, everything left in it is recovered too. A failed raid recovers only what was already broken out of the stores.
- The raid reports the percentage recovered; 60 percent or more also restores part of the build budget. Recovered value is subtracted from the stolen total, so a complete recovery wipes the slate.
- Difficulty follows the current raid level (see 21.3): the ring gains towers and tents, stores spread over more buildings, the garrison grows from 2 spear squads to 5 squads including swordsmen and archers, a Horde camp adds spike trenches outside its gates, and enemy reinforcements muster at the chief's tent at the pace of the raid level.

### 21.3 Raid strength follows the timeline

- Raid difficulty is automatic unless overridden: Scouts for campaign days 1 to 3, Warband for days 4 to 6, Horde from day 7. The raid menu keeps an explicit override for testing.
- Named battles stay ordered easy to hard along the journey (Greenvale, Ironwall, Dread Citadel), and the final walled city (Stonehold) is the hardest: the strongest standing garrison and the largest assault budget.

### 21.4 Test checklist additions

- Lose a raid badly, then run a recovery: the recovered percentage matches the loot stores broken, and the stolen total falls by exactly that amount.
- Walk out the recovery timer without breaking the camp: it reports a failed recovery and the stolen total is untouched.
- Check the timeline: a day 1 raid is Scouts strength, a day 10 raid is Horde strength; the menu override sticks until it is set back to auto.
- A Horde recovery camp: two storey towers at the corners, five guard squads, spikes outside both gates, and reinforcements pressing from the chief's tent.
