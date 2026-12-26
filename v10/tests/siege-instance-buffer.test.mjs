import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Run the actual tactical mesh factory against the bundled Three.js revision.
// r128 allocates instanceColor lazily from mesh.count, not matrix capacity.
test('tactical instanced meshes retain full matrix and color capacity while initially hidden',()=>{
  const scope=vm.createContext({});
  vm.runInContext(fs.readFileSync(new URL('../plugins/three.min.js',import.meta.url),'utf8'),scope);
  const code=fs.readFileSync(new URL('../js/siege.js',import.meta.url),'utf8');
  const factory=code.match(/const mkI=.*?;(?=\nconst iBody)/s);
  assert.ok(factory,'tactical factory exists');
  const result=vm.runInContext(`const MAXS=2800,cl=new THREE.Color(),SC=new THREE.Scene();${factory[0]}
    const m=mkI(new THREE.BoxGeometry(1,1,1),true);
    m.setColorAt(MAXS-1,cl.setHex(0x336699));
    const actual=new THREE.Color();m.getColorAt(MAXS-1,actual);
    ({count:m.count,matrices:m.instanceMatrix.count,colors:m.instanceColor.count,color:actual.getHex()});`,scope);
  assert.equal(result.count,0);
  assert.equal(result.matrices,2800);
  assert.equal(result.colors,2800);
  assert.equal(result.color,0x336699);
});
