import * as T from 'three';
import {ic} from './icons.js';
import {V,doughMaterial,randomSeed} from './bakery.js';
import {blockTypes,seamsFor,icedEdges,flat,peak,normalize,frame} from './freestyle.js';
import {makeKnife} from './knife.js';
import {bakedPanel} from './dough.js';

const get=id=>document.getElementById(id);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const fresh=()=>Array(64).fill(0);
const dispose=group=>group?.traverse(m=>{if(m.geometry?.userData.owned)m.geometry.dispose()});
const noMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const mm=n=>Math.round(n*100)+' mm';
const max=(...ns)=>Math.max(...ns);
const measure=b=>mm(b.w)+' × '+mm(b.h+b.r);

// Both tools work on the same baked slab. Screen-space guides are projected
// from the actual mesh edges so the nozzle and knife follow the model.
export class Bench{
 constructor(builder){
  this.host=builder;this.studio=builder.studio;this.api=builder.api;this.panel=builder.panel;
  this.active=false;
  this.pad=document.createElement('div');this.pad.id='workSurface';builder.stage.append(this.pad);
  this.pad.onpointerdown=e=>{
   if(this.busy||this.finger!==undefined||e.button!==0)return;
   this.finger=e.pointerId;this.pad.setPointerCapture(e.pointerId);this.prev=null;this.grab=null;this.trace(e)
  };
  this.pad.onpointermove=e=>{if(e.pointerId===this.finger)this.trace(e)};
  this.pad.onpointerup=this.pad.onpointercancel=this.pad.onlostpointercapture=e=>{
   if(this.finger!==e.pointerId)return;
   if(e.type==='pointerup')this.trace(e);
   this.finger=undefined;this.prev=null;
   if(!this.cut)this.saveGlue();
   this.api.render();
  };
 }
 start(b,target=null,edge='w'){
  this.screen=[];this.active=true;this.b=b;this.cut=!!target;this.busy=false;this.finger=undefined;
  this.next=target;this.edge=edge;this.prev=null;this.tip=null;
  document.body.classList.add('working');get('toast').hidden=true;
  this.studio.clearPreview();this.hidden=[];
  const hide=o=>{if(o?.visible){o.visible=false;this.hidden.push(o)}};
  this.tile=this.studio.tiles.get(b.id);
  if(this.cut){
   this.studio.tiles.forEach(hide);this.studio.objects.forEach(hide);
   this.knife??=makeKnife();
   this.recut();
  }else{
   hide(this.tile);
   this.studio.objects.forEach((o,i)=>{if(this.host.parts[i].s.slice(1)===String(b.id))hide(o)});
   const f=frame(b);
   this.paths=seamsFor(b).map(line=>line.map(p=>V(...p).applyQuaternion(f.rot).add(f.origin)));
   this.cells=this.paths.map((_,i)=>b.partial?b.partial[i].split('').map(Number):fresh());
   this.ghost=new T.Mesh(this.tile.children[0].geometry,this.tile.children[0].material.clone());
   this.ghost.material.transparent=true;this.ghost.material.opacity=.23;this.ghost.material.depthWrite=false;
   this.ghost.position.copy(f.origin);this.ghost.position.y+=.36;this.ghost.quaternion.copy(f.rot);
   this.studio.scene.add(this.ghost);this.wet();
  }
  this.show();this.panel.scrollTop=0;this.api.render();
 }
 wet(){
  if(this.wetGroup){this.studio.scene.remove(this.wetGroup);dispose(this.wetGroup)}
  this.wetGroup=icedEdges(this.b,this.cells.map(row=>row.join('')));
  const f=frame(this.b);
  this.wetGroup.position.copy(f.origin);this.wetGroup.quaternion.copy(f.rot);
  this.studio.scene.add(this.wetGroup);this.studio.renderer.shadowMap.needsUpdate=true;
 }
 saveGlue(){
  let b=this.b,prev=this.api.snap();
  if(this.done()>0)b.partial=this.cells.map(row=>row.join(''));else delete b.partial;
  this.api.record(prev);
 }
 clearBoard(){
  if(!this.board)return;
  this.knife.removeFromParent();this.board.removeFromParent();dispose(this.board);
  this.crumbs?.dispose();this.crumbs?.material.dispose();this.board=null;
 }
 recut(){
  this.clearBoard();
  const b=this.next,h=b.h+b.r,w=b.w;
  this.board=new T.Group();this.board.rotation.x=-Math.PI/2;
  this.studio.scene.add(this.board);this.board.position.set(0,.176,h*.5);
  const piece=(w,h,r,port=false)=>{
   const geo=bakedPanel(w,h,r,.163,b.id+53,port);geo.userData.owned=true;
   const obj=new T.Mesh(geo,doughMaterial(b.flavor));obj.castShadow=obj.receiveShadow=true;
   this.board.add(obj);return obj;
  };
  piece(w,b.h,b.r,b.t==='port');
  this.paths=[];this.strips=[];
  const edge=(x,y,X,Y,extra)=>{
   const a=V(x,y,.019),end=V(X,Y,.019);
   const length=a.distanceTo(end),thickness=Math.max(.16,Math.min(extra,.65));
   const strip=piece(length,thickness,0);
   strip.rotation.z=Math.atan2(Y-y,X-x);
   strip.position.copy(a).lerp(end,.5);strip.position.z=0;
   const out=V(-(Y-y)/length,(X-x)/length,0);
   this.strips.push({obj:strip,origin:strip.position.clone(),out});
   this.paths.push([a,end]);
  };
  if(b.r>0){
   edge(-w/2,b.h,0,h,.28);edge(0,h,w/2,b.h,.28);
  }else if(this.edge==='w')edge(w/2,h,w/2,0,this.b.w-w);
  else edge(-w/2,h,w/2,h,this.b.h-b.h);
  this.board.add(this.knife);
  this.crumbs=new T.InstancedMesh(new T.IcosahedronGeometry(.019,0),new T.MeshStandardMaterial({roughness:.88}),80);
  this.crumbs.geometry.userData.owned=true;this.crumbs.castShadow=true;this.crumbs.count=0;this.board.add(this.crumbs);
  this.board.updateMatrixWorld(true);
  this.cells=this.paths.map(fresh);this.tip=null;this.prev=null;this.studio.renderer.shadowMap.needsUpdate=true;
 }
 show(){
  const cut=this.cut,b=this.b,n=this.next;
  const r=(key,title,min,max)=>this.api.range('slice-'+key,title,Math.round(n[key]*100),min,max,1,' mm');
  let form=cut?'<div class="fields sliceFields">'+r('w','Breite',b.t==='port'?145:35,560)+(b.t==='triangle'?'':r('h',flat(b)?'Tiefe':'Wandhöhe',b.t==='port'?104:30,560))+(peak(b)?r('r','Giebelhöhe',b.t==='triangle'?53:b.t==='port'?0:5,380):'')+'</div>':'';
  this.panel.innerHTML='<div class="headrow benchHead"><h2>'+(cut?'Zuschneiden':'Selbst kleben')+'</h2><button class="blockClose" id="benchCancel" aria-label="Zurück">'+ic('x')+'</button></div><div class="benchName">'+ic(cut?'knife':'icing')+blockTypes[b.t]+' · '+measure(b)+'</div><p class="note benchHint">'+(cut?'Wähle die Maße und ziehe das Messer über die gestrichelte Linie.':'Ziehe den Spritzbeutel über die gestrichelten Linien. Du kannst absetzen und von beiden Seiten weitermachen.')+'</p>'+form+'<div class="row gauge"><strong id="materialLabel"></strong><output id="benchMeter"></output></div><div class="meter"><div id="benchBar"></div></div><button id="benchApply" class="pill primary"></button><div class="benchOptions"><button id="benchBack">'+(cut?'Abbrechen':'Später weiterkleben')+'</button><button id="benchReset">'+ic('reset',16)+'Neu beginnen</button></div>';
  for(const field of this.panel.querySelectorAll('.sliceFields input'))field.oninput=e=>{
   if(this.busy)return;
   this.edge=field.id.slice(6);n[this.edge]=this.api.setRange(e)/100;normalize(n);this.recut();this.update();this.api.render()
  };
  get('benchBack').onclick=get('benchCancel').onclick=()=>this.leave(false);
  get('benchReset').onclick=()=>{
   if(this.busy)return;this.cells=this.paths.map(fresh);this.tip=null;this.prev=null;
   if(!cut){this.saveGlue();this.wet()}this.update();this.api.render()
  };
  get('benchApply').onclick=()=>{
   if(this.busy)return;
   if(cut&&this.done()<1)this.automatic();
   else if(this.done()===1)this.leave(true);
  };
  this.update();
 }
 done(){
  return this.cells.reduce((n,r)=>n+r.reduce((x,y)=>x+y,0),0)/(64*this.cells.length)
 }
 update(){
  const d=this.done(),btn=get('benchApply'),b=this.b,n=this.next;
  get('benchMeter').textContent=Math.floor(d*100)+' %';get('benchBar').style.width=d*100+'%';
  get('materialLabel').textContent=this.cut?(n.w>b.w||n.r>b.r||n.h>b.h?'Größere Rohplatte':'Schnitt'):'Zuckerguss';
  if(d===1){
   btn.innerHTML=ic('check')+(this.cut?'Platte einsetzen':'Platte andrücken')
  }else btn.innerHTML=ic(this.cut?'knife':'icing')+(this.cut?(this.busy?'Messer schneidet …':'Schneiden lassen'):'Platte andrücken');
  btn.disabled=this.busy||(!this.cut&&d<1);
  this.panel.querySelectorAll('.sliceFields input,#benchReset').forEach(el=>el.disabled=this.busy);
 }
 automatic(){
  this.busy=true;this.finger=undefined;this.tip=null;
  const start=performance.now(),length=noMotion()?1:this.paths.length*810;
  const tick=t=>{
   if(!this.active||!this.busy||!this.cut)return;
   const f=Math.min(1,max(0,(t-start)/length)),p=f*this.paths.length;
   this.cells.forEach((row,i)=>row.fill(1,0,Math.floor(Math.min(1,max(0,p-i))*64)));
   let i=Math.min(Math.floor(p),this.paths.length-1);this.tip={i,t:p-i};
   this.update();this.api.render();
   if(f<1)this.animation=requestAnimationFrame(tick);
   else this.delay=setTimeout(()=>{if(this.busy&&this.active)this.leave(true)},noMotion()?0:360)
  };
  this.update();this.animation=requestAnimationFrame(tick);
 }
 trace(e){
  const rect=this.pad.getBoundingClientRect();
  let x=e.clientX-rect.x,y=e.clientY-rect.y;
  if(this.grab){x-=this.grab[0];y-=this.grab[1]}
  let best=null,dist=Infinity;
  for(let [i,[a,b]] of this.screen.entries()){
   const w=b[0]-a[0],h=b[1]-a[1];
   const t=Math.max(0,Math.min(1,((x-a[0])*w+(y-a[1])*h)/max(1,w*w+h*h)));
   const [u,v]=mix(a,b,t),l=Math.hypot(u-x,v-y);
   // At a shared corner favour the edge that has not yet been cut.
   let score=l+(this.cells[i].every(Boolean)?5:0);
   if(score<dist){dist=score;best={i,t}}
  }
  if(e.type==='pointerdown'&&dist>22&&this.marker){
   const bag=get('bag').getBoundingClientRect(),r=this.studio.ray;
   r.setFromCamera({x:x/rect.width*2-1,y:1-y/rect.height*2},this.studio.camera);
   const grabbed=this.cut?r.intersectObject(this.knife,true).length>0:
    (e.clientX>=bag.x&&e.clientX<=bag.right&&e.clientY>=bag.y&&e.clientY<=bag.bottom);
   if(grabbed){
    best=this.marker;dist=0;
    const start=mix(...this.screen[best.i],best.t);
    this.grab=[x-start[0],y-start[1]];
   }
  }
  if(!best||dist>(e.pointerType==='touch'?36:25)){this.prev=null;return}
  let {i,t}=best,row=this.cells[i],k=Math.round(t*63),j=this.prev?.i===i?this.prev.k:k;
  row.fill(1,Math.max(0,Math.min(j,k)-2),Math.min(64,Math.max(j,k)+3));
  if(this.prev&&this.prev.i!==i&&k<=9)row.fill(1,0,k+1);
  if(this.prev&&this.prev.i!==i&&k>=54)row.fill(1,k);
  // A pass through a shared tip touches both adjacent edges. Include the
  // last few millimetres even when no pointer event lands on the exact tip.
  for(const [index,[a,b]] of this.screen.entries()){
   const edge=this.cells[index];
   if(Math.hypot(a[0]-x,a[1]-y)<8)edge.fill(1,0,5);
   if(Math.hypot(b[0]-x,b[1]-y)<8)edge.fill(1,59);
   if(edge.filter(x=>!x).length<=4)edge.fill(1);
  }
  this.prev={i,k};this.tip=best;
  if(!this.cut)this.wet();
  this.update();this.api.render()
 }
 paint(){
  const s=this.studio,c=s.camera,b=this.b,w=this.pad.clientWidth,h=this.pad.clientHeight;
  const lines=this.paths.map(path=>path.map(p=>this.cut?p.clone().applyMatrix4(this.board.matrixWorld):p));
  const box=new T.Box3().setFromPoints(lines.flat());
  const center=box.getCenter(V());
  let direction,span;
  if(this.cut){
   center.set(.16,.18,-.22);
   direction=V(0,.94,.34).normalize();
   span=max(4.64,(this.next.w+2.18)*h/w,this.next.h+this.next.r+2);
  }else{
   let f=frame(b);direction=flat(b)?f.z.clone().addScaledVector(f.y,-.35):f.z.clone().add(V(0,1.14,0));
   direction.normalize();center.y+=.27;
   span=max(3.2,(b.w+1.54)*h/w,flat(b)?b.h+2:3.72);
  }
  const fov=2*Math.tan(27*Math.PI/360);
  const distance=Math.min(27,span/fov);
  c.position.copy(center).addScaledVector(direction,distance);c.zoom=distance*fov/span;
  c.up.copy(this.cut?V(0,1,0):frame(b).y);c.lookAt(center);c.up.set(0,1,0);
  c.updateProjectionMatrix();c.updateMatrixWorld();
  s.uniforms.plane.value.set(fov*c.aspect/c.zoom,fov/c.zoom);
  this.screen=lines.map(row=>row.map(p=>this.host.project(p)));
  this.drawGuides();s.render(!!this.busy||this.finger!==undefined);
 }
 drawGuides(){
  let svg='',next=null;
  for(const [i,[a,b]] of this.screen.entries()){
   let row=this.cells[i].join('');
   for(const zone of row.matchAll(/0+/g)){
    let t=zone.index/64,q=mix(a,b,t),r=mix(a,b,t+zone[0].length/64);
    next??={i,t};let d='M'+q.join(' ')+'L'+r.join(' ');
    svg+='<path d="'+d+'" stroke="#612b16aa" stroke-width="7"/><path class="targetLine" d="'+d+'" stroke="#fff5d5" stroke-dasharray="6 8" stroke-width="3.5"/>';
   }
  }
  if(next){
   const u=mix(...this.screen[next.i],next.t);
   svg+='<circle cx="'+u[0]+'" cy="'+u[1]+'" r="7" stroke="white" stroke-width="2.5" fill="#b13d2a"/>';
  }
  this.host.layer.innerHTML='<g fill="none" stroke-linecap="round">'+svg+'</g>';
  let tip=(this.finger!==undefined||this.busy)?this.tip||next:next;
  this.marker=tip;
  if(this.cut)this.blade(tip);
  else{
   let bag=get('bag');bag.hidden=!tip;
   if(tip){const [x,y]=mix(...this.screen[tip.i],tip.t);bag.style.left=x+'px';bag.style.top=y+'px'}
  }
 }
 blade(tip){
  const blade=this.knife,span=max(this.next.w,this.next.h+this.next.r);
  blade.visible=!!tip;
  if(tip){
   const [a,b]=this.paths[tip.i],theta=Math.atan2(b.y-a.y,b.x-a.x);
   const pressing=this.finger!==undefined||this.busy;
   blade.position.copy(a).lerp(b,tip.t);
   blade.rotation.order='ZXY';blade.rotation.z=theta;blade.rotation.x=.8;
   blade.rotation.y=-.095;
   const f=Math.min(1.38,.73+span*.126);
   blade.scale.setScalar(f);
   blade.position.z+=pressing?-.05+.015*Math.sin(tip.t*61):.095;
   blade.translateX((.26-.84*tip.t)*f);
  }
  const seed=randomSeed(390),o=new T.Object3D();let n=0;
  this.strips.forEach(({obj,origin,out},i)=>{
   const fraction=this.cells[i].filter(Boolean).length/64;
   obj.position.copy(origin).addScaledVector(out,fraction===1?.26:.025*fraction);
   const [a,b]=this.paths[i];
   for(let j=0;j<36;j++){
    const t=seed(),dx=.03+seed()*.24,scale=.35+seed()*1.04,r=seed();
    if(!this.cells[i][Math.min(63,Math.floor(t*64))])continue;
    o.position.copy(a).lerp(b,t).addScaledVector(out,dx);
    o.position.z=fraction===1?-.158:-.001;o.rotation.set(t*9,dx*5,t*12);o.scale.setScalar(scale);o.updateMatrix();
    this.crumbs.setMatrixAt(n,o.matrix);this.crumbs.setColorAt(n++,new T.Color(r>.5?0x9a4821:0xda8742));
   }
  });
  this.crumbs.count=n;this.crumbs.instanceMatrix.needsUpdate=true;
  if(this.crumbs.instanceColor)this.crumbs.instanceColor.needsUpdate=true;
  this.crumbs.frustumCulled=false;this.studio.renderer.shadowMap.needsUpdate=true;
 }
 leave(apply){
  if(!this.active)return;
  if(this.busy){cancelAnimationFrame(this.animation);clearTimeout(this.delay)}
  this.busy=false;this.finger=undefined;this.active=false;
  document.body.classList.remove('working');
  get('bag').hidden=true;this.host.layer.innerHTML='';
  this.hidden.forEach(o=>o.visible=true);this.hidden=[];
  if(this.cut)this.clearBoard();
  else{
   this.ghost.removeFromParent();this.ghost.material.dispose();
   this.wetGroup.removeFromParent();dispose(this.wetGroup);this.wetGroup=null;
   this.saveGlue()
  }
  let prev=this.api.snap(),b=this.b;
  if(apply){
   if(this.cut){Object.assign(b,this.next);this.host.unglue(b)}
   else {b.glued=true;delete b.partial}
  }
  this.host.commit(prev,b);this.host.panel.scrollTop=0;
  if(apply&&!this.cut)this.host.settle(b);
  this.studio.renderer.shadowMap.needsUpdate=true;
  if(apply)this.api.notice(this.cut?'Zugeschnitten · '+measure(b):'Die Platte ist festgeklebt.');
 }
}
