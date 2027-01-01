import {addEdges} from './edges.js';
import * as T from 'three';
import {bakedPanel} from './dough.js';
import {royalMaterial,icingTube} from './royal.js';

const v=(...a)=>new T.Vector3(...a),d=Math.PI/180,th=.163;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),rd=n=>Math.round(n*1000)/1000;
export const blockTypes={wall:'Wand',gable:'Giebel',triangle:'Dreieck',port:'Türbogen',floor:'Boden',roof:'Dach'};
export const thickness=th;
export const tent=b=>b.t==='roof'&&b.tip!==undefined;
export const blockLabel=b=>tent(b)?'Zeltdach':blockTypes[b.t];
export const flat=b=>b.t==='floor'||b.t==='roof';
export const peak=b=>b.t==='gable'||b.t==='triangle'||b.t==='port';
export const axis=b=>v(Math.cos(b.a*d),0,-Math.sin(b.a*d));
export const outside=b=>v(Math.sin(b.a*d),0,Math.cos(b.a*d));
export const ends=b=>[-1,1].map(s=>v(b.x,b.y,b.z).addScaledVector(axis(b),s*b.w/2));
export const top=b=>b.y+(flat(b)?b.h*Math.sin(b.pitch*d)+th*Math.cos(b.pitch*d):b.h+b.r);
export const nextID=bs=>1+bs.reduce((n,b)=>Math.max(n,b.id),0);
export const turn=a=>rd(((a+540)%360+360)%360-180);
export function createBlock(t,id=1){
 const roof=t==='roof',floor=t==='floor';
 return {t,id,x:0,z:0,y:roof?1.54:0,w:floor?3.6:roof?3.1:2.6,a:0,h:t==='triangle'?0:floor?3:roof?1.92:1.55,
  r:t==='triangle'?2.35:t==='gable'||t==='port'?1.16:0,pitch:floor?0:roof?37:90,flavor:0,glued:!floor};
}
export function normalize(b){
 b.w=rd(clamp(b.w,b.t==='port'?1.45:.35,5.6));
 b.h=b.t==='triangle'?0:rd(clamp(b.h,b.t==='port'?1.04:.3,5.6));
 b.r=peak(b)?rd(clamp(b.r,b.t==='triangle'?.53:b.t==='port'?0:.05,3.8)):0;
 b.a=turn(b.a);b.y=rd(clamp(b.y,0,5.8));b.pitch=b.t==='floor'?0:b.t==='roof'?rd(clamp(b.pitch,0,89)):90;
 let radius=Math.hypot(b.x,b.z);
 if(radius>3.32){b.x*=3.32/radius;b.z*=3.32/radius}
 b.x=rd(b.x);b.z=rd(b.z);return b
}
export function validateBlocks(bs){
 if(!Array.isArray(bs)||bs.length>72)return false;
 const seen=new Set();
 return bs.every(b=>{
  if(!b||!Number.isSafeInteger(b.id)||b.id<=0||b.id>1e8||seen.has(b.id)||!Object.hasOwn(blockTypes,b.t))return false;
  seen.add(b.id);
  if(b.glueWidth!==undefined&&(!Number.isFinite(b.glueWidth)||b.glueWidth<12||b.glueWidth>32))return false;
  if(b.tip!==undefined&&(!tent(b)||!Number.isFinite(b.tip)||Math.abs(b.tip)>2.8))return false;
  if(b.footprint!==undefined&&(typeof b.footprint!=='string'||b.footprint.length>720||!/^\d+(-\d+)+$/.test(b.footprint)))return false;
  if(![0,1,2].includes(b.flavor)||typeof b.glued!=='boolean')return false;
  if(b.joints!==undefined&&(!b.glued||!Array.isArray(b.joints)||!b.joints.length||b.joints.length>152||b.joints.some(j=>
   !j||!Number.isSafeInteger(j.id)||j.id<0||j.id===b.id||j.id&&!bs.some(o=>o?.id===j.id)||
   !Array.isArray(j.line)||j.line.length!==2||j.line.some(p=>!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isFinite(x)||Math.abs(x)>19))||
   v(...j.line[0]).distanceTo(v(...j.line[1]))<.05)))return false;
  if(b.partial!==undefined&&(!Array.isArray(b.partial)||b.partial.length!==seamsFor(b).length||b.partial.some(row=>typeof row!=='string'||!/^[01]{64}$/.test(row))))return false;
  const normalized=normalize({...b});
  return ['w','h','r','pitch','x','y','z','a'].every(k=>Number.isFinite(b[k])&&(k==='a'&&b.a===180||Math.abs(normalized[k]-b[k])<.003));
 });
}
export function frame(b,back=false){
 let x=axis(b),n=outside(b),s=Math.sin(b.pitch*d),c=Math.cos(b.pitch*d);
 const y=v(0,s,0).addScaledVector(n,-c),z=x.clone().cross(y);
 const origin=v(b.x,b.y,b.z);
 if(flat(b))origin.addScaledVector(n,b.h*c/2).addScaledVector(z,th);
 else origin.addScaledVector(z,th/2);
 if(back){origin.addScaledVector(z,-th);x.negate();z.negate()}
 const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
 return {x,y,z,origin,rot,width:b.w/2,height:b.h+b.r,limit:tent(b)?Math.max(1,2*Math.abs(b.tip)):1};
}
export function registerBlock(ds,b){
 ds.faces['f'+b.id]=frame(b);ds.faces['b'+b.id]=frame(b,true);
 addEdges(ds.faces,'f'+b.id,b.w,tent(b)?0:b.h,tent(b)?b.h:b.r,th,tent(b)?b.tip*b.w:0,b.t==='port');
 if(b.t==='port'){const door=jamb(b);ds.faces['i'+b.id]={...frame(b),door,width:th/2,height:door.length}}
}
export function seamsFor(b){
  if(b.joints)return b.joints.map(j=>j.line);
  const seams=[];
  if(!flat(b)){
   if(b.t==='port'){
    const gap=Math.min(.402,b.w*.153,(b.h+b.r)*.187)+.075;seams.push([[-b.w/2,0,-.071],[-gap,0,-.066]],[[gap,0,-.066],[b.w/2,0,-.071]]);
   }else seams.push([[-b.w/2,0,-.083],[b.w/2,0,-.083]]);
  }else if(tent(b)){
   for(const j of [-1,1])seams.push([[j*b.w*.49,0,-.065],[b.tip*b.w,b.h,-.065]]);
   seams.push([[-b.w*.47,.075,-th],[b.w*.47,.075,-th]]);
  }else{
   for(let j of [-1,1])seams.push([[j*b.w*.44,.03,-th],[j*b.w*.44,b.h-.03,-th]]);
   if(b.t==='roof')seams.push([[-b.w/2,b.h-.03,-.076],[b.w/2,b.h-.03,-.076]]);
  }
  return seams;
}
export function icedEdges(b,mask){
 const g=new T.Group();
 seamsFor(b).forEach(([a,end],i)=>{
  let cells=mask?.[i]||'1'.repeat(64);
  for(const match of cells.matchAll(/1+/g)){
   const t=match.index/64, span=match[0].length/64, n=Math.max(2,Math.round(14*span));
   const points=Array.from({length:n+1},(_,j)=>{
    let f=t+span*j/n;
    return v(...a).lerp(v(...end),f).add(v(0,.006*Math.sin(f*56),.012*Math.sin(f*38))).toArray();
   });
   const geo=icingTube(points,b.glueWidth?b.glueWidth/200:b.joints ? .122 : .104,Math.max(4,Math.round(44*span)));geo.userData.owned=true;
   const icing=new T.Mesh(geo,royalMaterial());icing.castShadow=icing.receiveShadow=true;g.add(icing);
  }
 });
 return g;
}
export function tile(b,material){
 let group=new T.Group(),f=frame(b);
 let geom=tent(b)?bakedPanel(b.w,0,b.h,th,b.id+53,false,b.tip*b.w):bakedPanel(b.w,b.h,b.r,th,b.id+53,b.t==='port');
 geom.userData.owned=true;
 const o=new T.Mesh(geom,material);o.castShadow=o.receiveShadow=true;o.userData.block=b.id;
 group.add(o);
 if(b.glued||b.partial)group.add(icedEdges(b,b.glued?null:b.partial));
 group.position.copy(f.origin);group.quaternion.copy(f.rot);group.userData.serial=JSON.stringify(b);return group;
}
export function moveTile(group,b){
 let f=frame(b);group.position.copy(f.origin);group.quaternion.copy(f.rot);group.updateMatrixWorld(true)
}
export function surface(ds,s,point){
 let f=ds.faces[s],p=point.clone().sub(f.origin);
 const limit=f.limit??1;
 return {s,x:rd(clamp(p.dot(f.x)/f.width,-limit,limit)),y:rd(clamp(p.dot(f.y)/f.height,0,1))};
}
export function snapPoint(p,bs,skip,snap=true){
 let out=p.clone();if(!snap)return out;
 out.x=Math.round(out.x*10)/10;out.z=Math.round(out.z*10)/10;
 let best=.205;
 for(const b of bs){
  if(b.id===skip||flat(b))continue;
  for(let end of ends(b)){
   let delta=Math.hypot(p.x-end.x,p.z-end.z);
   if(delta<best){best=delta;out.snapped=true;out.x=end.x;out.z=end.z}
  }
 }
 return out;
}
export function segment(b,q,p,snap){
 let dx=p.x-q.x,dz=p.z-q.z,a=-Math.atan2(dz,dx)/d,w=Math.hypot(dx,dz);
 if(snap&&Math.abs(Math.round(a/45)*45-a)<4)a=Math.round(a/45)*45;
 b.a=turn(a);b.w=clamp(w,.35,5.6);
 const mid=q.clone().addScaledVector(axis(b),b.w*.5);
 b.x=mid.x;b.z=mid.z;
 return normalize(b);
}
export function onFloor(pos,bs){
 let y=0;
 for(let b of bs)if(b.t==='floor'){
  let rel=v(pos.x-b.x,0,pos.z-b.z);
  if(Math.abs(rel.dot(axis(b)))<=b.w/2+.03&&Math.abs(rel.dot(outside(b)))<=b.h/2+.03)y=Math.max(y,b.y+th);
 }
 return rd(y);
}
export function matching(b,bs){
 const n=outside(b),e=axis(b);let dist=-2.38,found=false;
 let best=10;
 for(let o of bs){
  if(o.id===b.id||!peak(o))continue;
  let dif=v(o.x-b.x,0,o.z-b.z),a=dif.dot(n);
  if(Math.abs(a)<.26||Math.abs(n.dot(outside(o)))<.994||Math.abs(e.dot(dif))>.2||Math.abs(b.w-o.w)>.2)continue;
  if(Math.abs(a)<best){best=Math.abs(a);dist=a;found=true}
 }
 if(!found){
  let l=v(b.x,0,b.z).dot(n);dist=l<-.02?2.36:-2.36;
  dist=Math.sign(dist)*clamp(2.94+Math.abs(l),1.2,2.38);
 }
 return {dist,found};
}
export function completeGable(b,bs,all=false,depth=null){
 const {dist,found}=matching(b,bs),n=outside(b),e=axis(b);
 const span=depth===null?dist:Math.sign(dist)*depth,mid=v(b.x,0,b.z).addScaledVector(n,span*.5);
 let added=[],id=nextID(bs);
 const add=(t,o)=>added.push(normalize({...createBlock(t,id++),flavor:b.flavor,...o}));
 if(all){
  if(!found){
   let back=v(b.x,0,b.z).addScaledVector(n,span);
   add(b.t==='port'?'gable':b.t,{x:back.x,z:back.z,y:b.y,a:b.a+180,w:b.w,h:b.h,r:b.r});
  }
  if(b.h>.25)for(let j of [-1,1]){
   let m=mid.clone().addScaledVector(e,b.w*j*.5);
   if(!bs.some(o=>o.t==='wall'&&Math.hypot(o.x-m.x,o.z-m.z)<.19))add('wall',{x:m.x,z:m.z,y:b.y,a:b.a+j*90,w:Math.abs(span)-.138,h:b.h});
  }
 }
 // Align the undersides with the slopes, and meet at the *upper* ridge.
 // For steep roofs a fixed horizontal overhang can eat the whole plate.
 const run=b.w/2,pitch=Math.atan2(b.r,run),c=Math.cos(pitch),s=Math.sin(pitch);
 const ridgeExtra=th*s/c;
 const slope=Math.hypot(run,b.r);
 const over=b.h>.2?Math.max(0,Math.min(.145/c,.28,b.h*.44/(s||1),5.6-slope-ridgeExtra)):0;
 const h=Math.min(5.6,slope+over+ridgeExtra);
 for(let j of [-1,1]){
  const m=mid.clone().addScaledVector(e,j*(run+over*c-h*c/2));
  add('roof',{x:m.x,z:m.z,y:b.y+b.h-over*s,w:Math.abs(span)+.42,h,a:b.a+90*j,pitch:pitch/d});
 }
 return added;
}

