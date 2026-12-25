// Use the existing classic r128 renderer namespace, not a second Three.js bundle.
const { Box3, Group, Vector3, GLTFLoader } = window.THREE;

const base = new URL('assets/game-models/', document.baseURI);
const loader = new GLTFLoader();
const cache = new Map();
let index;

function readJson(filename) {
  return fetch(new URL(filename, base)).then(response => {
    if (!response.ok) throw new Error(`Could not load ${filename}`);
    return response.json();
  });
}

function template(key) {
  if (!cache.has(key)) {
    const task = key === 'house'
      ? readJson('house-layout.json').then(async layout => {
        const model = new Group();
        const pieces = await Promise.all(layout.map(async part => {
          const source = (await template(part.component)).clone();
          source.position.fromArray(part.position);
          source.scale.fromArray(part.scale);
          source.rotation.y = part.yaw;
          return source;
        }));
        model.add(...pieces);
        return model;
      })
      : (index ??= readJson('index.json')).then(files => {
        if (!Object.hasOwn(files, key)) throw new Error(`Unknown Manna model: ${key}`);
        return loader.loadAsync(new URL(files[key], base).href).then(gltf => gltf.scene);
      });
    cache.set(key, task.catch(error => {
      cache.delete(key);
      throw error;
    }));
  }
  return cache.get(key);
}

function mount(parent, key, { x = 0, y = 0, z = 0, yaw = 0, width, height, depth }, fallback = []) {
  const anchor = new Group();
  anchor.position.set(x, y, z);
  anchor.rotation.y = yaw;
  parent.add(anchor);
  template(key).then(source => {
    if (!anchor.parent || (parent !== anchor.parent) || !parent.parent) return;
    const model = source.clone();
    const bounds = new Box3().setFromObject(model);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    if (size.x <= 0 || size.y <= 0 || size.z <= 0) return;
    model.scale.set(width / size.x, height / size.y, depth / size.z);
    model.position.set(-center.x * model.scale.x, -bounds.min.y * model.scale.y, -center.z * model.scale.z);
    model.traverse(object => {
      if (object.isMesh) object.castShadow = object.receiveShadow = true;
    });
    anchor.add(model);
    for (const object of fallback) object.visible = false;
  }).catch(() => {
    // The original visuals stay in the scene during network or offline failures.
    parent.remove(anchor);
  });
}

window.MannaModels = { mount };
window.MannaRefreshModels?.();
