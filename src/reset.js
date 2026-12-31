// Only the fingerprint is public. The activation fragment never goes to Pages.
const fingerprint='e6b6eb64fbad26e1d3d28922218dec0e78191ec75d00abc986bd29599726c7c6';
const storage='Zimtzauber-Privat';
export async function setupReset(logo,modal,notice,house,ready){
 const prefix='#privat=';
 const activate=location.hash.startsWith(prefix);
 let token=activate?location.hash.slice(prefix.length):'';
 if(activate)history.replaceState(null,'',location.pathname+location.search);
 try{
  token ||= localStorage.getItem(storage);
  if(!token||!crypto.subtle)return;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  if(Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')!==fingerprint)return;
  if(activate){
   localStorage.setItem(storage,token);
   notice('Privater Reset aktiviert · Hauslogo 5 Sekunden halten',4500);
  }
 }catch{if(activate)notice('Freischaltung konnte nicht gespeichert werden.');return}
 let hold=null,suppress=false;
 function cancel(){
  clearTimeout(hold?.timer);hold=null;
 }
 logo.style.touchAction='none';
 logo.style.webkitTouchCallout='none';
 logo.querySelector('img').draggable=false;
 logo.addEventListener('contextmenu',e=>e.preventDefault());
 logo.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!ready())return;
  cancel();suppress=false;
  logo.setPointerCapture(e.pointerId);
  hold={id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   suppress=true;cancel();
   if(!ready()||document.hidden)return;
   modal('Zimtzauber zurücksetzen?', '<p>Das gespeicherte Haus in diesem Browser wird gelöscht. Das Tutorial erscheint wieder und der Ton erhält seine Standardwerte. Heruntergeladene Häuser bleiben erhalten.</p><div class="plateActions"><button id="keepHouse" autofocus>Abbrechen</button><button id="resetHouse">Zurücksetzen</button></div>');
   document.getElementById('keepHouse').onclick=()=>document.getElementById('dialog').close();
   document.getElementById('resetHouse').onclick=()=>{
    try{
     for(const key of [house,'Zimtzauber-Einstieg','Zimtzauber-Ton'])localStorage.removeItem(key);
     location.reload();
    }catch{document.getElementById('dialog').close();notice('Speicherzugriff fehlgeschlagen.')}
   };
  },5000)};
 });
 logo.addEventListener('pointermove',e=>{
  if(hold&&e.pointerId===hold.id&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>14){suppress=true;cancel()}
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])logo.addEventListener(type,cancel);
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',cancel);
 logo.addEventListener('click',e=>{
  if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  suppress=false;
 },true);
}
