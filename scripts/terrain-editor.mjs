/* Local-only location editor with an explicit validated install action.
   The token and strict origin prevent other webpages from writing the registry. */
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {changeRegistry} from './import-terrain-scene.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const gameVersion=JSON.parse(await readFile(path.join(root,'scripts/game-version.json'),'utf8')).version;
if(!/^v\d+$/.test(gameVersion))throw Error('Invalid game version');
const port=Number(process.env.MANNA_EDITOR_PORT||5516);
const origin='http://127.0.0.1:'+port,token=randomBytes(32).toString('hex');
const run=promisify(execFile);
let busy=false;
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.svg':'image/svg+xml'};
const reply=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
const server=http.createServer(async(req,res)=>{
 if(req.headers.host!=='127.0.0.1:'+port)return reply(res,403,{error:'Use the local 127.0.0.1 editor URL.'});
 const url=new URL(req.url,origin);
 if(url.pathname==='/api/terrain/install'){
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-manna-editor']!==token||req.headers['content-type']!=='application/json')return reply(res,403,{error:'Open the local editor to install a scene.'});
  if(busy)return reply(res,409,{error:'A scene installation is already running.'});
  busy=true;let installed=false;
  try{
   let bytes=0;const chunks=[];
   for await(const chunk of req){bytes+=chunk.length;if(bytes>2000000)throw Error('Terrain export exceeds the expected size.');chunks.push(chunk);}
   const scene=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   // Same validator, conflict checks and atomic registry write as the CLI.
   const result=changeRegistry({command:'import',...(Array.isArray(scene)?{batch:scene}:{scene}),replace:true});
   installed=true;
   await run('npm',['run','build'],{cwd:root,maxBuffer:5*1024*1024});
   reply(res,200,{changes:result.changes,heightChanges:result.heightChanges,siteId:result.siteId});
  }catch(err){reply(res,400,{error:installed?'Registry saved, but build failed; run npm run build. '+err.message:err.message});}
  finally{busy=false;}return;
 }
 if(req.method!=='GET')return reply(res,405,{error:'Method not allowed'});
 const relative=url.pathname==='/'?'examples/location/index.html':decodeURIComponent(url.pathname.slice(1));
 // Serve only the location viewer and its known local dependencies.
 if(!/^examples\/location\/[a-zA-Z0-9_.-]+\.(html|js|json|css)$/.test(relative)&&!/^examples\/location\/stations\/(?:manifest\.json|catalog\.js|[0-9]{2}-[a-z0-9-]+\.json)$/.test(relative)&&!['v4/plugins/three.min.js',`${gameVersion}/js/journey-geography.js`,`${gameVersion}/js/location-terrain-scenes.js`,`${gameVersion}/js/terrain-scene.js`].includes(relative))return reply(res,404,{error:'Not found'});
 try{
  let file=await readFile(path.join(root,relative));
  if(relative==='examples/location/index.html'){
   file=Buffer.from(file.toString('utf8').replace('<head>','<head><meta name="manna-editor-token" content="'+token+'">'));
   // Root links are relative to the actual editor path.
   if(url.pathname==='/'){res.writeHead(302,{Location:'/examples/location/index.html'});res.end();return;}
  }
  res.writeHead(200,{'Content-Type':types[path.extname(relative)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(file);
 }catch{reply(res,404,{error:'File not found'});}
});
server.listen(port,'127.0.0.1',()=>console.log('Manna terrain editor: '+origin+'/examples/location/index.html'));
