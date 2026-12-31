export function setupReset(logo,modal,notice,house,introKey,ready){
 // Old private bookmarks may still contain the former activation fragment.
 if(location.hash.startsWith('#privat='))history.replaceState(null,'',location.pathname+location.search);
 try{localStorage.removeItem('Zimtzauber-Privat')}catch{}
 const duration=5000;
 const arc=logo.querySelector('.holdRing circle:last-child');
 const length=arc.getTotalLength();
 arc.style.strokeDasharray=String(length);
 let hold=null,suppress=false;
 function cancel(){
  if(!hold)return;
  if(performance.now()-hold.started>=350)suppress=true;
  clearTimeout(hold.timer);
  hold.progress.cancel();
  logo.classList.remove('holding');
  hold=null;
 }
 logo.style.touchAction='none';
 logo.style.webkitUserSelect='none';
 logo.style.userSelect='none';
 logo.style.webkitTouchCallout='none';
 logo.querySelector('img').draggable=false;
 logo.addEventListener('contextmenu',e=>e.preventDefault());
 logo.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!ready())return;
  cancel();suppress=false;
  logo.setPointerCapture(e.pointerId);
  logo.classList.add('holding');
  const progress=arc.animate([{strokeDashoffset:length+'px'},{strokeDashoffset:'0px'}],{duration,fill:'forwards'});
  hold={progress,started:performance.now(),id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   suppress=true;cancel();
   if(!ready()||document.hidden)return;
   modal('Zimtzauber zurücksetzen?', '<p>Das gespeicherte Haus in diesem Browser wird gelöscht. Das Tutorial erscheint wieder und der Ton erhält seine Standardwerte. Heruntergeladene Häuser bleiben erhalten.</p><div class="plateActions"><button id="keepHouse" autofocus>Abbrechen</button><button id="resetHouse">Zurücksetzen</button></div>');
   document.getElementById('keepHouse').onclick=()=>document.getElementById('dialog').close();
   document.getElementById('resetHouse').onclick=()=>{
    try{
     try{sessionStorage.removeItem(introKey)}catch{}
     for(const key of [house,introKey,'Zimtzauber-Ton'])localStorage.removeItem(key);
     location.reload();
    }catch{document.getElementById('dialog').close();notice('Speicherzugriff fehlgeschlagen.')}
   };
  },duration)};
 });
 logo.addEventListener('pointermove',e=>{
  if(hold&&e.pointerId===hold.id&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>14){suppress=true;cancel()}
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])logo.addEventListener(type,cancel);
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',cancel);
 // On touch, releasing over the newly opened dialog can send the synthetic
 // click to its backdrop. Consume only that gesture, never the next press.
 document.addEventListener('pointerdown',()=>{suppress=false},true);
 document.addEventListener('click',e=>{
  if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  suppress=false;
 },true);
}
