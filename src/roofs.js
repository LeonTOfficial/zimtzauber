import {Vector2} from 'three';
import {clamp, createBlock, ends, nextID, normalize, rd, thickness, validateBlocks} from './freestyle.js';

// Work in the board's x,z plane. Each directed edge belongs to one face.
const diff=(a,b)=>a.clone().sub(b);
const mean=points=>points.reduce((s,p)=>s.add(p),new Vector2()).divideScalar(points.length);
const side=(a,b,p)=>diff(b,a).cross(diff(p,a));
const roundTrip=points=>points.map((a,i)=>[a,points[(i+1)%points.length]]);
const degrees=angle=>angle*180/Math.PI;
const angle=n=>degrees(Math.atan2(n.x,n.y));
function crosses([a,b],[c,d]){
 if(a===c||a===d||b===c||b===d)return false;
 return side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0&&
  ['x','y'].every(k=>Math.max(a[k],b[k])>=Math.min(c[k],d[k])&&Math.max(c[k],d[k])>=Math.min(a[k],b[k]));
}

// Clip against the inside of every wall. Every point in the remaining
// polygon sees the whole outline, so no triangle crosses another one.
function kernel(edges){
 let points=[[-8,-8],[8,-8],[8,8],[-8,8]].map(p=>new Vector2(...p));
 for(const [a,b] of edges){
  const next=[];
  const padding=.12*a.distanceTo(b);
  for(const [p,q] of roundTrip(points)){
   const u=side(a,b,p)-padding,v=side(a,b,q)-padding;
   if(u>=0)next.push(p);
   if((u>=0)!==(v>=0))next.push(p.clone().lerp(q,u/(u-v)));
  }
  points=next;
 }
 return points.length>=3?mean(points):null;
}
function describe(loop,all){
 const walls=loop.map(e=>e.wall);
 const level=Math.max(...walls.map(b=>b.y+b.h));
 if(walls.some(b=>level-b.y-b.h>.04))return;
 const ids=walls.map(b=>b.id).sort((a,b)=>a-b),key=ids.join('-');
 if(all.some(b=>b.t==='roof'&&b.footprint===key))return;
 const raw=loop.map(e=>e.from.p);
 if(new Set(raw).size!==raw.length)return;
 const outline=roundTrip(raw);
 if(outline.reduce((s,[a,b])=>s+a.cross(b),0)<.24||outline.some(a=>outline.some(b=>crosses(a,b))))return;
 // A long wall can be made from several biscuits.
 const corners=raw.filter((p,i)=>{
  const a=raw[(i+raw.length-1)%raw.length],b=raw[(i+1)%raw.length];
  return diff(p,a).normalize().dot(diff(b,p).normalize())<.999;
 });
 if(corners.length<3)return;
 const edges=roundTrip(corners);
 const rectangle=edges.length===4&&edges.every(([a,b],i)=>
  Math.abs(diff(a,b).normalize().dot(diff(corners[(i+2)%4],b).normalize()))<.045);
 const center=rectangle?mean(corners):kernel(edges);
 if(!center)return;
 const sides=edges.map(([a,b])=>{
  const mid=mean([a,b]),w=a.distanceTo(b),axis=diff(a,b).normalize(),out=new Vector2(-axis.y,axis.x);
  return {mid,w,axis,out,run:diff(mid,center).dot(out)};
 });
 if(sides.some(s=>s.run<.115))return;
 return {key,ids,level,center,sides,rectangle,flavor:walls[0].flavor};
}

