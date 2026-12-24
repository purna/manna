import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {parse} from 'acorn';
const read=file=>readFileSync(new URL('../js/game/'+file,import.meta.url),'utf8');
function declaration(file,name){
 const src=read(file),n=parse(src,{ecmaVersion:'latest'}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);
 assert.ok(n,name);return src.slice(n.start,n.end);
}
function fixture(){
 const N=20,grid=v=>Array.from({length:N},()=>Array(N).fill(v));
 const ctx=createContext({N,ter:grid(0),gtype:grid(0),sinaiG:grid(0),dune:grid(-1),kind:grid(0),decor:[],woodNodes:[],rockNodes:[],inMap:(x,y)=>x>=0&&x<N&&y>=0&&y<N});
 ctx.K=(x,y)=>ctx.kind[x]?.[y]||0;
 for(const n of ['placementGroundSafe','nearestPlacementGround'])runInContext(declaration('03-world.js',n),ctx);
 runInContext(declaration('13-draw.js','grammar'),ctx);
 return ctx;
}
test('placement rejects water, shore overhang, cliff edges, and dunes across the complete footprint',()=>{
 const c=fixture();assert.equal(c.placementGroundSafe(10,10),true);
 c.gtype[11][10]=2;assert.equal(c.placementGroundSafe(10,10),false);assert.equal(c.placementGroundSafe(11,10),false);
 c.gtype[11][10]=0;c.ter[11][10]=3;assert.equal(c.placementGroundSafe(10,10),false);assert.equal(c.placementGroundSafe(11,10),false);
 c.ter[11][10]=0;c.dune[10][10]=0;assert.equal(c.placementGroundSafe(10,10),false);
 c.dune[10][10]=-1;c.sinaiG[10][11]=1;assert.equal(c.placementGroundSafe(10,10),false);
 assert.equal(c.placementGroundSafe(0,0),false);
 const spot=c.nearestPlacementGround(10,10,.65,(x,y)=>x<10);
 assert.ok(spot);assert.ok(c.placementGroundSafe(spot.x,spot.y));assert.ok(spot.x<10);
});
test('coastal camp grammar never places generated hearths or sheepfolds in water or on cliffs',()=>{
 const c=fixture();
 for(let x=0;x<20;x++)for(let y=0;y<20;y++){if(x>=12)c.gtype[x][y]=2;if(y<6)c.ter[x][y]=3;}
 const nodes=[{t:'tent',x:9,z:8},{t:'tent',x:10,z:8},{t:'tent',x:10,z:9},{t:'wall',x:9,z:9}];
 nodes.forEach(n=>c.kind[n.x][n.z]=1);
 c.grammar(nodes);
 const generated=nodes.filter(n=>['fire','fold'].includes(n.t));
 assert.ok(generated.some(n=>n.t==='fire'));
 for(const n of generated)assert.ok(c.placementGroundSafe(n.x,n.z,.7),JSON.stringify(n));
 // No dry spare tile means no decoration, never an unsafe fallback.
 for(let x=0;x<20;x++)for(let y=0;y<20;y++)c.gtype[x][y]=2;
 const stranded=[{t:'tent',x:9,z:8},{t:'tent',x:10,z:8}];c.grammar(stranded);
 assert.equal(stranded.length,2);
});
