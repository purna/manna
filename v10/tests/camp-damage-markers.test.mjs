import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/game/14-entities.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function campDamageMarkers()'),source.indexOf('function drawLabels()'));
test('damage reporting counts outstanding sites, while the scene has no overlaid damage markers',()=>{
 const pending=[{x:20,y:20,kind:'destroyed'},{x:21,y:20,kind:'damaged'}];
 const state={inspectRaidDamage:true,lastRaidReceipt:{damage:{camp:{x:20,y:20},markers:[{x:20,y:20,kind:'destroyed'},{x:25,y:25,kind:'destroyed'}]}}};
 const c=vm.createContext({state,CAMP:{x:20,y:20},campRepairMarkers:()=>pending});
 vm.runInContext(code,c);
 assert.equal(c.campDamageMarkers().length,2);
 assert.doesNotMatch(source,/drawCampDamageMarkers|clusterCampDamage/);
 const draw=fs.readFileSync(new URL('../js/game/13-draw.js',import.meta.url),'utf8');
 assert.match(draw,/buildCampDamagePiece\(site\)/);
 assert.match(draw,/campDamageState=ruin\?'destroyed':'damaged'/);
});
