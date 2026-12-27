/* The game's overview regions organise the full Numbers 33 terrain atlas.
   Newly catalogued editor camps do not alter game halt order or frame; 'shore' is the existing
   Pi-hahirot station alias. The labelled Nile, shores and dry crossing describe
   shared terrain, not separate scenes with invented coordinates. */
window.MannaLocationRegions=(()=>{
"use strict";
const regions={
  all:{title:'All regions',description:'Explore the complete catalogue of terrain scenes and export any of them to the game.'},
  egypt:{title:'Egypt',description:'Nile Delta: Rameses, Succoth and Etham form the opening part of the route.'},
  crossing:{title:'Red Sea Crossing',description:'Egyptian shore, dry crossing and far shore: edit Pi-hahirot (the game’s Red Sea Shore station) or Yam Suf (the sea-crossing scene). Both cover the shared coast.'},
  wilderness:{title:'Wilderness',description:'Explore the wilderness stations, camps, encounters and practice locations after the sea crossing.'}
};
function regionOf(site){
  if(['rameses','succoth','etham'].includes(site.id))return 'egypt';
  if(site.id==='pihahirot'||site.id==='yam-suf'||site.anchor==='shore')return 'crossing';
  return 'wilderness';
}
function label(site){
  if(site.id==='pihahirot')return '4 · Pi-hahirot · Red Sea Shore approach';
  if(site.id==='yam-suf')return 'Dry crossing & far shore · Yam Suf';
  return site.atlasOrder ? site.atlasOrder+' · '+site.name : site.name;
}
function find(sites,id){return sites.find(s=>s.id===(id==='shore'?'pihahirot':id))||null;}
function list(sites,region='all',kind='all'){
  // Display the canonical Numbers 33 order, then supplemental camps and
  // non-camp scenes, without reordering the persisted source identities.
  const rank=s=>Number.isInteger(s.atlasOrder)?s.atlasOrder:!s.kind?100:200;
  return sites.filter(s=>(region==='all'||regionOf(s)===region)&&(kind==='all'||kind==='station'&&Number.isInteger(s.atlasOrder)||(s.kind||'camp')===kind))
    .sort((a,b)=>rank(a)-rank(b));
}
return Object.freeze({regions,regionOf,label,find,list});
})();
