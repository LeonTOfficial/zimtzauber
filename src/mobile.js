const get=id=>document.getElementById(id);
export const small=()=>matchMedia('(max-width:760px)').matches;
export function setupShelf(){
 const tray=document.querySelector('aside'),bar=get('trayBar'),nav=tray.querySelector('nav');
 let drag,userHeight,skipClick=false;
 function limits(){
  const h=tray.parentElement.clientHeight;
  return [bar.offsetHeight+nav.offsetHeight+parseFloat(getComputedStyle(tray).paddingBottom),Math.max(108,h-Math.min(245,h*.5))];
 }
 function resize(value){
  const [min,max]=limits();
  userHeight=Math.max(min,Math.min(max,value));
  tray.parentElement.style.setProperty('--customHeight',userHeight+'px');
  bar.setAttribute('aria-expanded',userHeight>min+10);
 }
 function expand(){
  if(!small()||document.body.classList.contains('intro'))return;
  if(tray.offsetHeight<limits()[0]+90)resize(Math.max(280,innerHeight*.39));
 }
 for(const target of [bar,nav]){
  target.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary||!small())return;
   skipClick=false;drag={id:e.pointerId,y:e.clientY,h:tray.offsetHeight};
   e.target.setPointerCapture(e.pointerId);
  });
  target.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const delta=drag.y-e.clientY;
   if(!skipClick&&Math.abs(delta)<5)return;
   skipClick=true;resize(drag.h+delta);
  });
  const end=e=>{
   if(drag?.id!==e.pointerId)return;
   if(skipClick&&userHeight<limits()[0]+42)resize(0);
   drag=null;
  };
  target.addEventListener('pointercancel',end);target.addEventListener('pointerup',end);
  target.addEventListener('click',e=>{
   if(skipClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();skipClick=false;return}
   if(target===nav)expand();
  },true);
 }
 bar.onclick=()=>tray.offsetHeight<=limits()[0]+10?expand():resize(0);
 bar.onkeydown=e=>{
  if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();resize(tray.offsetHeight+(e.key==='ArrowUp'?55:-55))}
 };
 window.addEventListener('resize',()=>{if(small()&&userHeight!=null&&!document.body.classList.contains('intro'))resize(userHeight)});
 new MutationObserver(()=>{if(!document.body.classList.contains('intro')&&small()&&userHeight!=null)resize(userHeight)})
  .observe(document.body,{attributes:true,attributeFilter:['class']});
}

// Keep advanced controls in the same form so existing undo and lock rules apply.
export function groupControls(panel,icon){
 const folds=[...panel.querySelectorAll(':scope > .fold')],head=panel.querySelector('.headrow');
 if(!head||!folds.length)return;
 const toggle=document.createElement('button');
 toggle.id='adjust';toggle.setAttribute('aria-label','Feineinstellungen');toggle.innerHTML=icon('adjust',18);
 const anchor=head.querySelector('.blockTools')||head;
 anchor.append(toggle);
 const group=document.createElement('div');group.className='precision';
 folds[0].before(group);group.append(...folds);
 function change(open){
  group.classList.toggle('expanded',open);
  toggle.setAttribute('aria-expanded',String(open));
 }
 change(false);
 toggle.onclick=()=>{change(!group.classList.contains('expanded'));panel.scrollTop=0};
}

let running=false,onFinish;
export function tutorial(active,finish){
 onFinish=finish;
 running=active;
 if(!active)clear();
}
function clear(){
 get('coach')?.remove();
 document.querySelectorAll('.guidedTarget').forEach(el=>el.classList.remove('guidedTarget'));
}
export function coach(builder,mode,parts){
 clear();
 if(!running)return;
 if(!builder.bs||mode==='intro'||mode==='guide'){running=false;return}
 if(builder.bench.active||builder.roof.active)return;
 const b=builder.current,wall=builder.bs.find(o=>o.t!=='floor');
 let n,tip,target;
 if(mode==='deco'){
  if(parts.length)[n,tip,target]=[7,'Öffne Zierguss.','#ice'];
  else if(document.querySelector('[data-kind=lentil].active'))[n,tip]=[6,'Tippe auf den Lebkuchen.'];
  else [n,tip,target]=[6,'Wähle die Schokolinse.','[data-kind=lentil]'];
 }else if(mode==='ice'){
  [n,tip,target]=[7,'Male auf dem Haus.','[data-edge=free]'];
 }else if(!builder.bs.length){
  [n,tip,target]=builder.armed==='floor'?[1,'Tippe aufs Brett.']:[1,'Wähle den Boden.','[data-build=floor]'];
 }else if(wall&&(wall.glued||builder.glue==='off'||builder.bs.some(o=>o.joints?.some(j=>j.id===wall.id)))){
  [n,tip,target]=[5,'Öffne Deko.','#deco'];
 }else if(wall&&b===wall&&builder.gluer.targets.length){
  [n,tip,target]=builder.gluer.active?[4,'Zieh die Fuge nach.']:[4,'Tippe auf „Selbst kleben“.','#seam'];
 }else if(wall){
  [n,tip]=[4,'Schiebe die Wand auf den Boden.'];
 }else if(b){
  [n,tip,target]=[2,'Tippe auf „Weiterbauen“.','#addMore'];
 }else if(builder.armed&&builder.armed!=='floor'){
  [n,tip]=[3,'Zieh eine Linie auf dem Boden.'];
 }else [n,tip,target]=[3,'Wähle die Wand.','[data-build=wall]'];
 const card=document.createElement('div');card.id='coach';card.dataset.step=n;card.setAttribute('role','status');
 card.innerHTML='<b>'+n+' / 7</b><div><strong>'+tip+'</strong></div><button id="tutorialDone" aria-label="'+(mode==='ice'?'Tutorial abschließen':'Tutorial schließen')+'">'+(mode==='ice'?'Fertig':'×')+'</button>';
 if((n===3&&!target)||(n===4&&builder.gluer.active)||mode==='ice'){
  card.querySelector('div').insertAdjacentHTML('beforeend','<span aria-hidden="true" class="gesture"></span>');
 }
 get('stage').append(card);get('tutorialDone').onclick=()=>{
  const finish=onFinish;
  tutorial(false);
  if(mode==='ice')finish?.();
 };
 if(target){
  const node=document.querySelector(target);
  node?.classList.add('guidedTarget');
  if(node&&node.closest('#grid,.piecePicker')&&small()){
   const row=node.parentElement;
   row.scrollLeft+=node.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-node.offsetWidth)/2;
  }
 }
}
