import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../js/game/27-audio-mixer.js',import.meta.url),'utf8');
const A=vm.runInNewContext(src.slice(0,src.indexOf('/* Classic game shell adapter.'))+'\nMannaAudioCore');
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture(){
  const media=[],timers=new Map();let hidden=false,narrating=false,now=0;
  const state={mode:'menu',started:false,muted:false,musicOn:true,sfxOn:true,trial:false,hour:10};
  class Fake{
    constructor(path){this.path=path;this.volume=0;this.paused=true;this.plays=0;this.currentTime=0;this.readyState=1;this.listeners={};media.push(this);}
    play(){this.paused=false;this.plays++;return Promise.resolve();}
    pause(){this.paused=true;}
    addEventListener(k,f){this.listeners[k]=f;}
  }
  const mixer=A.create({makeAudio:p=>new Fake(p),readState:()=>state,readHidden:()=>hidden,readNarrating:()=>narrating,clock:()=>now+=150,
    setTimer:f=>{const key=timers.size+1;timers.set(key,f);return key},clearTimer:k=>timers.delete(k)});
  const settle=async(n=15)=>{for(let i=0;i<n;i++){mixer.step(.12);await Promise.resolve()}};
  return {state,media,mixer,settle,hide:b=>{hidden=b;mixer.step(0,true)},narrate:b=>{narrating=b},timers};
}
test('preferences clamp independent levels and absence keeps defaults',()=>{
 assert.deepEqual(copy(A.normalize({music:-5,effects:600,ambience:null,narration:45})),{music:0,effects:100,ambience:35,narration:45});
});
test('no autoplay; trusted unlock starts menu and crossfades to ongoing camp track',async()=>{
 const f=fixture();f.mixer.step(.1);assert.equal(f.media.length,0);f.mixer.unlock();await f.settle();
 const menu=f.media.find(a=>a.path.endsWith('manna-theme.mp3'));assert.ok(menu&&!menu.paused&&menu.volume>0);
 const plays=menu.plays;await f.settle();assert.equal(menu.plays,plays);
 f.state.mode='playing';f.state.started=true;await f.settle(25);
 const desert=f.media.find(a=>a.path.endsWith('desert-day.mp3')),wind=f.media.find(a=>a.path.endsWith('desert-wind.mp3'));
 assert.ok(desert.volume>.1&&!desert.paused&&wind.volume>0);assert.ok(menu.paused);
 desert.currentTime=11;const n=desert.plays;f.state.mode='paused';await f.settle();assert.equal(desert.plays,n);assert.equal(desert.currentTime,11);
 f.state.mode='camp';await f.settle(25);assert.ok(f.media.find(a=>a.path.endsWith('camp-rest.mp3')).volume>0);assert.ok(desert.paused);
});
test('speech ducks existing tracks without restarting and independent ambience can be zero',async()=>{
 const f=fixture();f.state.mode='playing';f.state.started=true;f.mixer.unlock();await f.settle();
 const desert=f.media.find(a=>a.path.endsWith('desert-day.mp3')),wind=f.media.find(a=>a.path.endsWith('desert-wind.mp3')),before=desert.volume;
 f.narrate(true);await f.settle();assert.ok(desert.volume<before/2);assert.equal(desert.plays,1);
 f.mixer.set('ambience',0);assert.ok(wind.paused);f.mixer.set('narration',40);assert.equal(f.mixer.speechVolume(),.4);
});
test('master mute kills ongoing effects and tracks; hidden pauses and resume retains position',async()=>{
 const f=fixture();f.state.mode='playing';f.state.started=true;f.mixer.unlock();await f.settle();
 const desert=f.media.find(a=>a.path.endsWith('desert-day.mp3'));desert.currentTime=5;
 assert.ok(f.mixer.effect('water','water.mp3',.5));await Promise.resolve();const water=f.media.at(-1);assert.equal(water.currentTime,2.34);
 f.state.muted=true;f.mixer.step(0,true);assert.ok(water.paused&&desert.paused);assert.equal(f.mixer.speechVolume(),0);
 assert.equal(f.mixer.effect('click','click.wav'),false);
 f.state.muted=false;await f.settle();assert.ok(!desert.paused);assert.equal(desert.currentTime,5);
 f.hide(true);assert.ok(desert.paused);f.hide(false);await f.settle();assert.equal(desert.currentTime,5);
});
test('effects slider and music toggle are independent; active effects follow level changes',async()=>{
 const f=fixture();f.mixer.unlock();await f.settle();f.mixer.set('effects',50);f.state.musicOn=false;await f.settle(25);
 assert.ok(f.media[0].paused);assert.ok(f.mixer.effect('click','click.wav',.6));await Promise.resolve();
 const click=f.media.at(-1);assert.equal(click.volume,.3);f.mixer.set('effects',25);assert.equal(click.volume,.15);
 f.state.sfxOn=false;f.mixer.step(0,true);assert.ok(click.paused);
});

test('context selection covers all seven original loops and retains the paused cue',()=>{
 const s={mode:'playing',started:true,hour:5.5};
 assert.equal(A.selectCue(s,null),'dawn');s.hour=12;assert.equal(A.selectCue(s,null),'desert');s.hour=22;assert.equal(A.selectCue(s,null),'night');
 s.mode='event';assert.equal(A.selectCue(s,'night'),'sacred');s.mode='siege';assert.equal(A.selectCue(s,null),'danger');s.battleOver=true;assert.equal(A.selectCue(s,null),'camp');
 s.battleOver=false;s.mode='paused';assert.equal(A.selectCue(s,'sacred'),'sacred');s.mode='menu';assert.equal(A.selectCue(s,null),'menu');
});
test('event music follows music volume, ducks loop, never loops, and stops on mute',async()=>{
 const f=fixture();f.state.mode='playing';f.state.started=true;assert.equal(f.mixer.cue('victory'),false);f.mixer.unlock();await f.settle();
 const desert=f.media.find(a=>a.path.endsWith('desert-day.mp3'));const before=desert.volume;
 assert.ok(f.mixer.cue('victory'));await f.settle();const one=f.media.find(a=>a.path.endsWith('victory.mp3'));
 assert.equal(one.loop,false);assert.ok(one.volume>0&&desert.volume<before/2);
 one.listeners.ended();await f.settle();assert.ok(desert.volume>before*.8);
 assert.ok(f.mixer.cue('judgement'));const j=f.media.at(-1);f.state.muted=true;f.mixer.step(0,true);assert.ok(j.paused);
 assert.equal(f.mixer.cue('defeat'),false);f.state.muted=false;await f.settle();assert.ok(j.paused);
});
