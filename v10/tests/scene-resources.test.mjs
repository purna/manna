import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
const code=fs.readFileSync(new URL('../js/game/13-draw.js',import.meta.url),'utf8');
const context=vm.createContext({S3:new THREE.Scene()});
const api=vm.runInContext(code.slice(code.indexOf('const sharedSceneResources'),code.indexOf('const mats = {}'))+'\n({sharedSceneResource,trackTransientScene,releaseTransientScene,inLiveScene,S3})',context);
const countDispose=resource=>{let n=0;resource.addEventListener('dispose',()=>n++);return ()=>n};
test('rebuild disposal frees only group-owned geometry and materials once',()=>{
 const sharedGeo=api.sharedSceneResource(new THREE.BoxGeometry()),sharedMat=api.sharedSceneResource(new THREE.MeshBasicMaterial());
 const ownedGeo=new THREE.RingGeometry(),ownedMat=new THREE.MeshBasicMaterial(),extraMat=new THREE.MeshBasicMaterial();
 const cachedGeo=new THREE.BoxGeometry(),cachedMat=new THREE.MeshBasicMaterial();
 const counts=[sharedGeo,sharedMat,ownedGeo,ownedMat,extraMat,cachedGeo,cachedMat].map(countDispose);
 const root=new THREE.Group();
 root.add(new THREE.Mesh(sharedGeo,sharedMat),new THREE.Mesh(ownedGeo,[ownedMat,extraMat]),new THREE.Mesh(ownedGeo,ownedMat));
 api.trackTransientScene(root);
 // GLTF template clone arrives asynchronously; it is not group-owned.
 root.add(new THREE.Mesh(cachedGeo,cachedMat));
 api.releaseTransientScene(root);api.releaseTransientScene(root);
 assert.deepEqual(counts.map(n=>n()),[0,0,1,1,1,0,0]);
});
test('nested fire and smoke are detached when their entire parent leaves the scene',()=>{
 const parent=new THREE.Group(),fire=new THREE.Group(),smoke=new THREE.Object3D();
 parent.add(fire);fire.add(smoke);api.S3.add(parent);
 assert.equal(api.inLiveScene(smoke),true);
 api.S3.remove(parent);
 assert.equal(api.inLiveScene(fire),false);assert.equal(api.inLiveScene(smoke),false);
});
test('classic model loader uses the renderer’s exact Three.js revision',()=>{
 const c=vm.createContext({});
 vm.runInContext(fs.readFileSync(new URL('../plugins/three.min.js',import.meta.url),'utf8'),c);
 vm.runInContext(fs.readFileSync(new URL('../plugins/GLTFLoader-r128.js',import.meta.url),'utf8'),c);
 assert.equal(c.THREE.REVISION,'128');assert.equal(c.THREE.GLTFLoader.prototype instanceof c.THREE.Loader,true);
 assert.equal(typeof new c.THREE.GLTFLoader().loadAsync,'function');
 const src=fs.readFileSync(new URL('../js/building-models.js',import.meta.url),'utf8');
 assert.match(src,/window\.THREE/);assert.doesNotMatch(src,/from 'three/);
});
