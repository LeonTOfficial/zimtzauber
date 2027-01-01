import {addEdges} from './edges.js';
import {ridges,icingHeight} from './ridge.js';
import {zwItems,zwColors,initZimtwerk,makeZimtwerk} from './zimtwerk.js';
import butterUrl from './media/butter.webp';
import honeyUrl from './media/honey.webp';
import {jambPose,registerBlock,top,tile} from './freestyle.js';
import {platter} from './platter.js';
import {bakedPanel} from './dough.js';
import {icingTube,royalMaterial} from './royal.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sweet} from './sweets.js';
import {pine} from './pines.js';
import biscuitUrl from './media/biscuit.webp';
import biscuitN from './media/biscuit-n.webp';
import oakUrl from './media/wood.webp';
import oakN from './media/wood-n.webp';

export const V=(...a)=>new T.Vector3(...a), pi=Math.PI;
const tau=pi*2, sin=Math.sin,cos=Math.cos, mats=new Map(), partCache=new Map();
export function randomSeed(n=36){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function mat(c,r=.52,m=0){let k=c+':'+r+':'+m;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}));return mats.get(k)}
export const palette=['#d72232','#fff4da','#f79ab3','#f5b531','#26a67b','#64bded','#75402d'];
export const flavours=['Honig','Kakao','Karamell'];
export const items={...zwItems,chimney:['Kamin',1],
 peppermint:['Bonbon',.39],cane:['Zuckerstange',.95],heart:['Herz',.41],drop:['Geleedrop',.31],lentil:['Schokolinse',.24],star:['Stern',.44],man:['Männchen',.9],flake:['Flocke',.49],pine:['Tanne',1.33],
 pretzel:['Brezel',.45],choco:['Schokolade',.41],mallow:['Marshmallow',.5],bow:['Schleife',.47],snow:['Schneetanne',1.12],pearl:['Perle',.14],window:['Fenster',.77],door:['Tür',1.28],wreath:['Kranz',.51],
 nonpareil:['Streuseltaler',.35],berry:['Himbeere',.355],domino:['Domino',.46],ivory:['Brezel weiß',.44],cat:['Katze',.54],bear:['Gummibär',.49]
};
export const defaultColors={...zwColors,chimney:6,peppermint:0,cane:0,heart:0,drop:4,lentil:5,star:3,man:6,flake:1,pine:4,pretzel:6,choco:6,mallow:2,bow:0,snow:1,pearl:3,window:3,door:6,wreath:4,nonpareil:6,berry:2,domino:3,ivory:1,cat:6,bear:3};
export const recipes=['Zimthütte','Zuckertraum','Winterwald','Knusperzelt','Leeres Brett'];
export const cfg0={aframe:false,step:-1,base:false,w:3.26,d:2.86,h:2.03,r:1.55,flavor:0,walls:true,roof:true,windows:true,door:true,chimney:true,trim:true,icing:true,garden:true,theme:0,night:false};
export function recipe(i=0){
 let c={...cfg0},parts=[];
 if(i===1)Object.assign(c,{theme:1,w:3.04,h:2.23,r:1.37,d:2.68,flavor:2});
 if(i===2)Object.assign(c,{theme:2,w:2.78,h:2.14,r:1.93,d:2.92,flavor:1,night:true});
 if(i===3)Object.assign(c,{aframe:true,base:true,chimney:false,h:.112,r:3.04,w:3.58,d:3.17});
 if(i===4)Object.assign(c,{chimney:false,door:false,windows:false,trim:false,icing:false,garden:false,walls:false,roof:false});
 const {theme:t,w,d,r,h}=c;
 const add=(type,s,x,y,size,color,rot=0)=>parts.push({type,s,x,y,size,color,rot});
 const sign=t===1?2:t===2?5:0;
 if(i<=3){
  for(const s of ['front','back']){
   add(t===2?'flake':'heart',s,0,i===3?1.622:1.345,.55,t===2?1:sign);
   for(let j of [-1,1]) add('peppermint',s,(i===3?.34:.68)*j,i===3?1.429:.785,.305,sign,j*15);
  }
  if(i!==3)for(const s of ['left','right']){
   add(t===1?'heart':'peppermint',s,0,.49,.35,sign);
   for(let j of [-1,1])add('heart',s,.51*j,.765,.205,sign);
  }
  let colors=[[0,4,3,0,5,4,0,3,4,0,2,4,3],[2,5,1,2,3,1,5,2],[5,1,3,1,5,4,1]][t];
  for(let f of ['roofR','roofL']){
   for(let row=0;row<4;row++){
    for(let n=0;n<6;n++){
     let x=(n-2.5)/3, y=(row+.46)/4;
     if(c.chimney&&f==='roofR'&&row>=2&&n>=3&&n<5)continue;
     add(i===3?['drop','lentil','heart','peppermint'][(n+row)%4]:row===0&&n%2===0?'peppermint':'lentil',f,x,y,row===0&&n%2===0?.252:.195,row===0&&n%2===0?sign:colors[(n+row*2)%colors.length],n*15);
    }
   }
  }
  for(const s of ['roofR','roofL']){
   const pts=Array.from({length:41},(_,j)=>[-.88+j*.044,.292+.012*Math.sin(j*Math.PI/5)]);
   parts.push({type:'sprinkles',s,pts,size:.052,color:1});
  }
  const dot=(type,x,z,size,col,rot=0)=>add(type,'ground',x,-z,size,col,rot);
  dot('man',1.45,d/2+.42,.94,6,13);
  dot('cane',-1.42,d/2+.37,1.07,sign,14);
  dot('cane',2.24,.58,1.01,sign,-12);
  for(let j of [-1,1])for(let n=0;n<3;n++)dot('drop',j*(.57+n*.265),d/2+.255+.07*(n%2),.225,colors[(n+(j>0?0:3))%colors.length]);
 }
 return {cfg:c,parts,name:i===0?'Mein Lebkuchenhaus':recipes[i]};
}
let oak,breads,rich;
export const doughMaterial=i=>rich[i];
export function freeTile(b){return tile(b,rich[b.flavor])}
function breadMesh(p,flavor,w,h,r,t,seed){
 let g=bakedPanel(w,h,r,t,seed,false);
 return mesh(p,g,rich[flavor]);
}
const cream=royalMaterial(0xfffcf6), pure=mat(0xfffafa,.68), gold=mat(0xffbf43,.24,.53);
export async function initMaterials(){
 const loader=new T.TextureLoader();
 await initZimtwerk();
 const [map,normalMap,wood,woodN,honey,butter]=await Promise.all([biscuitUrl,biscuitN,oakUrl,oakN,honeyUrl,butterUrl].map(url=>loader.loadAsync(url)));
 for(const tex of [map,normalMap,wood,woodN]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8}
 honey.anisotropy=butter.anisotropy=8;honey.colorSpace=butter.colorSpace=T.SRGBColorSpace;
 rich=[0xdcbcaa,0xa68375,0xffebce].map((c,i)=>{
  const surface=i===1?honey:butter;
  let m=new T.MeshStandardMaterial({map:surface,normalMap,bumpMap:surface,bumpScale:.0023,normalScale:new T.Vector2(.92,.92),roughness:.67,vertexColors:true,color:c});
  if(i===2)m.emissive.setHex(0x180902);
  return m;
 });
 map.colorSpace=wood.colorSpace=T.SRGBColorSpace;
 oak=new T.MeshStandardMaterial({map:wood,normalMap:woodN,normalScale:new T.Vector2(.65,.65),roughness:.43});
 breads=[0xfff3dd,0x885149,0xffcb93,0x733727].map((c,i)=>new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.93,.93),color:c,roughness:.81}));
 if(breads[2])breads[2].emissive.setHex(0x401c09);
}
export function attach(p,o,x=0,y=0,z=0){o.position.set(x,y,z);p.add(o);return o}
function group(p,...xyz){return attach(p,new T.Group(),...xyz)}
function mesh(p,g,m,...xyz){let o=attach(p,new T.Mesh(g,m),...xyz);o.castShadow=o.receiveShadow=true;return o}
const ballGeo=new T.SphereGeometry(1,16,12), micro=new T.SphereGeometry(1,8,6);
function ball(p,m,x,y,z,rx,ry=rx,rz=rx){let o=mesh(p,rx<.045?micro:ballGeo,m,x,y,z);o.scale.set(rx,ry,rz);return o}
function uvWorld(g,k=3.12,a=0,b=0){
 const {position:p,normal:n,uv:u}=g.attributes;
 for(let j=0;j<p.count;j++){
  const id=g.type==='RoundedBoxGeometry'?Math.floor(6*j/p.count/2):Math.abs(n.getZ(j))>.65?2:Math.abs(n.getX(j))>.68?0:1;
  u.setXY(j,(id===0?p.getZ(j):p.getX(j))/k+a,(id===1?-p.getZ(j):p.getY(j))/k+b);
 }
 return g;
}
function box(p,m,x,y,z,w,h,d,r=.02){
 const g=new RoundedBoxGeometry(w,h,d,3,r);
 if(m.map)uvWorld(g,m===oak?5.8:3.12,x+.31,z+y+.16);
 return mesh(p,g,m,x,y,z);
}
function slab(p,m,points,t,r,z){
 let s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:t-2*r,bevelSegments:4,bevelSize:r,bevelThickness:r,curveSegments:12});
 if(m.map)uvWorld(g,3.12,.33,.13);
 return mesh(p,g,m,0,0,z-t+r);
}
function tube(p,m,pts,r=.036,round=false,steps=0){
 if(pts.length<2)return ball(p,m,...pts[0],r);
 let g=icingTube(pts,r,steps);
 return mesh(p,g,m);
}
function strip(p,m,f,n,r,round=false){let pts=[];for(let i=0;i<=n;i++)pts.push(f(i/n,i));return tube(p,m,pts,r,round,Math.max(8,n*2))}
function ring(p,m,x,y,z,r,w){mesh(p,new T.TorusGeometry(r,w,10,52),m,x,y,z)}
function arcPts(w,h){
 let a=[[-w/2,-h/2],[w/2,-h/2]];
 for(let i=0;i<=32;i++)a.push([w*.5*cos(pi*i/32),h/2-w*.5+w*.5*sin(pi*i/32)]);
 return a;
}
// A frosted sugar pane, warm centre and a soft halo that follows each window.
const glass={};
function sugarGlass(night){
 if(glass[night])return glass[night];
 const n=128,noise=randomSeed(51),rgba=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n*2-1,v=y/n*2-1,j=4*(y*n+x);
  let b=Math.min(1,Math.max(0,1.04-.62*u*u-.61*v*v+.17*v+.034*noise()));
  rgba.set([139+115*b,17+112*b*b,2+23*b*b*b,255],j);
 }
 const map=new T.DataTexture(rgba,n,n);map.needsUpdate=true;map.magFilter=T.LinearFilter;
 const m=new T.MeshStandardMaterial({color:0xb84c10,roughness:.27,emissive:0xffe6bf,emissiveMap:map,emissiveIntensity:night?4.7:1.55});
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,176,70,1)');g.addColorStop(.37,'rgba(255,149,47,.65)');g.addColorStop(.65,'rgba(255,124,27,.21)');g.addColorStop(1,'rgba(255,96,24,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const halo=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:night?.63:.104,blending:T.AdditiveBlending,depthWrite:false});
 return glass[night]={m,halo};
}
function arch(p,door,t,night){
 const w=door?.82:.61,h=door?1.31:.761;
 const shape=arcPts(w,h);
 slab(p,breads[3],shape,.077,.022,.062);
 if(!door){
  const {m,halo}=sugarGlass(night);
  let win=slab(p,m,arcPts(w-.105,h-.11),.037,.015,.08);
  const a=win.geometry.attributes.position,f=win.geometry.attributes.uv;
  for(let i=0;i<a.count;i++)f.setXY(i,.5+a.getX(i)/w,.5+a.getY(i)/h);
  mesh(p,new T.PlaneGeometry(1.47,1.6),halo,0,0,.153).castShadow=false;
  box(p,cream,0,0,.106,.045,h-.044,.055);
  box(p,cream,0,-.015,.108,w-.06,.046,.054);
  box(p,cream,0,-h/2,.095,w+.158,.079,.185,.039);
  for(let i=0;i<8;i++)ball(p,pure,(i-3.5)*.084,-h/2+.032,.125,.064,.041,.067);
 }else{
  slab(p,breads[1],arcPts(w-.1,h-.07),.05,.021,.088);
  for(let i=-2;i<=2;i++){
   let x=i*.124;
   box(p,breads[3],x,-.12,.083,.012,.98-.08*x*x,.018,.006);
  }
  ball(p,gold,.245,-.15,.146,.069);
  box(p,breads[3],0,-h*.5,.155,1.01,.115,.39,.042);
  box(p,cream,0,-h*.5+.053,.157,.997,.042,.38,.021);
  attach(p,object3d('wreath',t===1?2:4,false),0,.193,.114).scale.setScalar(.53);
 }
 tube(p,cream,shape.slice(1).concat([shape[0]]).map(([x,y])=>[x,y,.081]),door?.053:.038,true,66);
 if(door){
  for(let j=0;j<2;j++)for(let i=0;i<7;i++)ball(p,cream,(j-.5)*(w+.201),-.52+i*.154,.044,.035);
  for(let i=0;i<=10;i++)ball(p,cream,.511*cos(pi*i/10),h/2-w*.5+.511*sin(pi*i/10),.047,.034);
 }
}
function wreath(p,col){
 let leaf=mat(col===2?0xd4769e:0x146249,.6);ring(p,leaf,0,.02,.083,.362,.096);
 for(let i=0;i<32;i++){
  let a=tau*i/32;
  let o=ball(p,i%2?leaf:mat(col===2?0xefa1bc:0x298352),.375*cos(a),.02+.375*sin(a),.153,.108,.059,.067);
  o.rotation.z=a+.62;
  if(i%4===0)ball(p,mat(0xd91d35,.29),.356*cos(a),.02+.356*sin(a),.209,.057);
 }
 let bow=sweet('bow');attach(p,bow,0,-.305,.199);bow.scale.setScalar(.57);
}
export function bake(root){
 root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert();
 const sets=new Map();
 root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;
  let k=o.material.uuid+Object.keys(o.geometry.attributes).sort().join();
  if(!sets.has(k))sets.set(k,[]);
  sets.get(k).push(o);
 });
 let batch=new T.Group();
 for(let chunks of sets.values()){
  const gs=chunks.map(o=>{
   let g=o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
   if(!g.index){let a=g.attributes.position.count;let n=a>65535?new Uint32Array(a):new Uint16Array(a);for(let i=0;i<a;i++)n[i]=i;g.setIndex(new T.BufferAttribute(n,1))}
   return g;
  });
  const result=mergeGeometries(gs,false);
  result.userData.owned=true;
  const obj=mesh(batch,result,chunks[0].material);
  if(obj.material.transparent)obj.castShadow=false;
 }
 return batch;
}
// A cut-to-fit cookie chimney with a dark opening and piped snow cap.
function chimney(p){
 const rand=randomSeed(132);
 box(p,breads[0],0,.378,0,.49,.79,.49,.025);
 for(const j of [-1,1]){
  for(let n=0;n<3;n++){
   const h=.225+n*.191;
   box(p,breads[1],0,h,j*.245,.46,.014,.011,.005);
   box(p,breads[1],j*.245,h,0,.011,.014,.46,.005);
   box(p,breads[1],n%2?.09:-.07,h-.092,j*.245,.012,.175,.011,.004);
   box(p,breads[1],j*.245,h-.092,0,.011,.175,.012,.004);
  }
  for(const k of [-1,1])strip(p,cream,t=>[j*.229,.77*t,k*.229],9,.032);
 }
 box(p,breads[1],0,.785,0,.604,.125,.604,.034);
 box(p,mat(0x371b10,.91),0,.851,0,.396,.013,.396,.006);
 for(let i=0;i<48;i++){
  const t=i*pi/24,x=cos(t),z=sin(t),r=.246/Math.max(Math.abs(x),Math.abs(z));
  ball(p,cream,r*x,.86,r*z,.073,.059+rand()*.04,.073);
  if(i%5===1)ball(p,cream,r*x*1.14,.818,r*z*1.14,.052,.09+rand()*.08,.052);
 }
}
// The foot follows the surface slope. Only the base is bevelled; the
// shaft stays upright and the cap stays level however the roof is rotated.
function mountChimney(o,f,rot,size){
 const tilt=Math.min(3.2,Math.hypot(f.z.x,f.z.z)/Math.max(.05,f.z.y));
 const angle=rot*pi/180;
 o.rotation.set(0,Math.atan2(-f.x.z,f.x.x)+angle,0);
 o.scale.setScalar(size);
 const key=tilt+':'+rot;
 if(o.userData.slope===key)return;
 o.userData.slope=key;
 o.traverse(m=>{
  if(!m.isMesh)return;
  if(!m.geometry.userData.owned){
   m.geometry=m.geometry.clone();m.geometry.userData.owned=true;
   m.geometry.userData.original=m.geometry.attributes.position.clone();
  }
  const geo=m.geometry,src=geo.userData.original,dst=geo.attributes.position;
  for(let i=0;i<src.count;i++){
   const z=src.getZ(i)*cos(angle)-src.getX(i)*sin(angle);
   const y=src.getY(i),t=Math.min(1,Math.max(0,y/.25));
   dst.setY(i,y+tilt*(.266*t-z*(1-t)));
  }
  dst.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
 });
}
export function object3d(type,col,night=false){
 if(type.startsWith("zw"))return makeZimtwerk(type,col);
 let key=type+':'+col+':'+(type==='window'?night:'');
 if(partCache.has(key))return partCache.get(key).clone();
 let p=new T.Group();
 if(type==='chimney')chimney(p);
 else if(type==='pine'||type==='snow')p.add(pine(type==='pine'?'green':'snow'));
 else if(type==='pearl')ball(p,col===3?gold:mat(palette[col],.2),0,0,.43,.5);
 else if(type==='window'||type==='door')arch(p,type==='door',0,night);
 else if(type==='wreath')wreath(p,col);
 else p.add(sweet(type,col===defaultColors[type]?null:palette[col]));
 let o=bake(p);
 o.traverse(m=>{if(m.isMesh)m.geometry.userData.owned=false});
 partCache.set(key,o);return o.clone();
}
function board(p,R){platter(p,R,oak)}
export function dimensions(c){
 let W=c.w/2,D=c.d/2,H=c.h,A=Math.atan2(c.r,W),R=Math.max(3.045,Math.hypot(W,D)+.856),Z=D+.249,L=(W+(c.aframe?.05:.242))/cos(A),Y=H+c.r,S=sin(A),C=cos(A);
 let faces={};
 function face(s,pt,ex,ey,width,height){
  let x=V(...ex),y=V(...ey),z=x.clone().cross(y),origin=V(...pt);
  faces[s]={origin,x,y,z,width,height,rot:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
 }
 face('ground',[0,0,0],[1,0,0],[0,0,-1],1,1);
 if(c.blocks){
  const ds={W,D,H,A,R:3.47,Z,L,Y,S,C,faces,c,free:true};
  for(let b of c.blocks)registerBlock(ds,b);
  ridges(ds);return ds;
 }
 for(let j of [-1,1]){
  face(j===1?'front':'back',[0,0,j*D],[j,0,0],[0,1,0],W,H);
  face(j===1?'right':'left',[j*W,0,0],[0,0,-j],[0,1,0],D,H);
  face(j===1?'roofR':'roofL',[j*(L*C+.164*S),Y-L*S+.164*C,0],[0,0,-j],[-j*C,S,0],Z,L);
 }
 faces.front.peakHeight=faces.back.peakHeight=c.r;
 for(const key of ['front','back'])addEdges(faces,key,2*W,H,c.r,.179);
 for(const key of ['left','right'])addEdges(faces,key,2*(D-.168),H,0,.174);
 for(const key of ['roofR','roofL'])addEdges(faces,key,2*Z,L+.036,0,.164);
 const ds={W,D,H,A,R,Z,L,Y,S,C,faces,c};ridges(ds);return ds;
}
export function placeAnchor(ds,s,x,y,offset=0){
 let f=ds.faces[s];
 if(f.door){
  const {pos,normal}=jambPose(f,x,y);
  return pos.addScaledVector(normal,.01+offset);
 }
 let h=y*f.height;
 if(s!=='ground')offset+=.011;
 let base=ds.c.base&&s!=='ground'?.14:0;
 if(ds.c.base&&s==='ground'&&Math.abs(x)<ds.W+.16&&Math.abs(y)<ds.D+.16)base=.14;
 if((s==='front'||s==='back')&&y>1)h=ds.H+(y-1)*ds.c.r;
 return f.origin.clone().add(V(0,base,0)).addScaledVector(f.x,x*f.width).addScaledVector(f.y,h).addScaledVector(f.z,offset);
}
export function anchor(ds,s,pt){
 let f=ds.faces[s],v=pt.clone().sub(f.origin),x=v.dot(f.x)/f.width,y=v.dot(f.y)/f.height;
 if((s==='front'||s==='back')&&y>1)y=1+(y-1)*ds.H/ds.c.r;
 return {s,x,y};
}
function axes(p,f){let o=group(p);o.position.copy(f.origin);o.quaternion.copy(f.rot);return o}
export function buildPlan(ds){
 let {W,D,H,Y,c}=ds,w=W-.066,d=D-.068;
 let list=[{label:'Bodenplatte',id:'base',lines:[],yaw:.48,elev:.72}];
 for(let j of [-1,1])list.push({label:j<0?'Rückwand':'Vorderwand',id:j<0?'back':'front',lines:[[[-w,.021,j*d],[w,.021,j*d]]],yaw:.31,elev:.81});
 if(!c.aframe)for(let j of [-1,1]){
  let x=w*j;
  list.push({label:j<0?'Linke Wand':'Rechte Wand',id:j<0?'left':'right',lines:[[[x,H,-D+.158],[x,.028,-D+.158]],[[x,.028,-D+.158],[x,.028,D-.158]],[[x,.028,D-.158],[x,H,D-.158]]],yaw:j*1.24,elev:.51});
 }
 for(let j of [-1,1]){
  let x=W*j;
  list.push({label:j<0?'Linke Dachhälfte':'Rechte Dachhälfte',id:j<0?'roofL':'roofR',lines:[[[0,Y,-d],[x,H,-d]],[[x,H,-d],[x,H,d]],[[x,H,d],[0,Y,d]]],yaw:j*1.11,elev:.62});
 }
 return list;
}
export function assembly(i){
 let s=recipe(i);s.name=recipes[i];s.parts=[];
 Object.assign(s.cfg,{step:0,base:true,windows:false,door:false,chimney:false,trim:false,icing:false,garden:false,night:false});
 s.glue=[];
 return s;
}
export function beadLine(p,start,end,rad=.08){
 let a=V(...start),b=V(...end);
 strip(p,cream,t=>a.clone().lerp(b,t).add(V(0,.004*sin(26*t),.003*cos(33*t))).toArray(),28,rad,true);
}
function lineIcing(p,bread,ds,placed){
 const {W,D,H,c,Y,A,R,L,Z,S,C,faces}=ds,rand=randomSeed(9108);
 const accent=mat([0xbf1425,0xf880a0,0x218991][c.theme],.36);
 for(const face of ['front','back','left','right']){
  if(!placed.has(face))continue;
  const gable=face==='front'||face==='back';
  const f=faces[face],w=f.width,panel=axes(p,f);
  if(gable){
   breadMesh(panel,c.flavor,W*2,H,c.r,.179,face==='front'?394:199);
  }else breadMesh(panel,c.flavor,2*(D-.168),H,0,.174,face==='right'?77:120);
  if(c.trim&&c.aframe){
   for(let j of [-1,1])strip(panel,cream,t=>[j*t*(w-.094),Y-.303-c.r*t*(w-.094)/W+.058*cos(t*16*pi),.018],50,.036,true);
   strip(panel,cream,t=>[(t*2-1)*W,.045,.02],28,.071,true);
  }
  if(c.trim&&!c.aframe){
   strip(panel,cream,t=>[w*(2*t-1),.061+.009*sin(t*34),.031],20,.068);
   strip(panel,cream,t=>[w*(2*t-1),.249+.066*cos(16*pi*t),.013],48,.024);
   for(let j=0;j<8;j++)ball(panel,cream,(2*(j+.5)/8-1)*w,.318,.017,.031);
   if(gable){
    for(let j of [-1,1]){
     strip(panel,cream,t=>[j*t*(w-.12),Y-.341-c.r*t*(w-.12)/W+.058*cos(t*12*pi),.018],40,.029,true);
     for(let i=0;i<6;i++)ball(panel,cream,j*(i+.48)/6*(w-.12),Y-.468-c.r*(i+.48)/6*(w-.12)/W,.017,.035);
     strip(panel,cream,t=>[j*(W-.018),.05+t*(H-.05),-.053],12,.103,true);
     for(let i=0;i<11;i++){
      let m=i%2?accent:cream;
      ball(panel,m,j*(W-.02),.092+i*(H-.14)/10,-.01,.108,.103,.109);
     }
    }
    for(let j of [-1,1]){
     const curls=[[.023,.828],[.24,.879],[.47,.949],[.699,.931],[.8,.841],[.749,.799],[.655,.829],[.674,.881]];
     strip(panel,cream,t=>[j*t*.90,H*(.758+.021*sin(t*pi*3)),.015],27,.016,true);
     tube(panel,cream,curls.map(([x,y])=>[j*x*w*.625,H*y,.025]),.027,true,44);
     for(let i=0;i<4;i++)ball(panel,cream,j*(.18+i*.102),H*.859+.078*sin((i-1)*.84),.02,.022);
    }
    for(let i=0;i<9;i++){
     let x=(i/8-.5)*1.21;ball(panel,cream,x,H+.005+.105*(1-cos(x*4.6)),.025,.032);
    }
   }else{
    strip(panel,cream,t=>[(w-.073)*(2*t-1),H-.279+.068*cos(8*pi*t),.022],40,.035,true);
   }
  }
  if(c.door&&face==='front'){
   let door=group(panel,0,.667,.003);
   door.scale.setScalar((c.aframe?.88:Math.min(1,c.h/1.82)));arch(door,true,c.theme,c.night);
   door.position.y*=door.scale.x;
  }
  if(c.windows)for(let j of [-1,1]){
   let window=group(panel,j*w*(c.aframe?.483:gable?.657:.5),c.aframe?.617:H*.469,.008);window.scale.setScalar(c.aframe?.78:Math.min(1,w/1.48,c.h/1.88));arch(window,false,c.theme,c.night);
  }
  if(face==='back'&&c.windows&&!c.aframe){let window=group(panel,0,H*.5,.008);window.scale.setScalar(.85);arch(window,false,c.theme,c.night)}
 }
 if(!c.roof)return;
 for(let f of ['roofR','roofL']){
  if(!placed.has(f))continue;
  let panel=axes(p,faces[f]);
  breadMesh(panel,c.flavor,2*Z,L+.036,0,.164,f==='roofR'?791:663);
  if(c.icing){
   for(let y=0;y<4;y++)strip(panel,cream,t=>[(t*2-1)*(Z-.022),L*((y+.91)/4)+.116*(1.0-Math.pow(Math.abs(sin(6*pi*t)),.61)*1.75),.009+.004*sin(63*t)],84,.037,true);
   for(let j of [-1,1]){
    strip(panel,cream,t=>[(Z-.008)*j+.008*sin(t*42),t*L,.014+.011*sin(55*t)],57,.092,true);
    for(let i=0;i<=22;i++){
     let y=i*L/22;
     ball(panel,cream,(Z-.016)*j,y,.023,.099+.017*rand(),.115,.096);
     if(i%2===0)ball(panel,i%4===0?accent:gold,(Z+.053)*j,y,.085,.052);
    }
   }
   strip(panel,cream,t=>[(t*2-1)*Z,.014,.021+.015*sin(35*t)],45,.104,true);
   for(let i=0;i<34;i++){
    let x=(2*i/33-1)*Z;
    if(c.aframe)continue;
    const length=.085+rand()**2*.245;
    ball(panel,cream,x,.026,.009,.118,.123,.119);
    const drip=group(panel,x,-.011,.013);
    drip.rotation.x=Math.atan2(C,S);
    ball(drip,cream,0,-length*.54,0,.046+rand()*.041,length*.79,.058);
   }
  }
 }
 if(c.icing){
  strip(p,cream,t=>[0,Y+.178+.007*sin(t*52),Z*(2*t-1)],54,.126,true);
  for(let i=0;i<=12;i++){
   let z=Z*(2*i/12-1);
   ball(p,cream,0,Y+.184,z,.152,.153,.151);
   let col=[[0,4,0,3,4],[2,5,1,2,3],[5,1,3,1,4]][c.theme][i%5];
   ball(p,mat(palette[col],.29),0,Y+.293,z,.119,.122,.118);
  }
  for(const j of [-1,1]){
   let b=attach(p,object3d('peppermint',[0,2,5][c.theme]),0,Y+.106,j*(Z+.083));b.scale.setScalar(.395);b.rotation.y=j<0?pi:0;
  }
 }
 if(c.chimney&&!c.aframe){
  let x=W*.51,z=-D*.411,top=Y+.41,bottom=Y-c.r*.74;
  box(p,bread,x,(top+bottom)/2,z,.513,top-bottom,.558,.043);
  for(let j of [-1,1]){
   for(let l of [-1,1])strip(p,cream,t=>[x+j*.235,bottom+(top-bottom)*t,z+l*.253],6,.042);
   for(let k=0;k<4;k++){
    box(p,breads[1],x,top-.168-k*.219,z+j*.28,.485,.013,.012);
    box(p,breads[1],x+j*.258,top-.168-k*.219,z,.012,.013,.519);
   }
  }
  box(p,breads[1],x,top,z,.631,.126,.666,.035);
  box(p,breads[3],x,top+.051,z,.366,.052,.408);
  for(let i=0;i<40;i++){
   let a=tau*i/40,s=.259/Math.max(Math.abs(cos(a)),Math.abs(sin(a)));
   ball(p,cream,x+s*cos(a),top+.082,z+s*sin(a),.089,.072+rand()*.044,.09);
   if(i%4===0)ball(p,cream,x+s*cos(a),top+.003,z+s*sin(a),.078,.17*rand()+.04,.082);
  }
 }
}
function garden(p,ds){
 const {W,D,R,c}=ds;
 const pos=[[ -.747,.386,1.82],[.72,-.34,1.625],[-.512,-.649,1.12],[.39,-.774,.91]];
 pos.forEach(([x,z,k],i)=>{
  let tree=attach(p,object3d(i===2||c.theme===2?'snow':'pine'),x*R,0,z*R);tree.scale.setScalar(k);
 });
 if(c.door&&c.walls){
  let n=4;
  for(let i=0;i<n;i++){
   let z=D+.413+((R-D-.913)/(n-1))*i;
   let tile=box(p,breads[i%2?1:0],.02*sin(i*2),.034,z,.56-.031*i,.066,.193,.032);
   tile.rotation.y=.041*cos(i*3);
   for(let j of [-1,1])ball(p,cream,j*(.362-.017*i),.056,z,.087,.067,.088);
  }
 }
}
function baseDough(p,c){
 const m=breadMesh(p,c.flavor,c.w+.32,c.d+.32,0,.143,139);
 m.rotation.x=-pi/2;m.position.set(0,.141,c.d/2+.16);
}
export function structure(ds){
 const {c}=ds;
 const plan=buildPlan(ds),placed=new Set(plan.slice(0,c.step<0?plan.length:c.step).map(k=>k.id));
 let p=new T.Group();board(p,ds.R);if(ds.free)return bake(p);
 if(c.base&&placed.has('base')){
  baseDough(p,c);
 }
 let model=group(p,0,c.base?.14:0,0);
 if(c.base&&c.walls){
  for(const step of plan)if(placed.has(step.id)&&(!step.id.startsWith('roof')||c.roof))for(let line of step.lines){
   if(step.id.startsWith('roof')&&line[0][2]===line[1][2]){
    // Keep the visible bead just outside the rounded gable, below the overhang.
    beadLine(model,...line.map(([x,y,z])=>[x,y-.032,Math.sign(z)*(ds.D+.032)]),.091);
   }else beadLine(model,...line,.106);
  }
  if(placed.has('roofR')&&c.roof)beadLine(model,[0,ds.Y+.159,-ds.Z],[0,ds.Y+.159,ds.Z],.092);
 }
 if(ds.c.walls)lineIcing(model,breads[ds.c.flavor],ds,placed);
 if(ds.c.garden)garden(p,ds);
 return bake(p);
}
export function visible(ds,s){if(ds.free)return !!ds.faces[s];s=ds.faces[s]?.edge||s;return s==='ground'||(!(ds.c.aframe&&(s==='left'||s==='right'))&&ds.c.walls&&(!s.startsWith('roof')||ds.c.roof))}
function zwDoorWidth(o){
 if(!o.userData.doorWidth){
  const bounds=new T.Box3();
  for(const mesh of o.children)bounds.union(mesh.geometry.boundingBox);
  o.userData.doorWidth=bounds.max.x-bounds.min.x;
 }
 return o.userData.doorWidth;
}
export function mount(ds,p,o){
 let {s,x,y,rot,size,type}=p;
 o.position.copy(placeAnchor(ds,s,x,y,icingHeight(ds.parts,p,ds.faces[s])-.002));o.quaternion.copy(ds.faces[s].door?jambPose(ds.faces[s],x,y).rot:ds.faces[s].rot);

 const opening=p.doorFit&&/^[fb]\d+$/.test(s)&&ds.faces['i'+s.slice(1)]?.door;
 if(opening&&(type==='door'||type==='zw12')){
  const {d,v}=opening,f=size/items[type][1];
  o.position.copy(placeAnchor(ds,s,0,(v+d)/2/ds.faces[s].height,-.036));
  o.rotateZ(rot*pi/180);
  const w=type==='door'?.82:zwDoorWidth(o),h=type==='door'?1.31:1;
  const sx=(2*d+(type==='door'?.042:.13))/w,sy=(v+d+.035)/h;
  o.scale.set(sx*f,sy*f,Math.min(sx,sy)*f);o.visible=visible(ds,s);return;
 }
 if(type==='chimney'){
  o.visible=visible(ds,s);
  mountChimney(o,ds.faces[s],rot,size);return;
 }
 let tree=type==='pine'||type==='snow'||type==='zw06';
 if(!ds.faces[s].ridge&&!ds.faces[s].edge&&(s==='ground'||(ds.free&&ds.faces[s].z.y>.999))&&['man','cat','bear','drop','cane','door','window','mallow','zw08','zw10','zw11','zw12','zw23','zw24'].includes(type)){
  o.rotation.set(0,rot*pi/180,0);
  o.position.y+=size*.5-.005;
 }else{
  o.rotateZ(rot*pi/180);
  if(tree)o.rotateX(pi/2);
 }
 let k=size*(type==='door'?.72:type==='window'?1.12:1);o.scale.setScalar(ds.faces[s].door?k*.58:k);
 o.visible=visible(ds,s);
}
export function stroke(ds,part){
 let {s,pts,color,size,type}=part;
 let g=new T.Group();
 let pts3=pts.map(([x,y])=>placeAnchor(ds,s,x,y,size*.18).toArray());
 if(pts3.length===0)return g;
 if(type==='pipe'||pts3.length===1)tube(g,royalMaterial(color===1?0xfffcf4:palette[color]),pts3,size/2,true,Math.max(6,pts3.length*2));
 else {
  let rand=randomSeed(4321),path=new T.CatmullRomCurve3(pts3.map(x=>V(...x))),n=Math.min(440,Math.max(1,Math.floor(path.getLength()/(size*(type==='dots'?1.32:.4)))));
  for(let i=0;i<=n;i++){
   let v=path.getPointAt(i/n);
   if(type==='dots')ball(g,royalMaterial(color===1?0xfffcf4:palette[color]),...v.toArray(),size*.5);
   else {
    v.addScaledVector(ds.faces[s].x,(rand()-.5)*size*2).addScaledVector(ds.faces[s].y,(rand()-.5)*size*2);
    let b=ball(g,mat(palette[Math.floor(rand()*6)],.34),...v.toArray(),size*.34,size*.174,size*.174);
    b.quaternion.copy(ds.faces[s].rot);b.rotateZ(rand()*tau);
   }
  }
 }
 let out=bake(g);out.visible=visible(ds,s);return out;
}
export function panelPiece(ds,id){
 let p=new T.Group(),m=breads[ds.c.flavor];
 if(id==='base')baseDough(p,ds.c);
 else{
  let kit=group(p,0,.14,0);
  lineIcing(kit,m,{...ds,c:{...ds.c,windows:false,door:false,trim:false,icing:false,chimney:false}},new Set([id]));
 }
 return bake(p);
}
