/* Browser-only ZIP (stored entries, UTF-8 names, CRC-32). No CDN dependency.
   A single ZIP download avoids the browser's multiple-download permission. */
window.MannaTerrainExport=(()=>{
"use strict";
const encoder=new TextEncoder();
const table=Uint32Array.from({length:256},(_,i)=>{
 let c=i;for(let bit=0;bit<8;bit++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;
 return c>>>0;
});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function zip(entries){
 if(!Array.isArray(entries)||entries.length>65535)throw Error('Too many archive entries.');
 const locals=[],centers=[],seen=new Set();let offset=0,centerSize=0;
 for(const entry of entries){
  if(typeof entry.name!=='string'||!entry.name||entry.name.includes('/')||entry.name.includes('\\')||seen.has(entry.name))throw Error('Invalid or duplicate archive filename.');
  seen.add(entry.name);
  const name=encoder.encode(entry.name),data=typeof entry.contents==='string'?encoder.encode(entry.contents):entry.contents;
  if(!(data instanceof Uint8Array)||name.length>65535||data.length>0xffffffff)throw Error('Invalid archive entry.');
  const crc=crc32(data),local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);
  lv.setUint16(12,0x21,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);local.set(name,30);
  const center=new Uint8Array(46+name.length),cv=new DataView(center.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,0x21,true);
  cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);center.set(name,46);
  locals.push(local,data);centers.push(center);offset+=local.length+data.length;centerSize+=center.length;
 }
 if(offset+centerSize>0xffffffff)throw Error('Archive exceeds supported ZIP size.');
 const end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);
 ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);ev.setUint32(12,centerSize,true);ev.setUint32(16,offset,true);
 return new Blob([...locals,...centers,end],{type:'application/zip'});
}
return {zip,crc32};
})();
