# Editable Manna map artwork

These are the game’s editable SVG background maps, copied into `dist/assets/maps/` by the default v7 build.

| SVG | Used by |
| --- | --- |
| `egypt.svg` | Egypt region |
| `red-sea-crossing.svg` | Red Sea Crossing region |
| `journey-overview.svg` | Journey overview (either route) |
| `wilderness.svg` | Wilderness, Station route, camp/foe selections and the Journey panel |

Open the SVGs in Illustrator, Inkscape or a text editor. The layers contain coastlines, fields, washes and line-art illustrations; add your own vector artwork directly. In the wilderness map, the `terrain-washes` layer contains the 108 × 108 real game-map cells and `custom-illustrations` is ready for additional artwork.

**Keep the original viewBoxes and orientation.** The three schematic region maps use a 900 × 900 viewBox; the wilderness uses the absolute game coordinates `0 0 432 432` (north up; one 4 × 4 cell equals 100 m). All selected camp and foe views crop that same map at a uniform scale so the artwork fills the panel.

The game draws **translated labels, live routes, visited camps/stations, enemies, passages, location markers, selection rings and scale/compass** on the canvas above the SVG. Wilderness coastline ink and biome glyphs are also overlays, so imported terrain can update the geography without replacing your whole illustration. If an imported scene changes a biome, the game redraws that cell from the merged terrain grid. These files are artwork, not a replacement for the gameplay terrain data. Moving a painted settlement does not move its live game marker.

After editing, run `npm run build` in the repository and refresh the game. The build copies the SVGs unchanged and includes them in the offline cache revision. Do not edit the generated `dist/` copies because the next build replaces them.

The optional `node scripts/create-map-artwork.mjs` exporter created the starting SVGs from the former canvas renderer. It is **not** run by the build and refuses to overwrite artwork unless explicitly passed `--force`.