// Unroll the jamb and curved lintel into one continuous paintable surface.
function jamb(b){
 const H=b.h+b.r,d=Math.min(.402,b.w*.153,H*.187);
 const v=Math.max(d*.65,Math.min(1.34,H*.55,b.h+b.r*.57,b.w*.74)-d);
 return {d,v,length:2*v+Math.PI*d};
}
export function jambPose(f,x,y){
 const {d,v,length}=f.door,t=clamp(y,0,1)*length;
 const a=clamp((t-v)/d,0,Math.PI),c=Math.cos(a),s=Math.sin(a);
 const normal=f.x.clone().multiplyScalar(c).addScaledVector(f.y,-s);
 const up=f.x.clone().multiplyScalar(s).addScaledVector(f.y,c);
 const pos=f.origin.clone().addScaledVector(f.x,-d*c).addScaledVector(f.y,Math.min(t,length-t,v)+d*s).addScaledVector(f.z,(clamp(x,-1,1)-1)*th/2);
 const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.z.clone().negate(),up,normal));
 return {normal,pos,rot};
}
export function jambHit(ds,id,point){
 const f=ds.faces['i'+id];if(!f)return;
 const p=point.clone().sub(f.origin),x=p.dot(f.x),y=p.dot(f.y),z=p.dot(f.z),{d,v,length}=f.door;
 if(Math.abs(Math.hypot(x,Math.max(0,y-v))-d)>.054||z>.002||z< -th-.002)return;
 const t=y<v?(x<0?y:length-y):v+d*Math.atan2(y-v,-x);
 return {s:'i'+id,x:rd(clamp(1+2*z/th,-1,1)),y:rd(clamp(t/length,0,1))};
}

