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

let running=false,onFinish,iced=0;
export function tutorial(active,finish){
 onFinish=finish;
 iced=0;
 running=active;
 if(!active)clear();
}
function complete(){
 const finish=onFinish;
 tutorial(false);
 finish?.();
}
function showIcing(value){
 const bar=get('icingGoal');
 if(!bar)return;
 bar.value=value;
 const tip=value>=1?'Jetzt loslassen!':'Male, bis der Balken voll ist.';
 const label=bar.previousElementSibling;
 if(label.textContent!==tip)label.textContent=tip;
}
// Only count movements which actually placed icing. An interrupted stroke
// shows live progress but does not advance the lesson.
export function icingStroke(x,y){
 if(!running||!get('icingGoal'))return;
 const stage=get('stage');
 const goal=Math.min(175,Math.max(90,Math.min(stage.clientWidth,stage.clientHeight)*.3));
 let pending=iced;
 return {
  move(px,py){
   pending=Math.min(1,pending+Math.hypot(px-x,py-y)/goal);
   x=px;y=py;
   showIcing(pending);
  },
  end(commit){
   if(!running||!get('icingGoal'))return;
   if(commit)iced=pending;
   if(iced>=1)complete();
   else showIcing(iced);
  }
 };
}
export const wallLabel='Zieh vom grünen Punkt zum Ring.';
// Space the sugar pearls evenly on both sides of the arrow, at any zoom.
export function wallTrail([x,y],[tx,ty],drag){
 const wrap=content=>'<g id="wallGuide" aria-hidden="true" fill="#fff9e9" stroke-linecap="round" stroke-linejoin="round">'+content+'</g>';
 const goal='<g transform="translate('+tx+' '+ty+')">'+
  '<circle id="wallGoal" r="8" fill="'+(drag?.atGoal?'#078256':'none')+'" stroke="#fff9e9" stroke-width="3.2"/>'+
  (drag?.atGoal?'<path d="M-3.5 0l2.2 2.4L3.5 -2.5" fill="none" stroke="white" stroke-width="2"/>':'')+'</g>';
 if(drag)return wrap(goal);
 const dx=tx-x,dy=ty-y,length=Math.hypot(dx,dy),half=length/2;
 const beads=Math.max(1,Math.round((half-25)/9)+1);
 const trail=Array.from({length:beads},(_,i)=>{
  const d=beads===1?half*.55:16+i*(half-26)/(beads-1);
  return '<circle cx="'+d+'" r="1.85"/><circle cx="'+(length-d)+'" r="1.85"/>';
 }).join('');
 const start='<g transform="translate('+x+' '+y+')">'+
  '<defs><radialGradient id="sugarMint" cx=".32" cy=".2" r=".8"><stop stop-color="#30bf7e"/><stop offset="1" stop-color="#006341"/></radialGradient></defs>'+
  '<circle class="wallHalo" r="15" fill="#58edab" opacity=".32"/>'+
  '<circle id="wallStart" r="9" stroke="#fff9e9" stroke-width="3" fill="url(#sugarMint)"/>'+
  '<ellipse cx="-2.6" cy="-3.6" rx="2.5" ry="1.4" fill="#fff" opacity=".45"/>';
 const arrow='<path d="M-3.5 -5L2 0L-3.5 5" transform="translate('+half+' 0)" fill="none" stroke="#fff9e9" stroke-width="3.4"/>';
 return wrap(start+'<g transform="rotate('+(Math.atan2(dy,dx)*180/Math.PI)+')">'+trail+arrow+'</g></g>'+goal);
}
function clear(){
 get('coach')?.remove();
 get('wallGuide')?.remove();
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
  [n,tip,target]=[7,'Male, bis der Balken voll ist.','[data-edge=free]'];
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
 }else if(builder.armed==='wall'){
  [n,tip]=[3,wallLabel];
 }else if(builder.armed&&builder.armed!=='floor'){
  [n,tip]=[3,'Zieh eine Linie auf dem Boden.'];
 }else [n,tip,target]=[3,'Wähle die Wand.','[data-build=wall]'];
 const card=document.createElement('div');card.id='coach';card.dataset.step=n;card.setAttribute('role','status');
 card.innerHTML='<b>'+n+' / 7</b><div><strong>'+tip+'</strong></div><button id="tutorialDone" aria-label="'+(mode==='ice'?'Tutorial abschließen':'Tutorial schließen')+'">'+(mode==='ice'?'Fertig':'×')+'</button>';
 if(mode==='ice'){
  card.querySelector('div').insertAdjacentHTML('beforeend','<progress id="icingGoal" aria-label="Zierguss im Tutorial" max="1" value="'+iced+'"></progress>');
 }else if(n===3&&builder.armed==='wall'){
  card.querySelector('strong').id='wallTip';
  builder.api.render();
 }else if((n===3&&!target)||(n===4&&builder.gluer.active)){
  card.querySelector('div').insertAdjacentHTML('beforeend','<span aria-hidden="true" class="gesture"></span>');
 }
 get('stage').append(card);get('tutorialDone').onclick=()=>{
  if(mode==='ice')complete();else{tutorial(false);builder.api.render()}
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
