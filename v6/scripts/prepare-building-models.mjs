// Run when refreshing the authored asset pack. Builds use the resulting files
// directly so Blender, the authoring folder and cwebp are optional in CI.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { Group } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildLayout } from '../../models/v7.1/house-layout.js';
import { partTransform } from '../../models/v7.1/part-transform.js';
import { buildTent } from '../../models/v7.1/tent-builder.js';
import { buildClothFence, clothFenceDefaults, tabernacleTentDefaults } from '../../models/v7.1/tabernacle.js';

const library = new URL('../../models/assets/library/', import.meta.url);
const output = new URL('../assets/game-models/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('catalogue.json', library)));
const parts = JSON.parse(readFileSync(new URL('houses.json', library)));
const selections = {
  shelter: 'Manna_V73_Tents_Simple_Shelter',
  family: 'Manna_V73_Tents_Family',
  tribal: 'Manna_V73_Tents_Tribal_Shelter',
  market: 'Manna_V73_Markets_Walled_Shop',
  tower: 'Manna_V73_Towers_Lookout',
  fortressTower: 'Manna_V73_Towers_Fortified',
  wall: 'Manna_V73_Walls_Low',
  cityWall: 'Manna_V73_Walls_High',
  gate: 'Manna_V73_Gates_Small',
  fortifiedGate: 'Manna_V73_Gates_Fortified',
};
mkdirSync(new URL('textures/', output), { recursive: true });
const packedTextures = new Set();
const index = {};
function stage(key, record) {
  const original = new URL(record.mesh, library);
  const model = JSON.parse(readFileSync(original));
  model.buffers.forEach((buffer, i) => {
    const filename = `${key}-${i}.bin`;
    copyFileSync(new URL(buffer.uri, original), new URL(filename, output));
    buffer.uri = filename;
  });
  for (const image of model.images ?? []) {
    const texture = new URL(image.uri, original);
    const name = basename(texture.pathname, extname(texture.pathname)) + '.webp';
    if (!packedTextures.has(name)) {
      // Restrict pixel count without forcing the atlas into a square.
      const input = decodeURIComponent(texture.pathname);
      const info = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', input], { encoding: 'utf8' });
      const width = Number(info.match(/pixelWidth: (\d+)/)[1]);
      const height = Number(info.match(/pixelHeight: (\d+)/)[1]);
      const resize = Math.max(width, height) > 1024 ? ['-resize', width >= height ? '1024' : '0', height > width ? '1024' : '0'] : [];
      execFileSync('cwebp', ['-quiet', '-q', '82', ...resize, input, '-o', decodeURIComponent(new URL('textures/' + name, output).pathname)]);
      packedTextures.add(name);
    }
    image.uri = 'textures/' + name;
  }
  const filename = key + '.gltf';
  writeFileSync(new URL(filename, output), JSON.stringify(model));
  index[key] = filename;
}
for (const [key, id] of Object.entries(selections)) stage(key, manifest.components.find(record => record.id === id));
const presets = JSON.parse(readFileSync(new URL('../../models/v7.1/presets.json', import.meta.url)));
const house = buildLayout(presets.find(preset => preset.id === 'Small_SQUARE'), {
  maxStoreys: 1, rounded: false, awning: false, pottery: false,
});
const layout = house.pieces.map(piece => {
  const record = parts.find(part => part.id === piece.component);
  if (!index[record.id]) stage(record.id, record);
  return { component: piece.component, yaw: piece.yaw, ...partTransform(piece, record) };
});
writeFileSync(new URL('house-layout.json', output), JSON.stringify(layout));

// The web model builders produce the same prefab geometry used in the preview.
globalThis.window = { FileReader: class {
  async readAsDataURL(blob) {
    this.result = 'data:application/octet-stream;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64');
    this.onloadend?.();
  }
} };
for (const [key, asset] of [
  ['tabernacle', buildTent(new Group(), { ...tabernacleTentDefaults, tabernacle: true })],
  ['clothFence', buildClothFence(new Group(), { ...clothFenceDefaults, across: 9, deep: 4, layout: 'courtyard' })],
]) {
  const model = await new Promise(resolve => new GLTFExporter().parse(asset.model, resolve));
  const buffer = model.buffers[0];
  buffer.uri = buffer.uri.split(',')[1];
  writeFileSync(new URL(key + '-0.bin', output), Buffer.from(buffer.uri, 'base64'));
  buffer.uri = key + '-0.bin';
  writeFileSync(new URL(key + '.gltf', output), JSON.stringify(model));
  index[key] = key + '.gltf';
  asset.dispose();
}
writeFileSync(new URL('index.json', output), JSON.stringify(index, null, 2) + '\n');
