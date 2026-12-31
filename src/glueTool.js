import {sound} from './sound.js';
import {Vector3} from 'three';
import {available,bond,locked,release} from './contacts.js';
import {blockLabel,frame} from './freestyle.js';
import {ic} from './icons.js';
const get=id=>document.getElementById(id);
const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
const cells=60;
const clamp=t=>Math.max(0,Math.min(1,t));
export class GlueTool{
 constructor(host){
  this.host=host;this.targets=[];this.lines=[];
  const btn=this.btn=document.createElement('button');
  btn.id='nozzle';btn.hidden=true;btn.title='Fugen mit Zuckerguss verbinden';
  btn.setAttribute('aria-label',btn.title);btn.innerHTML=ic('icing',20);
  btn.onclick=()=>this.start();
  this.partial=new Map();
  host.stage.append(btn);
 }
 stop(){
  if(this.stroke)get('bag').hidden=true;
  this.active=false;this.stroke=null;this.partial.clear();
  this.btn.hidden=true;this.lines=[];this.targets=[];this.stopAnimation();
 }
 stopAnimation(){
  cancelAnimationFrame(this.anim);
  if(this.run){this.run.meshes.forEach(m=>m.geometry.setDrawRange(0,Infinity));this.run=null;get('bag').hidden=true;this.host.studio.renderer.shadowMap.needsUpdate=true}
 }
 show(b){
  const host=this.host,bs=host.bs,fixed=locked(b,bs);
  this.targets=available(b,bs);
  const names=[...new Set(this.targets.map(j=>j.id===0?'Brett':blockLabel(bs.find(o=>o.id===j.id))))];
  const joins=this.targets.length>0;
  const btn=get('seam'),note=get('jointNote');
  const undo=()=>{const before=host.api.snap();release(b,bs);host.commit(before,b);host.api.notice('Verbindung gelöst. Du kannst das Teil wieder bewegen.')};
  btn.disabled=!joins&&!fixed;
  btn.innerHTML=fixed?ic('unlock',17)+'Lösen':ic('icing',18)+'Kleben';
  btn.onclick=undo;
  if(joins&&host.glue==='manual'){
   const next=get('addMore');
   next.before(btn);
   next.className='';next.textContent=fixed?'Später':'Lose lassen';
   get('cutTile').after(next);
   btn.className='pill primary addMore';
   btn.innerHTML=ic('icing',19)+(this.active?'Kleben beenden':'Selbst kleben');
   btn.onclick=()=>this.active?this.stopTracing():this.start();
   note.innerHTML='<div><strong>Mit '+names.join(' und ')+' verbinden</strong><br><span id="traceHint">'+(this.active?(this.targets.length>1?this.targets.length+' offene Fugen · Fahre jede Linie nach.':'Ziehe den Guss über die gestrichelte Linie.'):'Tippe auf den Spritzbeutel, um die Fuge zu sehen.')+'</span></div>';
   if(this.active){
    const auto=document.createElement('button');auto.id='autoNow';auto.className='mini';auto.textContent='Ab jetzt Auto';
    auto.onclick=()=>{host.glue='auto';this.attach(this.targets)};
    note.append(auto);
   }
  }else if(joins){
   btn.innerHTML=ic('icing',18)+'Festkleben';btn.onclick=()=>this.attach(this.targets);
   note.textContent='Mit '+names.join(' und ')+' verbinden';
  }else note.innerHTML=fixed?'<div>'+ic('lock',15)+' Fest verbunden</div>':b.t==='floor'?'<div>Dein Boden liegt bereit. Setze eine Wand darauf.</div>':'<div>Kein Kontakt. Setze die Platte an eine Kante oder auf den Boden.</div>';
  if(fixed&&joins){
   const un=document.createElement('button');un.className='mini';un.id='releaseJoints';un.textContent='Lösen';un.onclick=undo;note.append(un);
  }
  note.classList.toggle('attached',fixed);
  if(fixed){
   host.panel.querySelectorAll('.edits input,#twist,#cutTile').forEach(el=>el.disabled=true);
   host.panel.querySelector('.note.small').textContent='Löse den Zuckerguss, um dieses Teil zu verschieben oder zu schneiden.';
  }
 }
 project(b,joins){
  const f=frame(b);
  return joins.map(j=>j.line.map(p=>this.host.project(new Vector3(...p).applyQuaternion(f.rot).add(f.origin))));
 }
 start(){
  if(!this.targets.length||this.stroke)return;
  this.active=true;this.host.show();this.host.api.render();
 }
 stopTracing(){
  this.stop();this.host.show();this.host.api.render();
 }
 draw(b){
  this.btn.hidden=true;this.lines=[];
  if(!b||(this.host.drag&&!this.stroke)||this.host.glue!=='manual'||this.host.api.tool()!=='select'||this.run||!this.targets.length)return '';
  const lines=this.project(b,this.targets);
  if(!this.active){
   const [a,c]=lines[0],p=mix(a,c,.5);
   this.btn.hidden=false;
   this.btn.style.left=Math.max(22,Math.min(this.host.stage.clientWidth-22,p[0]))+'px';
   this.btn.style.top=Math.max(22,Math.min(this.host.stage.clientHeight-22,p[1]-30))+'px';
   return '';
  }
  this.lines=lines;
  return lines.map(([a,c],i)=>{
   const d='M'+a.join(' ')+'L'+c.join(' ');
   let svg='<path d="'+d+'" stroke="#175741" stroke-width="8" stroke-linecap="round"/><path d="'+d+'" stroke="#fffced" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 7"/>';
   for(const [x,y] of [a,c])svg+='<circle cx="'+x+'" cy="'+y+'" r="6" fill="#fffced" stroke="#175741" stroke-width="3"/>';
   const mask=this.partial.get(i);
   if(mask)for(const m of mask.join('').matchAll(/1+/g)){
    const start=mix(a,c,m.index/cells),end=mix(a,c,(m.index+m[0].length)/cells);
    svg+='<path d="M'+start.join(' ')+'L'+end.join(' ')+'" stroke="#fffaf0" stroke-width="9" stroke-linecap="round"/>';
   }
   return svg;
  }).join('');
 }
 hit(x,y,only){
  let nearest=null,best=23;
  this.lines.forEach(([a,c],i)=>{
   if(only!==undefined&&i!==only)return;
   const dx=c[0]-a[0],dy=c[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
   const p=mix(a,c,t),dist=Math.hypot(x-p[0],y-p[1]);
   if(dist<best){nearest={i,t};best=dist}
  });
  return nearest;
 }
 // Only completed seams enter the saved model. A draft can span several drags.
 begin({i,t}){
  const before=this.partial.get(i)||Array(cells).fill(0);
  this.stroke={i,last:t,before};
  this.partial.set(i,before.slice());
 }
 paint(mesh,points,t){
  const n=mesh.geometry.index.count;
  mesh.geometry.setDrawRange(0,t>=1?n:Math.floor(n*t/3)*3);
  const [x,y]=mix(...points,t);const bag=get('bag');
  bag.hidden=false;bag.style.left=x+'px';bag.style.top=y+'px';
  this.host.studio.renderer.shadowMap.needsUpdate=true;this.host.api.render();
 }
 trace(x,y){
  const g=this.stroke,q=this.hit(x,y,g.i),bag=get('bag');
  if(!q){g.last=null;bag.hidden=true;return}
  const {i,t}=q,mask=this.partial.get(i),last=g.last;
  g.last=t;
  if(last===null||last===t||Math.abs(last-t)>.45)return;
  const left=Math.floor(Math.min(last,t)*cells),right=Math.ceil(Math.max(last,t)*cells);
  sound('cream');mask.fill(1,Math.max(0,left-1),right+1);
  const point=mix(...this.lines[i],t);
  bag.hidden=false;bag.style.left=point[0]+'px';bag.style.top=point[1]+'px';
  get('traceHint').textContent=Math.round(mask.filter(Boolean).length/cells*100)+' % · Fahre die Fuge nach.';
  this.host.api.render();
 }
 end(cancel){
  const g=this.stroke;this.stroke=null;
  get('bag').hidden=true;
  const h=this.host,mask=this.partial.get(g.i);
  if(cancel)this.partial.set(g.i,g.before);
  if(cancel||mask.filter(Boolean).length<cells-4){
   get('traceHint').textContent='Ziehe über die gestrichelten Stellen.';
   h.api.render();return;
  }
  const b=h.current,prev=h.api.snap(),joint=this.targets[g.i];
  const drafts=new Map(this.targets.map((j,i)=>[JSON.stringify(j),this.partial.get(i)]));
  b.glueWidth=h.glueWidth;bond(b,[joint]);h.commit(prev,b);
  if(this.targets.length){
   this.targets.forEach((j,i)=>{const mask=drafts.get(JSON.stringify(j));if(mask)this.partial.set(i,mask)});
   this.start();
  }else h.api.notice('Fest verbunden · Weiterbauen');
 }
 attach(joins){
  const h=this.host,b=h.current;
  if(!b||!joins.length||this.stroke)return;
  sound('cream');const before=h.api.snap();b.glueWidth=h.glueWidth;bond(b,joins);this.finish(before,b,joins,0);
 }
 finish(before,b,joins,progress){
  const h=this.host;
  h.commit(before,b);
  h.api.notice(joins.length===1?'Fuge verklebt · hält fest':'Fugen verklebt · hält fest');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const meshes=h.studio.tiles.get(b.id).children[1].children.slice(-joins.length);
  const run=this.run={meshes},t0=performance.now(),duration=Math.max(140,Math.min(1450,joins.length*490)*(1-progress));
  const tick=now=>{
   if(this.run!==run)return;
   const f=clamp((now-t0)/duration),amount=progress+(meshes.length-progress)*f;
   const lines=this.project(b,joins);
   meshes.forEach((m,i)=>{
    const t=clamp(amount-i);
    if(i===Math.min(meshes.length-1,Math.floor(amount)))this.paint(m,lines[i],t);
    else m.geometry.setDrawRange(0,t===1?Infinity:0);
   });
   if(f<1)this.anim=requestAnimationFrame(tick);
   else{this.run=null;get('bag').hidden=true;h.api.render()}
  };
  tick(t0);
 }
}
