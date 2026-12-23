/* One-time exporter for editable Manna map illustrations.
   Never run as part of the build: preserve the artist's SVG changes. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),game=path.join(root,JSON.parse(fs.readFileSync(path.join(root,'scripts/game-version.json'),'utf8')).version),dir=path.join(game,'assets/maps');
const src=fs.readFileSync(path.join(game,'js/game/15-hud.js'),'utf8');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('Map renderer changed: '+a);return src.slice(i,j);};
const filenames=['journey-overview.svg','egypt.svg','red-sea-crossing.svg','wilderness.svg'];
if(!process.argv.includes('--force')&&filenames.some(f=>fs.existsSync(path.join(dir,f))))throw Error('Map SVG artwork already exists. Use --force only to deliberately replace existing artist edits.');
fs.mkdirSync(dir,{recursive:true});
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const num=v=>Number(v.toFixed(4));
function colour(value,key){
 if(typeof value==='object')return `${key}="url(#${value.id})"`;
 const rgba=String(value).match(/^rgba\(([^,]+),([^,]+),([^,]+),([^,]+)\)$/);
 return rgba?`${key}="rgb(${rgba[1]},${rgba[2]},${rgba[3]})" ${key}-opacity="${rgba[4]}"`:`${key}="${esc(value)}"`;
}
class SVGCanvas{
 constructor(){this.paths=[];this.defs=[];this.stack=[];this.state={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,lineCap:'butt',lineJoin:'miter',transform:[],dash:[]};this.path='';}
 save(){this.stack.push({...this.state,transform:[...this.state.transform],dash:[...this.state.dash]});}
 restore(){this.state=this.stack.pop();}
 translate(x,y){this.state.transform.push(`translate(${num(x)} ${num(y)})`)}
 scale(x,y){this.state.transform.push(`scale(${num(x)} ${num(y)})`)}
 beginPath(){this.path=''}
 moveTo(x,y){this.path+=`M ${num(x)} ${num(y)} `}
 lineTo(x,y){this.path+=`L ${num(x)} ${num(y)} `}
 quadraticCurveTo(a,b,c,d){this.path+=`Q ${num(a)} ${num(b)} ${num(c)} ${num(d)} `}
 closePath(){this.path+='Z '}
 arc(x,y,r,a,b){this.ellipse(x,y,r,r,0,a,b)}
 ellipse(x,y,rx,ry,rot,a,b){
  // The underlying atlas glyphs use whole ellipses, with no partial arcs.
  if(Math.abs(b-a)>6.2){this.moveTo(x+rx,y);this.path+=`A ${num(rx)} ${num(ry)} 0 1 0 ${num(x-rx)} ${num(y)} A ${num(rx)} ${num(ry)} 0 1 0 ${num(x+rx)} ${num(y)} `;this.closePath();}
  else{this.moveTo(x+rx*Math.cos(a),y+ry*Math.sin(a));this.path+=`A ${num(rx)} ${num(ry)} ${num(rot)} ${b-a>Math.PI?1:0} 1 ${num(x+rx*Math.cos(b))} ${num(y+ry*Math.sin(b))} `;}
 }
 setLineDash(a){this.state.dash=[...a]}
 createRadialGradient(x0,y0,r0,x1,y1,r1){
  const g={id:'wash-'+(this.defs.length+1),x0,y0,r0,x1,y1,r1,stops:[],addColorStop(offset,c){this.stops.push({offset,c});}};
  this.defs.push(g);return g;
 }
 style(fill){
  const s=this.state,tx=s.transform.length?` transform="${s.transform.join(' ')}"`:'';
  return (fill?colour(s.fillStyle,'fill')+' stroke="none"':'fill="none" '+colour(s.strokeStyle,'stroke')+` stroke-width="${num(s.lineWidth)}" stroke-linecap="${s.lineCap}" stroke-linejoin="${s.lineJoin}"`+(s.dash.length?` stroke-dasharray="${s.dash.map(num).join(' ')}"`:''))+tx;
 }
 add(el,fill){const s=this.state,kind=fill&&typeof s.fillStyle==='object'?'Land washes':s.transform.length?'Line-art illustrations':'Coastlines and fields';this.paths.push({kind,el});}
 fill(){if(this.path)this.add(`<path d="${this.path.trim()}" ${this.style(true)}/>`,true);}
 stroke(){if(this.path)this.add(`<path d="${this.path.trim()}" ${this.style(false)}/>`,false);}
 fillRect(x,y,w,h){this.add(`<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" ${this.style(true)}/>`,true)}
 strokeRect(x,y,w,h){this.add(`<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" ${this.style(false)}/>`,false)}
 toSVG(title,w,h){
  const stops=this.defs.map(g=>`    <radialGradient id="${g.id}" gradientUnits="userSpaceOnUse" cx="${g.x1}" cy="${g.y1}" r="${g.r1}">\n${g.stops.map(s=>`      <stop offset="${num((g.r0+(g.r1-g.r0)*s.offset)/g.r1)}" ${colour(s.c,'stop-color').replaceAll('stop-color-opacity','stop-opacity')}/>`).join('\n')}\n    </radialGradient>`).join('\n');
  let layers='',last='',n=0;for(const p of this.paths){
   if(p.kind!==last){if(last)layers+='  </g>\n';last=p.kind;layers+=`  <g id="layer-${++n}" inkscape:groupmode="layer" inkscape:label="${esc(last)}">\n`;}
   layers+='    '+p.el+'\n';
  }if(last)layers+='  </g>\n';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">\n  <title>${esc(title)}</title>\n  <desc>Editable schematic base artwork. The game draws translated labels, route markers and compass on top.</desc>\n  <defs>\n${stops}\n  </defs>\n${layers}</svg>\n`;
 }
}
for(const k of ['fillStyle','strokeStyle','lineWidth','lineCap','lineJoin'])Object.defineProperty(SVGCanvas.prototype,k,{get(){return this.state[k]},set(v){this.state[k]=v}});
const ctx=vm.createContext({window:{},t:x=>x,MAP_REGIONS:{egypt:{name:'Egypt'},crossing:{name:'Red Sea Crossing'},wilderness:{name:'Wilderness'}},mapHotspots:[],mapRouteMode:'midian'});
vm.runInContext(part('function isoHash(a,b){','function isoVisitText(d){')+part('const CARTO_WASH = {','const ATLAS_LEGENDS =')+part('const MAP_ART_FILES=','\nfunction renderMapNavigation'),ctx);
for(const [region,name,title] of [['overview','journey-overview.svg','Journey overview'],['egypt','egypt.svg','Egypt — Nile Delta'],['crossing','red-sea-crossing.svg','Red Sea crossing']]){
 const canvas=new SVGCanvas();ctx.canvas=canvas;ctx.mapRegion=region;vm.runInContext('drawAtlas(canvas,900,900,true)',ctx);
 fs.writeFileSync(path.join(dir,name),canvas.toSVG(title,900,900));
}
const map=JSON.parse(fs.readFileSync(path.join(game,'js/location-map.json'),'utf8')),n=map.world.cells,cell=map.world.cellTiles,span=n*cell;
ctx.map=map;const colours=vm.runInContext('map.grid.map((row,z)=>[...row].map((code,x)=>shadeMix(CARTO_WASH[code]||CARTO_WASH.D,(isoHash(x,z)-.5)*.07)))',ctx);
let svg=`<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="2160" height="2160" viewBox="0 0 ${span} ${span}">\n  <title>Wilderness and camp atlas</title>\n  <desc>Shared editable absolute terrain artwork, 108 by 108 cells. North is up; one cell is 100 metres. Camp, station, foe and route markers are live game overlays.</desc>\n  <g id="terrain-washes" inkscape:groupmode="layer" inkscape:label="Terrain washes" shape-rendering="crispEdges">\n`;
for(let z=0;z<n;z++)for(let x=0;x<n;x++)svg+=`    <rect id="cell-${x}-${z}" data-biome="${map.grid[z][x]}" x="${x*cell}" y="${z*cell}" width="${cell}" height="${cell}" fill="${colours[z][x]}"/>\n`;
svg+='  </g>\n  <g id="custom-illustrations" inkscape:groupmode="layer" inkscape:label="Custom illustrations"><!-- Add artwork in this layer. --></g>\n</svg>\n';
fs.writeFileSync(path.join(dir,'wilderness.svg'),svg);
console.log('Created editable map artwork:',filenames.join(', '));
