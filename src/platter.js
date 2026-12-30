import * as T from 'three';

const {sin,cos,PI}=Math, TAU=2*PI;
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const varnishes=new WeakMap();
let paper;
function parchment(){
 if(paper)return paper;
 // Fine fibres, soft flour marks and a few irregular compression lines.
 const N=1024,rand=seed(751),pixels=new Uint8Array(N*N*4);
 const field=new Float32Array(N*N);
 for(let i=0;i<field.length;i++)field[i]=rand()-.5;
 const sample=(x,y,n)=>{
  const u=x/n,v=y/n,i=Math.floor(u),j=Math.floor(v),t=u-i,s=v-j;
  const k=N*j+i;
  return (field[k]*(1-t)+field[k+1]*t)*(1-s)+(field[k+N]*(1-t)+field[k+N+1]*t)*s;
 };
 for(let y=0,k=0;y<N;y++){
  for(let x=0;x<N;x++,k+=4){
   let g=5*sample(x,y,86)+5*sample(x+34,y,23)+4*sample(x,y,6)+12*(rand()-.5);
   let warp=sample(x,y,32)*6;
   const crease=(x+y*.52+warp+152)%324;
   if(crease<6)g+=(crease-3)*1.3;
   let r=Math.sqrt((x-512)**2+(y-512)**2)/512;
   const speck=rand()<.003?rand()*56:0;
   g-=speck+Math.max(0,r-.92)*122;
   pixels[k]=Math.max(0,Math.min(255,235+g));
   pixels[k+1]=Math.max(0,Math.min(255,220+g));
   pixels[k+2]=Math.max(0,Math.min(255,196+g));
   pixels[k+3]=255;
  }
 }
 const tex=new T.DataTexture(pixels,N,N);
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.needsUpdate=true;
 paper=new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.00125,roughness:.93,side:T.DoubleSide});
 return paper;
}
function finish(oak){
 if(!varnishes.has(oak)){
  const wood=oak.clone(),shadow=oak.clone();
  wood.color.set(0xd19d7b);wood.roughness=.385;
  shadow.color.set(0x926749);shadow.roughness=.53;
  varnishes.set(oak,[wood,shadow]);
 }
 return varnishes.get(oak);
}
function add(parent,g,m){
 const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
function rings(radii,profile,coords,steps=160){
 const positions=[],indices=[],uv=[];
 for(let i=0;i<=steps;i++){
  const t=i/steps,a=t*TAU;
  for(let j=0;j<radii.length;j++){
   const [r,h]=profile(radii[j],a),x=r*sin(a),z=r*cos(a);
   positions.push(x,h,z);uv.push(...coords(t,j,x,h,z));
   if(!i||!j)continue;
   const d=i*radii.length+j,b=d-radii.length;
   if(radii[j-1][0]>0)indices.push(b-1,d-1,d);
   if(radii[j][0]>0)indices.push(b-1,d,b);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();return g;
}
function oakBoard(p,R,oak){
 const [wood,dark]=finish(oak);
 const shell=[[0,-.307],[R-.157,-.307],[R-.119,-.302],[R-.089,-.286],[R-.083,-.264],[R-.08,-.233],[R-.064,-.212],[R-.025,-.199],[R-.011,-.187],[R-.002,-.167],[R,-.134],[R,-.093],[R-.008,-.064],[R-.028,-.045],[R-.062,-.026],[R-.096,-.019],[R-.121,-.018],[R-.131,-.027],[R-.143,-.03],[R-.155,-.018],[R-.191,-.015],[0,-.015]];
 const body=rings(shell,a=>a,(t,j,x,h,z)=>j<14?[t*3.0,.62+h*.37+.013*Math.sin(x*3.1+.71*z)]:[.5+x/(R*2.08),.5-z/(R*2.08)]);
 add(p,body,wood);
 // A shadowed narrow recess below the lip.
 const trim=rings([[R-.082,-.246],[R-.076,-.235],[R-.073,-.225],[R-.067,-.218]],a=>a,(t,j,x,h)=>[t*3,.62+h*.37]);
 add(p,trim,dark);
}
function sheet(p,R){
 const radius=R-.191;
 const arr=[[radius-.026,-.014],[radius-.004,-.012],[radius,-.006],[radius,0],[radius-.009,0],[radius-.051,0],[radius-.093,0],[radius-.165,0],[radius-.283,0],[radius-.5,0],[radius-.8,0],[radius-1.36,0],[.62,0],[0,0]];
 const g=rings(arr,([r,h],a)=>{
  let rim=Math.max(0,1-(radius-r)/.224);
  const amplitude=.007*sin(a*7)+.004*sin(a*19+2)+.002*sin(a*32+4)+.003*sin(a*13);
  const lift=.009+.011*sin(8*a+.62)+.006*sin(21*a-.23)+.003*sin(33*a);
  return [r+amplitude*rim,h+Math.max(-.002,lift)*rim**2];
 },(t,j,x,h,z)=>[.5+x/(radius*2.03),.5-z/(radius*2.03)],200);
 add(p,g,parchment());
}
const cinnamon=[0x994921,0xb6612c,0x793311,0xc17b41].map(color=>new T.MeshStandardMaterial({color,roughness:.83}));
const sugar=new T.MeshStandardMaterial({color:0xfff9ef,roughness:.74});
const pearls=[0xb6151b,0x106649,0xe29d3b].map(color=>new T.MeshStandardMaterial({color,roughness:.29}));
const flake=new T.OctahedronGeometry(1,0),drop=new T.SphereGeometry(1,12,8),crumb=new T.IcosahedronGeometry(1,0);
function scatter(p,R){
 const rand=seed(841913),gauss=()=>rand()+rand()+rand()-1.5;
 const px=(a,r)=>r*Math.sin(a),pz=(a,r)=>r*Math.cos(a);
 for(let i=0;i<29;i++){
  const a=TAU*(i+rand())/29,r=R-.44-rand()*.276;
  const spread=.09+.13*rand();
  const x=px(a,r),z=pz(a,r);
  const flour=rand()>.52,count=flour?25:5+rand()*9;
  for(let j=0;j<count;j++){
   const xx=x+spread*gauss(),zz=z+spread*gauss(),at=Math.hypot(xx,zz);
   if(at>R-.27)continue;
   const k=flour?.005+rand()**3*.018:.006+rand()**3*.026;
   let f=add(p,flour?flake:crumb,flour?sugar:cinnamon[Math.floor(4*rand())]);
   f.rotation.set(rand()*.7,rand()*3,rand()*.41);
   f.position.set(xx,k*.34+.001,zz);f.scale.set(k*1.22,k*(.36+.44*rand()),k*(.56+.61*rand()));
  }
 }
 for(const [a,r,k,i] of [[-.66,.49,.038,0],[-.59,.48,.028,2],[.41,.4,.037,1],[.48,.46,.046,0],[1.08,.56,.035,2],[1.41,.53,.038,0],[2.5,.4,.042,2],[3.3,.51,.035,1],[4.32,.42,.043,0],[4.71,.56,.035,2]]){
  const o=add(p,drop,pearls[i]);o.position.set(px(a,R-r),k*.85,pz(a,R-r));o.scale.set(k,k*.91,k);
 }
}
// Cache the geometry between rebuilds. The caller bakes clones into its scene.
let lastR, lastOak, last;
export function platter(p,R,oak){
 if(lastR!==R||lastOak!==oak){
  last=new T.Group();lastR=R;lastOak=oak;
  oakBoard(last,R,oak);sheet(last,R);scatter(last,R);
 }
 p.add(last.clone());
}