// A loose rectangular panel can snap to either side of an existing gable pair.
// Score in board coordinates, excluding seats already occupied by another slab.
export function fitGableRoof(panel,blocks,automatic=false){
 if(panel.t!=='roof'||tent(panel))return;
 let best,score=Infinity;
 for(const g of blocks){
  if(!peak(g)||g.r<=0)continue;
  const m=matching(g,blocks);
  if(!m.found||Math.abs(m.dist)>5.6)continue;
  for(const seat of completeGable(g,blocks)){
   const distance=Math.hypot(panel.x-seat.x,panel.z-seat.z);
   if(distance>(automatic?Math.max(.65,g.w*.32):Math.max(1.7,g.w*.67)))continue;
   const occupied=blocks.some(b=>b!==panel&&b.t==='roof'&&!tent(b)&&
    Math.hypot(b.x-seat.x,b.z-seat.z)<.24&&Math.abs(turn(b.a-seat.a))<8&&Math.abs(b.y-seat.y)<.2);
   if(occupied)continue;
   const cost=distance+Math.abs(turn(panel.a-seat.a))/360+Math.abs(panel.y-seat.y)*.035;
   if(cost>=score)continue;
   score=cost;
   const {x,y,z,a,w,h,pitch}=seat;
   best={x,y,z,a,w,h,pitch};
  }
 }
 return best;
}

// Give just the two door models a target across the empty arch. Keep the
// physical jamb and the scene behind it available to all other tools.
export function doorTarget(ds,ray,nearest){
 let hit;
 for(const b of ds.c.blocks){
  if(b.t!=='port')continue;
  const s=(ray.direction.dot(ds.faces['f'+b.id].z)>0?'b':'f')+b.id;
  const face=ds.faces[s],den=ray.direction.dot(face.z);
  if(den>-.03)continue;
  const distance=face.origin.clone().sub(ray.origin).dot(face.z)/den;
  if(distance<=0||distance>nearest+.018)continue;
  const local=ray.at(distance,v()).sub(face.origin);
  const x=local.dot(face.x),y=local.dot(face.y),{d,v:rise}=ds.faces['i'+b.id].door;
  if(y<-.025||Math.hypot(x,Math.max(0,y-rise))>d+.13)continue;
  hit={s,x:0,y:(rise+d)/2/face.height,doorFit:true};
  nearest=distance;
 }
 return hit&&{hit,nearest};
}