export function footprints(blocks){
 const nodes=[],links=[];
 const join=(p,h)=>{
  const q=new Vector2(p.x,p.z);
  let u=nodes.find(o=>Math.abs(o.level-h)<=.04&&o.p.distanceTo(q)<.19);
  if(!u){u={p:q,level:h,count:1,edges:[]};nodes.push(u)}
  else u.p.lerp(q,1/++u.count);
  return u;
 };
 for(const wall of blocks){
  if(wall.t!=='wall'&&!(wall.t==='port'&&wall.r===0))continue;
  const [a,b]=ends(wall).map(p=>join(p,wall.y+wall.h));
  if(a===b||a.edges.some(e=>e.to===b))continue;
  const f={from:a,to:b,wall},r={from:b,to:a,wall};
  f.rev=r;r.rev=f;a.edges.push(f);b.edges.push(r);links.push(f,r);
 }
 // Ignore unfinished branches, including one drawn into a closed room.
 const leaves=nodes.filter(n=>n.edges.length===1);
 while(leaves.length){
  const e=leaves.pop().edges.pop();if(!e)continue;
  e.skip=e.rev.skip=true;
  const others=e.to.edges;others.splice(others.indexOf(e.rev),1);
  if(others.length===1)leaves.push(e.to);
 }
 for(const n of nodes)n.edges.sort((a,b)=>diff(a.to.p,n.p).angle()-diff(b.to.p,n.p).angle());
 const result=[];
 for(const start of links){
  if(start.skip||start.used)continue;
  const loop=[];let edge=start;
  while(!edge.used){
   edge.used=true;loop.push(edge);
   const adj=edge.to.edges;
   edge=adj[(adj.indexOf(edge.rev)+adj.length-1)%adj.length];
  }
  if(edge!==start||loop.length<3)continue;
  const plan=describe(loop,blocks);
  if(plan)result.push(plan);
 }
 return result;
}

export function roofDefaults(plan){
 const {sides,rectangle}=plan;
 const run=Math.min(...sides.map(s=>s.run));
 return {kind:rectangle?'gable':'tent',rotate:rectangle&&sides[0].w>sides[1].w,
  rise:Math.round(clamp(run*.84+.16,.65,2.4)*100)/100};
}

// The saved pieces have the same local coordinates as every other biscuit.
// The roof is laid out on the upper surface, then offset back to the
// underside expected by frame(). That keeps the seams together at the peak.
export function designRoof(plan,settings,blocks,glued=false){
 const {sides,center,level,flavor,key}=plan,{kind,rotate,rise}=settings;
 const pieces=[];let id=nextID(blocks);
 const add=(t,o)=>pieces.push({...createBlock(t,id++),flavor,glued,footprint:key,...o});
 const panel=(m,out,run,w,pitch,tip)=>{
  const c=Math.cos(pitch),s=Math.sin(pitch),h=run/c;
  const pos=m.clone().addScaledVector(out,-thickness*s-run/2);
  add('roof',{w,h,a:angle(out),x:pos.x,z:pos.y,y:level+rise-h*s-thickness*c,
   pitch:degrees(pitch),...(tip==null?{}:{tip:rd(tip/w)})});
 };
 if(kind==='gable'&&plan.rectangle){
  const i=+rotate,front=sides[i],width=(front.w+sides[i+2].w)/2,depth=(sides[1-i].w+sides[3-i].w)/2;
  // Exact slope from the outer ridge to the wall contact, accounting for thickness.
  const run=width/2,pitch=Math.atan2(rise,run)-Math.asin(thickness/Math.hypot(run,rise));
  const r=run*Math.tan(pitch);
  for(const j of [i,i+2]){
   const {mid,out}=sides[j];
   add('triangle',{x:mid.x,z:mid.y,y:level,a:angle(out),w:width,r,h:0});
  }
  for(const j of [-1,1]){
   const out=front.axis.clone().multiplyScalar(j),reach=run+Math.min(.21,run*.32);
   panel(center.clone().addScaledVector(out,reach),out,reach,Math.min(5.6,depth+.44),pitch);
  }
 }else{
  const k=Math.min(1.32,1+.23/Math.max(...sides.map(s=>s.run)),5.6/Math.max(...sides.map(s=>s.w)));
  for(const {mid,axis,out,w,run} of sides){
   const base=diff(mid,center).multiplyScalar(k).add(center);
   panel(base,out,k*run,k*w,Math.atan2(rise-.16,run),diff(center,base).dot(axis));
  }
 }
 // Never silently clamp a single facet away from its neighbours.
 if(!validateBlocks(pieces))return [];
 return pieces.map(normalize);
}

// Respect the minimum gable and maximum slab sizes before displaying a slider.
// Heights are expressed in whole millimetres, just like the editor.
export function roofRange(plan,settings,blocks){
 const fits=n=>designRoof(plan,{...settings,rise:n/100},blocks).length>0;
 let min=60,max=300;
 while(min<=max&&!fits(min))min++;
 if(min>max)return null;
 while(max>min&&!fits(max))max--;
 return {min,max};
}
