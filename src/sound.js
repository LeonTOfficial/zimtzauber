import {profiles,impact,readContacts,takes} from './treats.js';
import contacts from './media/audio/deko.wav';
import stern from './media/audio/stern.mp3';
import ofen from './media/audio/ofen.mp3';
import fire from './media/audio/fire.mp3';
import wood from './media/audio/wood.mp3';
import cream from './media/audio/cream.mp3';
import cut from './media/audio/cut.mp3';
import click from './media/audio/click.mp3';
import done from './media/audio/done.mp3';
import camera from './media/audio/camera.mp3';

const clips={wood,cream,cut,click,done,camera,stern,ofen,fire};
const titles=['Sternenfenster','Am warmen Ofen'];
const settings={music:38,effects:66,fire:27,musicOn:true,effectsOn:true,fireOn:false};
const key='Zimtzauber-Ton',get=id=>document.getElementById(id);
try{
 const saved=JSON.parse(localStorage.getItem(key));
 for(const k in settings){
  const n=saved?.[k];
  if(typeof settings[k]===typeof n&&(typeof n==='boolean'||Number.isFinite(n)&&n>=0&&n<=100))settings[k]=n;
 }
}catch{}
const buses={},buffers={},recent={};
let ctx,index=0,song,fireplace;
const variants=new Map();
let bank,lastDecoration=-Infinity;
function buffer(name,take){
 if(!Object.hasOwn(profiles,name))return buffers[name]??=ctx.decodeAudioData(clips[name].slice().buffer);
 const key=name+'-'+take;
 if(!buffers[key]){
  bank??=readContacts(contacts);
  const data=impact(name,ctx.sampleRate,bank,take);
  const clip=ctx.createBuffer(1,data.length,ctx.sampleRate);
  clip.getChannelData(0).set(data);
  buffers[key]=Promise.resolve(clip);
 }
 return buffers[key];
}
function play(name,bus,level=1,rate=1,loop=false,take=0,pan=0){
 const src=ctx.createBufferSource(),gain=ctx.createGain();
 src.loop=loop;src.playbackRate.value=rate;gain.gain.value=level;
 src.connect(gain);
 if(pan&&ctx.createStereoPanner){
  const panner=ctx.createStereoPanner();panner.pan.value=pan;
  gain.connect(panner).connect(buses[bus]);
 }else gain.connect(buses[bus]);
 const voice={stop(){voice.cancel=true;src.onended=null;if(voice.started)src.stop()}};
 buffer(name,take).then(data=>{
  if(voice.cancel)return;
  src.buffer=data;src.start();voice.started=true;
 }).catch(()=>{if(get('songName'))get('songName').textContent='Audio konnte nicht geladen werden.'});
 voice.source=src;return voice;
}
function next(){
 song?.stop();song=null;index=1-index;mix();
}
function mix(){
 const on=k=>settings[k+'On']&&settings[k]>0;
 get('sound').dataset.silent=!Object.keys(settings).some(k=>on(k));
 if(!ctx)return;
 for(const k in buses)buses[k].gain.setTargetAtTime(on(k)?settings[k]/100:0,ctx.currentTime,.018);
 if(on('music')&&!song){
  song=play(index?'ofen':'stern','music');
  song.source.onended=next;
 }else if(!on('music')&&song){song.stop();song=null}
 if(on('fire')&&!fireplace)fireplace=play('fire','fire',1,1,true);
 else if(!on('fire')&&fireplace){fireplace.stop();fireplace=null}
 if(get('songName'))get('songName').textContent=on('music')?titles[index]:'Musik aus';
}
function unlock(){
 if(!ctx){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{ctx=new Audio()}catch{return}
  for(const name of ['music','effects','fire']){
   const bus=buses[name]=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
  }
  mix();
 }
 if(ctx.state!=='running')ctx.resume().catch(()=>{});
}
export function sound(name,pan=0){
 if(!ctx||!settings.effectsOn||!settings.effects||document.hidden)return;
 const now=performance.now();
 if(now-(recent[name]??-Infinity)<(name==='cream'?495:name==='snap'?175:name==='cut'?640:name==='sprinkles'?155:65))return;
 recent[name]=now;
 const variation=.92+Math.random()*.09;
 if(Object.hasOwn(profiles,name)){
  // Never play the same take twice in succession. Keep rapid rows of
  // sweets a little quieter and the stereo image close to the centre.
  const prev=variants.get(name);
  const take=prev==null?Math.floor(Math.random()*takes):(prev+1+Math.floor(Math.random()*(takes-1)))%takes;
  variants.set(name,take);
  const level=.76+.24*Math.min(1,(now-lastDecoration)/270);
  lastDecoration=now;
  play(name,'effects',level,.976+Math.random()*.048,false,take,Math.max(-1,Math.min(1,pan))*.26);
 }
 else if(name==='snap')play('click','effects',.54,.73);
 else if(name==='click')play(name,'effects',.78,.85+Math.random()*.23);
 else play(name,'effects',({done:.52,cut:1.55,wood:1.85})[name]??1,['done','camera'].includes(name)?1:variation);
}
export function setupSound(modal,range,setRange,ic){
 for(const event of ['pointerdown','pointerup','keydown','click'])document.addEventListener(event,unlock,true);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)ctx?.suspend().catch(()=>{});else unlock();
 });
 // Start immediately when autoplay is allowed. A suspended context resumes on input.
 if(!document.hidden)unlock();
 mix();
 get('sound').onclick=()=>{
  const rows=[['music','Weihnachtsmusik'],['effects','Geräusche'],['fire','Kaminfeuer']];
  modal('Musik & Ton','<div class="soundRows">'+rows.map(([k,label])=>
   '<div class="soundRow">'+range('vol-'+k,label,settings[k],0,100,1,' %')+
   '<button role="switch" aria-label="'+label+'" id="on-'+k+'"></button></div>').join('')+
   '<div class="nowPlaying">'+ic('music',19)+'<span id="songName"></span><button id="nextSong" class="mini">Nächstes Lied '+ic('next',16)+'</button></div></div>');
  const sync=()=>{
   for(const [k] of rows){
    get('on-'+k).setAttribute('aria-checked',settings[k+'On']);
    get('vol-'+k).closest('.soundRow').classList.toggle('muted',!settings[k+'On']);
   }
   mix();
   if(!ctx)get('songName').textContent='Audio nicht verfügbar';
   try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
  };
  for(const [k] of rows){
   const slider=get('vol-'+k);
   slider.oninput=e=>{settings[k]=setRange(e);settings[k+'On']=settings[k]>0;sync()};
   slider.onchange=()=>{if(k==='effects')sound('lentil')};
   get('on-'+k).onclick=()=>{
    settings[k+'On']=!settings[k+'On'];
    if(settings[k+'On']&&!settings[k]){slider.value=35;settings[k]=setRange({target:slider})}
    sync();if(k==='effects')sound('lentil');
   };
  }
  get('nextSong').onclick=()=>{
   if(!settings.music||!settings.musicOn)get('on-music').click();
   next();
  };
  sync();
 };
}
