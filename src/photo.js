import emblem from '../logo.svg';
import {makeLink} from './houseLink.js';
const mark=new Image(120,120);
mark.src=emblem;
async function postcard(source){
 const sheet=document.createElement('canvas'),w=sheet.width=source.width,h=sheet.height=source.height;
 const g=sheet.getContext('2d');
 g.drawImage(source,0,0);
 const scale=Math.min(w/1080,h/870);
 g.translate(w-481*scale,h-119*scale);g.scale(scale,scale);
 g.fillStyle='rgba(255,250,238,.93)';
 g.beginPath();g.roundRect(0,0,456,94,27);g.fill();
 g.drawImage(mark,15,12,70,70);
 g.fillStyle='#135442';g.font='700 36px Fraunces,serif';g.fillText('Zimtzauber',98,43);
 g.font='800 20px Nunito,sans-serif';g.fillStyle='#70432e';
 g.fillText('leontofficial.github.io/zimtzauber',99,73,340);
 const blob=await new Promise(resolve=>sheet.toBlob(resolve,'image/png'));
 if(!blob)throw Error('PNG');
 return new File([blob],'Zimtzauber.png',{type:'image/png'});
}
import {sound} from './sound.js';
import room from '../backstube.webp';
import {ic} from './icons.js';
const get=id=>document.getElementById(id);
const background=new Image();
background.src=room;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function dimensions(format,stage,mobile){
 const [x,y]=format||[stage.clientWidth,stage.clientHeight];
 const scale=Math.min(3000/Math.max(x,y),Math.sqrt((mobile?3100000:5530000)/(x*y)));
 return format?[x*Math.floor(scale),y*Math.floor(scale)]:[Math.round(x*scale),Math.round(y*scale)];
}
const tool=(id,icon,label)=>'<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+ic(icon,17)+'</button>';
export function openPhoto(studio,night,modal,paint,download,notice,state,linkModel){
 studio.clearPreview();
 const formats=[null,[1,1],[4,5],[9,16]];
 const choices=formats.map((ratio,i)=>'<button data-format="'+i+'" aria-pressed="'+(i===0)+'">'+
  (ratio?'<i aria-hidden="true" style="--ratio:'+ratio.join('/')+'"></i>'+ratio.join(':'):'Original')+'</button>').join('');
 const sharing=!!(navigator.share&&navigator.canShare&&window.File);
 modal('Dein Foto','<div id="photoFrame"><canvas id="photoPreview" tabindex="0" aria-label="Fotoansicht. Ziehen oder Pfeiltasten zum Drehen, Mausrad zum Zoomen."></canvas>'+
  '<div class="cameraBar"><div>'+tool('photoOrbit','spin','Drehen')+tool('photoPan','hand','Verschieben')+'</div><span id="photoTip">Ziehen zum Drehen</span><div>'+tool('photoOut','minus','Verkleinern')+tool('photoIn','plus','Vergrößern')+tool('photoHome','reset','Ansicht zurücksetzen')+'</div></div>'+
  '<div class="segments" role="group" aria-label="Bildformat">'+choices+'</div><p id="photoError" role="status" hidden></p>'+
  '<div class="photoActions"><button id="savePhoto" class="pill primary" disabled>'+ic('download',18)+'Foto speichern</button>'+
  '<button id="sharePhoto" class="pill" disabled>'+ic('share',18)+'Teilen</button></div><small class="shareHint">Als 3D-Haus oder Foto mit Hauslogo teilen</small></div>');
 const preview=get('photoPreview'),popup=get('dialog'),save=get('savePhoto'),share=get('sharePhoto'),error=get('photoError');
 const world=get('world'),stage=get('stage'),ctx=preview.getContext('2d');
 const orientation=()=>({yaw:studio.yaw,elev:studio.elev,zoom:studio.zoom,pan:studio.pan.clone()});
 const initial=orientation();let pose=orientation(),panMode=false;
 // Freeze the editor behind the dialog, while the same WebGL renderer provides
 // a responsive smaller live view and a full resolution frame at rest.
 const still=document.createElement('canvas');
 still.id='photoBehind';still.width=world.width;still.height=world.height;
 studio.render();still.getContext('2d').drawImage(world,0,0);
 world.after(still);world.style.opacity=0;
 let current=0,file,card,task,delay,index=0,ended=false,span=studio.span;
 const fail=t=>{error.textContent=t;error.hidden=false};
 const update=async (id,draft)=>{
  try{
   if(!background.complete||!background.naturalWidth)await background.decode();
   if(id!==current||ended)return;
   const [w,h]=dimensions(formats[index],stage,studio.mobile);
   const ratio=draft?Math.min(1,850/Math.max(w,h)):1;
   const W=Math.round(w*ratio),H=Math.round(h*ratio);
   if(preview.width!==W||preview.height!==H){preview.width=W;preview.height=H}
   const iw=background.naturalWidth,ih=background.naturalHeight,k=Math.max(W/iw,H/ih);
   if(night)ctx.filter='brightness(.57) saturate(.8) sepia(.24) hue-rotate(-19deg)';
   ctx.drawImage(background,(W-k*iw)/2,(H-k*ih)/2,iw*k,ih*k);ctx.filter='none';
   Object.assign(studio,pose);
   try{
    studio.view(w,h,ratio);span=studio.span;studio.render(draft);ctx.drawImage(world,0,0);
   }finally{Object.assign(studio,initial)}
   if(draft)return;
   const png=await new Promise(resolve=>preview.toBlob(resolve,'image/png'));
   if(id!==current||ended)return;
   if(!png)throw Error('PNG');
   file=png;save.disabled=false;
   await mark.decode();
   if(id!==current||ended)return;
   const decorated=await postcard(preview);
   if(id!==current||ended)return;
   card=decorated;share.disabled=false;
  }catch{if(id===current&&!ended)fail(save.disabled?'Das Foto ließ sich nicht erstellen. Wähle ein anderes Format.':'Nur das Original ist verfügbar.')}
 };
 const points=new Map();
 function schedule(draft=false){
  if(ended)return;
  clearTimeout(delay);cancelAnimationFrame(task);
  const id=++current;share.disabled=save.disabled=true;error.hidden=true;
  task=requestAnimationFrame(()=>update(id,draft));
  if(draft&&!points.size)delay=setTimeout(()=>schedule(),160);
 }
 const zoom=factor=>{pose.zoom=clamp(pose.zoom*factor,.48,4.2);schedule(true)};
 const choose=pan=>{
  panMode=pan;
  get('photoPan').setAttribute('aria-pressed',String(pan));
  get('photoOrbit').setAttribute('aria-pressed',String(!pan));
  get('photoTip').textContent=pan?'Ziehen zum Verschieben':'Ziehen zum Drehen';
  preview.classList.toggle('panning',pan);
 };
 get('photoPan').onclick=()=>choose(true);get('photoOrbit').onclick=()=>choose(false);choose(false);
 get('photoHome').onclick=()=>{pose={...initial,pan:initial.pan.clone()};choose(false);schedule()};
 get('photoOut').onclick=()=>zoom(1/1.16);get('photoIn').onclick=()=>zoom(1.16);
 function move(dx,dy,pan){
  if(pan){
   const k=span/preview.clientHeight,c=studio.camera;
   pose.pan.addScaledVector(c.position.clone().set(1,0,0).applyQuaternion(c.quaternion),-dx*k)
    .addScaledVector(c.position.clone().set(0,1,0).applyQuaternion(c.quaternion),dy*k).clampLength(0,5);
  }else{
   pose.yaw-=dx*.012;pose.elev=clamp(pose.elev+dy*.009,.06,1.49);
  }
  schedule(true);
 }
 const distance=()=>{const [a,b]=points.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 preview.oncontextmenu=e=>e.preventDefault();
 preview.onpointerdown=e=>{
  preview.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
 };
 preview.onpointermove=e=>{
  const last=points.get(e.pointerId);if(!last)return;
  const before=points.size===2?distance():0;
  const dx=e.clientX-last.x,dy=e.clientY-last.y;
  last.x=e.clientX;last.y=e.clientY;
  if(before){zoom(distance()/before);move(dx/2,dy/2,true)}
  else if(points.size===1)move(dx,dy,panMode||e.shiftKey||e.buttons===2);
 };
 preview.onpointerup=preview.onpointercancel=preview.onlostpointercapture=e=>{
  if(points.delete(e.pointerId)&&!points.size)schedule();
 };
 preview.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.002))};
 preview.onkeydown=e=>{
  if(e.key.startsWith('Arrow')){
   e.preventDefault();move(e.key==='ArrowRight'?-13:e.key==='ArrowLeft'?13:0,e.key==='ArrowUp'?10:e.key==='ArrowDown'?-10:0,panMode);
  }else if(e.key==='+'||e.key==='=')zoom(1.14);
  else if(e.key==='-')zoom(1/1.14);
  else if(e.key==='0')get('photoHome').click();
 };
 for(const b of popup.querySelectorAll('[data-format]'))b.onclick=()=>{
  index=Number(b.dataset.format);
  for(const btn of popup.querySelectorAll('[data-format]'))btn.setAttribute('aria-pressed',btn===b);
  schedule();
 };
 save.onclick=()=>{
  sound('camera');download(file,'.png');notice('Foto erstellt · '+preview.width+' × '+preview.height+' px');popup.close();
 };
 const options=document.createElement('section');
 options.id='shareOptions';options.hidden=true;
 options.innerHTML='<button id="backToPhoto">'+ic('previous',17)+'Zurück zum Foto</button>'+
  '<label for="greeting">Dein Gruß</label><textarea rows="3" maxlength="240" id="greeting">Schau dir mein Lebkuchenhaus in 3D an und bau dir auch eins! 🍪</textarea>'+
  '<button class="pill primary" id="sendHouse" disabled>'+ic('share',18)+'Gruß & Hauslink teilen</button>'+
  '<small id="linkInfo" role="status">Hauslink wird vorbereitet …</small>'+
  '<button class="pill" id="copyHouse" disabled>'+ic('copy',17)+'Text & Link kopieren</button>'+
  '<button class="pill" id="sendPicture">'+ic('camera',18)+'Foto teilen</button>'+
  '<small>Das Foto zeigt deine Ansicht mit Hauslogo.</small><textarea id="manualCopy" aria-label="Text zum Kopieren" readonly hidden></textarea>';
 get('photoFrame').after(options);
 const frame=get('photoFrame'),info=get('linkInfo'),send=get('sendHouse'),copy=get('copyHouse');
 const heading=get('modalHeading');
 let url='',request=0;
 const message=()=>[get('greeting').value.trim(),url].filter(Boolean).join('\n');
 const copyText=async()=>{
  const text=message();
  try{
   await navigator.clipboard.writeText(text);
   info.textContent='Gruß und Hauslink kopiert.';
  }catch{
   const box=get('manualCopy');
   box.value=text;box.hidden=false;box.select();
   info.textContent='Markierten Text kopieren und in die Nachricht einfügen.';
  }
 };
 share.onclick=async()=>{
  const token=++request;
  frame.hidden=true;options.hidden=false;heading.textContent='Dein Haus teilen';
  get('manualCopy').hidden=true;
  url='';send.disabled=copy.disabled=true;
  send.hidden=!navigator.share;copy.hidden=!send.hidden;
  copy.classList.toggle('primary',send.hidden);
  info.textContent='Hauslink wird vorbereitet …';
  get('backToPhoto').focus();
  try{
   const result=await makeLink(state,pose,linkModel);
   if(token!==request||ended)return;
   url=result;send.disabled=copy.disabled=false;
   info.textContent='Wer den Link hat, kann dein Haus in 3D drehen.';
  }catch{
   if(token!==request||ended)return;
   info.textContent=state.cfg.step>=0?'Nach dem letzten Bauschritt kannst du auch den 3D-Link teilen.':'Für dieses Haus ist kein 3D-Link verfügbar. Teile es als Foto.';
  }
 };
 get('backToPhoto').onclick=()=>{
  request++;frame.hidden=false;options.hidden=true;heading.textContent='Dein Foto';share.focus();
 };
 copy.onclick=copyText;
 send.onclick=async()=>{
  if(!url)return;
  try{
   // Some share targets drop the greeting when the URL is a separate field.
   await navigator.share({text:message()});
  }catch(e){if(e.name!=='AbortError'){copy.hidden=false;info.textContent='Teilen nicht möglich. Du kannst die Nachricht kopieren.'}}
 };
 get('sendPicture').onclick=async()=>{
  if(!card)return;
  sound('camera');
  // File only. Several share targets discard the attachment when given a URL.
  try{
   if(sharing&&navigator.canShare({files:[card]})){
    await navigator.share({files:[card]});return;
   }
  }catch(e){if(e.name==='AbortError')return}
  download(card,'.png');
  info.textContent='Dein Hausfoto wurde als PNG gespeichert.';
 };
 const resize=()=>schedule();
 window.addEventListener('resize',resize);
 popup.addEventListener('close',()=>{
  ended=true;++current;cancelAnimationFrame(task);clearTimeout(delay);file=card=null;points.clear();
  window.removeEventListener('resize',resize);
  preview.width=preview.height=1;
  preview.parentElement?.remove();
  Object.assign(studio,initial);still.remove();world.style.opacity='';paint();
 },{once:true});
 schedule();
}
