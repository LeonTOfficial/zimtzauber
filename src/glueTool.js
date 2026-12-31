import {Vector3} from 'three';
import {available,bond,locked,release} from './contacts.js';
import {blockLabel,frame} from './freestyle.js';
import {ic} from './icons.js';
const get=id=>document.getElementById(id);
const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
const direct=(line,reverse)=>reverse?[line[1],line[0]]:line;
const clamp=t=>Math.max(0,Math.min(1,t));
export class GlueTool{
 constructor(host){
  this.host=host;this.targets=[];this.lines=[];
  const btn=this.btn=document.createElement('button');
  btn.id='nozzle';btn.hidden=true;btn.title='Fugen mit Zuckerguss verbinden';
  btn.setAttribute('aria-label',btn.title);btn.innerHTML=ic('icing',20);
  btn.onclick=()=>this.attach(this.targets);
  // A tap joins every contact. Drag the nozzle to pipe just one seam.
  btn.onpointerdown=e=>{
   if(e.button!==0||this.stroke||!this.lines.length)return;
   btn.setPointerCapture(e.pointerId);
   this.grab={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  btn.onpointermove=e=>{
   const g=this.grab;
   if(!g||g.id!==e.pointerId||Math.hypot(e.clientX-g.x,e.clientY-g.y)<7)return;
   this.grab=null;
   const box=host.stage.getBoundingClientRect(),x=e.clientX-box.x,y=e.clientY-box.y;
   let hit=this.hit(x,y);
   if(!hit){
    const [a,c]=this.lines[0];
    hit={i:0,t:(c[0]-a[0])*(e.clientX-g.x)+(c[1]-a[1])*(e.clientY-g.y)>0?0:1};
   }
   get('world').setPointerCapture(e.pointerId);
   host.drag={type:'glue',b:host.current};
   this.begin(hit);
  };
  btn.onlostpointercapture=()=>{this.grab=null};
  host.stage.append(btn);
 }
 stop(){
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
  btn.innerHTML=joins?ic('icing',18)+'Festkleben':fixed?ic('unlock',17)+'Lösen':ic('icing',18)+'Festkleben';
  btn.disabled=!joins&&!fixed;
  const undo=()=>{const before=host.api.snap();release(b,bs);host.commit(before,b);host.api.notice('Verbindung gelöst. Du kannst das Teil wieder bewegen.')};
  btn.onclick=joins?()=>this.attach(this.targets):undo;
  note.innerHTML=joins?'<div><strong>Mit '+names.join(' und ')+' verbinden</strong><br>'+(host.glue==='off'?'Auf Wunsch mit „Festkleben“.':'Grüne Fuge antippen oder Guss entlangziehen.')+'</div>':
   fixed?'<div>'+ic('lock',15)+' Fest verbunden</div>':b.t==='floor'?'<div>Dein Boden liegt bereit. Setze eine Wand darauf.</div>':'<div>Kein Kontakt. Setze die Platte an eine Kante oder auf den Boden.</div>';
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
 draw(b){
  this.btn.hidden=true;this.lines=[];
  if(!b||this.host.drag||this.host.glue==='off'||this.host.api.tool()!=='select'||this.run)return '';
  this.lines=this.project(b,this.targets);
  if(!this.lines.length)return '';
  const [a,c]=this.lines[0],p=mix(a,c,.5);
  const len=Math.max(1,Math.hypot(c[0]-a[0],c[1]-a[1])),r=(a[0]>c[0]?-34:34)/len;
  this.btn.hidden=false;
  this.btn.style.left=Math.max(20,Math.min(this.host.stage.clientWidth-20,p[0]+(a[1]-c[1])*r))+'px';
  this.btn.style.top=Math.max(20,Math.min(this.host.stage.clientHeight-20,p[1]+(c[0]-a[0])*r))+'px';
  return this.lines.map(([a,c])=>{
   const d='M'+a.join(' ')+'L'+c.join(' ');
   return '<path d="'+d+'" stroke="#175741" stroke-width="7" stroke-linecap="round"/><path d="'+d+'" stroke="#fffced" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 7"/>';
  }).join('');
 }
 hit(x,y){
  let nearest=null,best=15;
  this.lines.forEach(([a,c],i)=>{
   const dx=c[0]-a[0],dy=c[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
   const p=mix(a,c,t),dist=Math.hypot(x-p[0],y-p[1]);
   if(dist<best){nearest={i,t};best=dist}
  });
  return nearest;
 }
 // Paint the real mesh progressively. A tap fills the rest of the chosen joint.
 begin({i,t}){
  const h=this.host,b=h.current,j=this.targets[i],reverse=t>.5;
  this.stroke={j:{...j,line:direct(j.line,reverse)},i,reverse,t:Math.min(.18,reverse?1-t:t)+.05,prev:h.api.snap()};
  b.glueWidth=h.glueWidth;bond(b,[this.stroke.j]);h.studio.changeTile(h.api.state(),b);
  const mesh=h.studio.tiles.get(b.id).children[1].children.at(-1);
  this.stroke.mesh=mesh;this.stroke.points=direct(this.lines[i],reverse);
  this.paint(mesh,this.stroke.points,this.stroke.t);this.btn.hidden=true;
 }
 paint(mesh,points,t){
  const n=mesh.geometry.index.count;
  mesh.geometry.setDrawRange(0,t>=1?n:Math.floor(n*t/3)*3);
  const [x,y]=mix(...points,t);const bag=get('bag');
  bag.hidden=false;bag.style.left=x+'px';bag.style.top=y+'px';
  this.host.studio.renderer.shadowMap.needsUpdate=true;this.host.api.render();
 }
 trace(x,y){
  const g=this.stroke,[a,c]=g.points,dx=c[0]-a[0],dy=c[1]-a[1];
  g.t=Math.max(g.t,clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)+.06));
  this.paint(g.mesh,g.points,g.t);
 }
 end(cancel){
  const g=this.stroke;this.stroke=null;
  get('bag').hidden=true;
  const h=this.host;
  if(cancel){h.api.restore(g.prev);return}
  this.finish(g.prev,h.current,[g.j],g.t);
 }
 attach(joins){
  const h=this.host,b=h.current;
  if(!b||!joins.length||this.stroke)return;
  const before=h.api.snap();b.glueWidth=h.glueWidth;bond(b,joins);this.finish(before,b,joins,0);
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
