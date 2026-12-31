import {small} from './mobile.js';
import {sound} from './sound.js';
import * as T from 'three';
import {ic} from './icons.js';
import {V,doughMaterial,randomSeed} from './bakery.js';
import {tent,blockLabel,flat,peak,normalize,clamp} from './freestyle.js';
import {glueNew} from './contacts.js';
import {makeKnife} from './knife.js';
import {bakedPanel} from './dough.js';
import {cutPlan} from './cuts.js';

const get=id=>document.getElementById(id);
const noMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const mm=n=>Math.round(n*100)+' mm';
const measure=b=>Math.round(b.w*100)+' × '+mm(b.h+b.r);
const point=([x,y])=>V(x,y,.021);
const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));

// Width, depth and peak are draggable on the biscuit itself. The drawing
// camera stays still during a drag, including when a larger blank is needed.
export class Bench{
 constructor(builder){
  this.host=builder;this.studio=builder.studio;this.api=builder.api;this.panel=builder.panel;
  this.active=false;
  this.pad=document.createElement('div');this.pad.id='workSurface';builder.stage.append(this.pad);
  this.pad.onpointerdown=e=>this.down(e);
  this.pad.onpointermove=e=>this.move(e);
  this.pad.onpointerup=this.pad.onpointercancel=this.pad.onlostpointercapture=e=>this.up(e);
 }
 start(b,target={...b},edge='w'){
  this.host.gluer.stop();this.active=true;this.b=b;this.busy=false;this.finger=null;
  this.next=target;this.edge=edge;this.tip=null;this.handles=[];this.screen=[];
  document.body.classList.add('working');get('toast').hidden=true;
  this.studio.clearPreview();this.hidden=[];
  const hide=o=>{if(o?.visible){o.visible=false;this.hidden.push(o)}};
  this.studio.tiles.forEach(hide);this.studio.objects.forEach(hide);
  this.knife??=makeKnife();
  this.scrap=doughMaterial(b.flavor).clone();this.scrap.color.multiplyScalar(.73);
  this.crumbs=new T.InstancedMesh(new T.IcosahedronGeometry(.021,0),new T.MeshStandardMaterial({roughness:.88}),144);
  this.crumbs.castShadow=true;this.crumbs.frustumCulled=false;
  this.recut();this.show();this.panel.scrollTop=0;this.api.render();
 }
 clearBoard(){
  if(!this.board)return;
  this.knife.removeFromParent();this.crumbs.removeFromParent();this.board.removeFromParent();
  this.board.traverse(o=>o.geometry?.dispose());this.board=null;
 }
 recut(){
  this.clearBoard();
  const b=this.next,plan=this.plan=cutPlan(this.b,b),{W,H,w,h}=plan;
  this.board=new T.Group();this.board.rotation.x=-Math.PI/2;
  this.studio.scene.add(this.board);
  if(!this.finger?.size)this.center=[W/2,H/2];
  this.board.position.set(-this.center[0],.176,this.center[1]);
  const keep=tent(b)?bakedPanel(w,0,b.h,.163,b.id+53,false,b.tip*w):
   bakedPanel(w,b.h,b.r,.163,b.id+53,b.t==='port');
  const obj=new T.Mesh(keep,doughMaterial(b.flavor));obj.castShadow=obj.receiveShadow=true;
  obj.position.x=w*.5;this.board.add(obj);
  this.paths=plan.paths.map(({a,c,out,polygon})=>{
   const strip={a:point(a),c:point(c),out:V(...out,0),polygon,amount:0};
   if(polygon.length){
    const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys);
    const sw=Math.max(...xs)-x0,sh=Math.max(...ys)-y0,mx=x0+sw/2;
    if(sw>.002&&sh>.002){
     const shape=polygon.map(([x,y])=>[x-mx,y-y0]);
     const geo=bakedPanel(sw,sh,0,.163,b.id+53,false,0,shape);
     const scrap=new T.Mesh(geo,this.scrap);
     scrap.castShadow=scrap.receiveShadow=true;this.board.add(scrap);
     strip.origin=V(mx,y0,0);strip.obj=scrap;
    }
   }
   return strip;
  });
  this.board.add(this.knife,this.crumbs);
  this.board.updateMatrixWorld(true);
  this.tip=null;this.studio.renderer.shadowMap.needsUpdate=true;
 }
 show(){
  const b=this.b,n=this.next;
  const r=(key,title,min,max)=>this.api.range('slice-'+key,title,Math.round(n[key]*100),min,max,1,' mm');
  this.panel.innerHTML='<div class="headrow benchHead"><h2>Zuschneiden</h2><button class="blockClose" id="benchCancel" aria-label="Zurück">'+ic('x')+'</button></div>'+
   '<div class="benchName">'+ic('knife',18)+blockLabel(b)+' · '+measure(b)+'</div>'+
   '<p class="note benchHint">Ziehe die grünen Griffe auf dem Keks. Die schraffierten Stücke fallen weg.</p>'+
   '<div class="fields sliceFields">'+r('w','Breite',b.t==='port'?145:35,560)+(b.t==='triangle'?'':r('h',flat(b)?'Tiefe':'Wandhöhe',b.t==='port'?104:30,560))+(peak(b)?r('r','Giebelhöhe',b.t==='triangle'?53:b.t==='port'?0:5,380):'')+'</div>'+
   '<div id="cutSummary" aria-live="polite"></div><button id="benchApply" class="pill primary"></button>'+
   '<div class="benchOptions"><button id="benchBack">Abbrechen</button><button id="benchReset">'+ic('reset',16)+'Zurücksetzen</button></div>';
  for(const field of this.panel.querySelectorAll('.sliceFields input'))field.oninput=e=>{
   if(this.busy)return;
   this.change(field.id.slice(6),this.api.setRange(e)/100);
  };
  get('benchBack').onclick=get('benchCancel').onclick=()=>this.leave(false);
  get('benchReset').onclick=()=>{
   this.next={...b};this.recut();this.update();this.api.render();
  };
  get('benchApply').onclick=()=>{if(!this.busy&&this.paths.length)this.automatic()};
  this.update();
 }
 change(key,value){
  this.edge=key;
  const n=normalize({...this.next,[key]:Math.round(value*100)/100});
  if(n[key]===this.next[key])return;
  this.next=n;this.recut();this.update();this.api.render();
 }
 update(){
  const {b,next:n,plan}=this,btn=get('benchApply');
  for(const field of this.panel.querySelectorAll('.sliceFields input')){
   const k=field.id.slice(6);
   field.value=Math.round(n[k]*100);this.api.setRange({target:field});
   field.disabled=this.busy;
  }
  const removed=[b.w-n.w,b.h+b.r-n.h-n.r].map((x,i)=>x>.0001?mm(x)+(i?' oben':' rechts'):'').filter(Boolean).join(' · ');
  const info=this.busy?'Das Messer schneidet …':plan.newBlank?'Rohplatte '+Math.round(plan.W*100)+' × '+mm(plan.H):removed?removed+' ab':'Größe direkt am Keks ändern';
  get('cutSummary').innerHTML='<strong>'+measure(n)+'</strong><span>'+info+'</span>';
  btn.innerHTML=ic('knife',19)+(this.busy?'Schneide …':plan.changed?'Schneiden lassen':'Schnitt festlegen');
  btn.disabled=this.busy||!plan.changed;
  get('benchReset').disabled=this.busy||!plan.changed;
  this.panel.querySelector('.benchHint').textContent=this.busy?'Der Lebkuchen wird zugeschnitten …':this.paths.length?'2 · Messer vor und zurück bewegen.':'1 · Zieh das Messer nach links.';
 }
 coords(e){const r=this.pad.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 down(e){
  if(this.busy||this.finger||e.button!==0||!this.active)return;
  const p=this.coords(e);let hit=this.handles.find(o=>dist(o.p,p)<22);
  let min=32,line;
  this.screen.forEach(([a,b],i)=>{
   if(this.paths[i].amount===1)return;
   const t=this.along(p,a,b),d=dist(mix(a,b,t),p);
   if(d<min){min=d;line={i,t}}
  });
  if(this.cue&&dist(this.cue,p)<25){
   hit=this.paths.length?null:{key:'w'};
   line={i:this.paths.findIndex(o=>o.amount<1),t:0};
  }
  if(!hit&&!line&&this.knife.visible){
   const ray=this.studio.ray;
   ray.setFromCamera({x:p[0]*2/this.pad.clientWidth-1,y:1-p[1]*2/this.pad.clientHeight},this.studio.camera);
   if(ray.intersectObject(this.knife,true).length){
    if(!this.paths.length)hit={key:'w'};
    else line={i:this.paths.findIndex(o=>o.amount<1),t:0};
   }
  }
  if(!hit&&!line)return;
  this.pad.setPointerCapture(e.pointerId);
  this.finger={id:e.pointerId,p,size:hit?.key,value:this.next[hit?.key],scale:this.scale,frame:this.camFrame};
  if(line&&!hit){
   const path=this.paths[line.i];if(!path.amount)path.reverse=line.t>.5;
   this.finger.i=line.i;
   this.finger.last=p;
  }
  this.api.render();
 }
 along(p,a,b){
  const u=b[0]-a[0],v=b[1]-a[1];
  return clamp(((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1),0,1);
 }
 move(e){
  const g=this.finger,p=this.coords(e);
  if(!g||g.id!==e.pointerId){
   const hit=this.handles.find(o=>dist(o.p,p)<22);
   this.pad.style.cursor=hit?hit.key==='w'?'ew-resize':'ns-resize':'crosshair';return;
  }
  if(g.size){
   const d=g.size==='w'?p[0]-g.p[0]:g.p[1]-p[1];
   this.change(g.size,g.value+d/g.scale);return;
  }
  // Count travel along the cut in either direction, ignoring sideways motion.
  const path=this.paths[g.i],[a,b]=this.screen[g.i],dx=b[0]-a[0],dy=b[1]-a[1];
  const length=Math.hypot(dx,dy)||1;
  const travel=Math.abs((p[0]-g.last[0])*dx+(p[1]-g.last[1])*dy)/length;
  if(travel<1)return;
  g.last=p;
  if(!path.amount)sound('cut');
  path.amount=Math.min(1,path.amount+travel*1.1/length);
  if(path.amount>.96)path.amount=1;
  this.tip={i:g.i,t:path.reverse?1-path.amount:path.amount};
  this.api.render();
 }
 up(e){
  const g=this.finger;
  if(!g||g.id!==e.pointerId)return;
  if(e.type==='pointerup')this.move(e);
  this.finger=null;this.tip=null;
  if(g.size){
   this.center=[this.plan.W/2,this.plan.H/2];this.board.position.set(-this.center[0],.176,this.center[1]);
   this.board.updateMatrixWorld(true);
  }else if(this.paths.every(path=>path.amount>=1)){
   this.busy=true;this.update();this.finish();
  }else this.update();
  this.api.render();
 }
 automatic(only){
  const i=only??this.paths.findIndex(p=>p.amount<1);
  this.busy=true;this.update();
  if(i<0){this.finish();return}
  sound('cut');const path=this.paths[i],start=performance.now(),from=path.amount,duration=noMotion()?1:Math.max(145,780*(1-from));
  const tick=t=>{
   if(!this.active||!this.busy)return;
   const f=clamp((t-start)/duration,0,1);
   path.amount=from+(1-from)*f;
   this.tip={i,t:path.reverse?1-path.amount:path.amount};
   this.api.render();
   if(f<1)this.animation=requestAnimationFrame(tick);
   else if(this.paths.every(p=>p.amount>=1))this.finish();
   else if(only===undefined)this.automatic();
   else{this.busy=false;this.tip=null;this.update();this.api.render()}
  };
  this.animation=requestAnimationFrame(tick);
 }
 finish(){
  this.tip=null;this.api.render();
  this.delay=setTimeout(()=>this.leave(true),noMotion()?0:340);
 }
 paint(){
  const s=this.studio,c=s.camera,w=this.pad.clientWidth,h=this.pad.clientHeight;
  const {W,H}=this.plan;
  const fov=2*Math.tan(27*Math.PI/360);
  const span=this.finger?.size?this.finger.frame:Math.max(4.65,H+1.86,(W+1.96)*h/w);
  this.camFrame=span;this.scale=h/span;
  const distance=Math.min(29,span/fov);
  c.position.set(0,.194+distance,.001);c.up.set(0,0,-1);c.lookAt(0,.194,0);c.up.set(0,1,0);
  c.zoom=distance*fov/span;c.updateProjectionMatrix();c.updateMatrixWorld();
  s.uniforms.plane.value.set(fov*c.aspect/c.zoom,fov/c.zoom);
  this.screen=this.paths.map(({a,c})=>[this.project(a),this.project(c)]);
  this.blade();this.guides();s.render(!!this.busy||!!this.finger);
 }
 project(p){return this.host.project(p.clone().applyMatrix4(this.board.matrixWorld))}
 guides(){
  let svg='<defs><pattern id="scrapLines" patternUnits="userSpaceOnUse" width="13" height="13" patternTransform="rotate(32)"><path d="M0 0V13" stroke="#fff7df" opacity=".57" stroke-width="4"/></pattern></defs>';
  this.handles=[];
  const {w,h}=this.plan,b=this.next;
  for(const [i,[a,c]] of this.screen.entries()){
   const p=this.paths[i];
   if(p.amount>=1)continue;
   if(p.polygon.length)svg+='<polygon points="'+p.polygon.map(o=>this.project(point(o)).join(',')).join(' ')+'" fill="url(#scrapLines)"/>';
   const line='M'+a.join(' ')+'L'+c.join(' ');
   svg+='<path d="'+line+'" stroke="#572306" stroke-width="6"/><path d="'+line+'" stroke="#fffbee" stroke-width="3" stroke-dasharray="6 6"/>';
  }
  const handle=(key,x,y)=>{
   const p=this.project(point([x,y])),horizontal=key==='w';
   if(this.paths.length){
    // Leave the dashed knife track clear, including on narrow screens.
    if(horizontal)p[0]+=p[0]>this.pad.clientWidth-65?-45:45;
    else p[1]+=p[1]<65?45:-45;
   }
   this.handles.push({key,p});
   svg+='<g data-grip="'+key+'" transform="translate('+p.join(' ')+')"><circle r="15" fill="#144f40" stroke="#fffbee" stroke-width="2.5"/><path d="M-8 0H8M-4-4L-8 0L-4 4M4-4L8 0L4 4" stroke="white" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" transform="rotate('+(horizontal?0:90)+')"/></g>';
  };
  if(!this.busy&&this.finger?.i==null&&!this.tip){
   handle('w',w,peak(b)?b.h*.44:tent(b)?0:h*.44);
   if(b.t!=='triangle')handle('h',b.r?0:w*(.5+(b.tip||0)),b.h);
   if(b.r)handle('r',w/2,h);
  }
  const label=(x,y,t)=>{
   const p=this.project(point([x,y]));
   p[0]=clamp(p[0],35,this.pad.clientWidth-35);
   p[1]=clamp(p[1],15,this.pad.clientHeight-15);
   svg+='<g transform="translate('+p.join(' ')+')"><rect x="-32" y="-12" width="64" height="24" rx="12" fill="#44241cde"/><text y="4.3" text-anchor="middle" fill="#fffaee" font-size="12" font-weight="800">'+t+'</text></g>';
  };
  if(!this.busy&&!small()){label(w*.5,-29/this.scale,mm(w));label(-43/this.scale,h*.5,mm(h))}
  this.cue=null;
  if(!this.finger&&!this.busy&&this.knife.visible){
   const grip=this.host.project(this.knife.localToWorld(V(1.02,.16,0)));
   const x=clamp(grip[0],34,this.pad.clientWidth-34),y=clamp(grip[1],34,this.pad.clientHeight-34);
   this.cue=[x,y];
   const cut=this.screen[this.paths.findIndex(p=>p.amount<1)];
   const angle=cut?Math.atan2(cut[1][1]-cut[0][1],cut[1][0]-cut[0][0])*180/Math.PI:0;
   svg+='<g class="knifeCue" transform="translate('+x+' '+y+') rotate('+angle+')"><g class="slide"><rect x="-29" y="-13" width="58" height="26" rx="13" fill="#144f40" stroke="#fff9ee" stroke-width="2"/><circle r="6" fill="#fff9ee"/><path d="M-14 -5L-20 0L-14 5'+(cut?'M14 -5L20 0L14 5':'M19 -5L13 0L19 5')+'" stroke="white" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></g>';
  }
  this.host.layer.innerHTML=svg;
 }
 blade(){
  const blade=this.knife,i=this.tip?.i??this.paths.findIndex(p=>p.amount<1);
  blade.visible=i>=0||!this.paths.length;
  if(!this.paths.length){
   blade.position.set(this.plan.w+.36,this.plan.h*.5+.27,.04);
   blade.rotation.order='ZXY';blade.rotation.z=-Math.PI*.5;blade.rotation.x=.52;blade.rotation.y=0;
   blade.scale.setScalar(Math.min(1.1,.69+this.plan.h*.11));
  }
  if(i>=0){
   const p=this.paths[i],t=this.tip?.t??(p.reverse?1-p.amount:p.amount);
   const theta=Math.atan2(p.c.y-p.a.y,p.c.x-p.a.x)+(p.reverse?Math.PI:0);
   blade.position.copy(p.a).lerp(p.c,t);
   blade.rotation.order='ZXY';blade.rotation.z=theta;blade.rotation.x=.8;blade.rotation.y=-.095;
   const f=Math.min(1.3,.77+Math.max(this.next.w,this.next.h+this.next.r)*.115);
   blade.scale.setScalar(f);blade.position.z+=this.tip?-.04+.012*Math.sin(t*60):.09;
   blade.translateX((.18-.7*p.amount)*f);
  }
  const seed=randomSeed(390),o=new T.Object3D();let n=0;
  for(const p of this.paths){
   const f=p.amount;
   if(p.obj)p.obj.position.copy(p.origin).addScaledVector(p.out,.018*f+.235*f**8);
   for(let j=0;j<44;j++){
    const t=seed(),dx=.03+seed()*.24,scale=.35+seed()*1.04,r=seed();
    if((p.reverse?1-t:t)>f)continue;
    o.position.copy(p.a).lerp(p.c,t).addScaledVector(p.out,dx);
    o.position.z=f===1?-.158:.006;o.rotation.set(t*9,dx*5,t*12);o.scale.setScalar(scale);o.updateMatrix();
    this.crumbs.setMatrixAt(n,o.matrix);this.crumbs.setColorAt(n++,new T.Color(r>.5?0x9a4821:0xda8742));
   }
  }
  this.crumbs.count=n;this.crumbs.instanceMatrix.needsUpdate=true;
  if(this.crumbs.instanceColor)this.crumbs.instanceColor.needsUpdate=true;
  this.studio.renderer.shadowMap.needsUpdate=true;
 }
 leave(apply){
  if(!this.active)return;
  cancelAnimationFrame(this.animation);clearTimeout(this.delay);
  this.busy=false;this.finger=null;this.active=false;
  document.body.classList.remove('working');
  this.host.layer.innerHTML='';this.hidden.forEach(o=>o.visible=true);this.hidden=[];
  this.clearBoard();this.crumbs.geometry.dispose();this.crumbs.material.dispose();this.crumbs.dispose();this.scrap.dispose();
  const prev=this.api.snap(),b=this.b;
  if(apply){
   Object.assign(b,this.next);glueNew([b],this.host.bs,this.host.pipe&&b.t!=='floor',this.host.glueWidth);
  }
  this.host.commit(prev,b);this.host.panel.scrollTop=0;
  this.studio.renderer.shadowMap.needsUpdate=true;
  if(apply)this.api.notice(small()?'Zugeschnitten':'Zugeschnitten · '+measure(b));
 }
}
