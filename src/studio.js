import {ridges,nearestIcing} from './ridge.js';
import {freeTile} from './bakery.js';
import {top,registerBlock,moveTile,surface,jambHit,doorTarget} from './freestyle.js';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {V,anchor,visible,dimensions,object3d,mount,stroke,structure,items,defaultColors,pi,attach} from './bakery.js';
const vertexShader='varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}';
const fragmentShader=`
varying vec2 v;
uniform sampler2D frame, ztex;
uniform vec2 pixel;
uniform vec2 plane;
uniform float mood, night;
uniform bool draft;
vec3 eye(vec2 p){
 float d=texture2D(ztex,p).r;
 float z=40.0/(40.-d*39.);
 return vec3(plane*(p-.5),-1.)*z;
}
vec3 nearer(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
float ao(vec3 p){
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 vec3 a=nearer(eye(v+dx)-p,p-eye(v-dx)),b=nearer(eye(v+dy)-p,p-eye(v-dy));
 vec3 n=normalize(cross(a,b));
 float ang=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 direction=vec2(cos(ang),sin(ang));
 mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
 float occ=0.;
 for(int i=0;i<24;i++){
   float t=(float(i)+1.)/24.;
   vec2 delta=direction*(.012+t*t*.279)/(-p.z*plane);
   vec3 r=eye(v+pixel*floor(.5+delta/pixel))-p;
   float l=max(.00001,length(r));
   occ+=max(0.,dot(n,r)/l-.10)*max(0.,1.-l*l*8.);
   direction=spin*direction;
 }
 return min(.8,occ*.136);
}
void main(){
 vec4 col=texture2D(frame,v);
 if(col.a<=.00001){gl_FragColor=vec4(0.);return;}
 vec3 pos=eye(v);
 col.rgb/=max(.001,col.a);
 if(!draft&&pos.z>-32.) col.rgb*=1.-ao(pos)*vec3(.91,1.,1.);
 vec3 rgb=col.rgb*mood;
 rgb=vec3(1.)-exp(-rgb*1.44);
 rgb=mix(rgb,vec3(dot(rgb,vec3(.2126,.7152,.0722))),-.025);
 rgb=clamp(rgb,0.,1.);
 gl_FragColor=vec4(rgb,col.a);
 #include <colorspace_fragment>
 gl_FragColor.rgb*=col.a;
}`;
const discard=o=>o?.traverse(m=>{if(m.isMesh&&m.geometry.userData.owned)m.geometry.dispose()});
function shadow(){
 let c=document.createElement('canvas');c.width=c.height=384;
 let ctx=c.getContext('2d'),g=ctx.createRadialGradient(192,192,0,192,192,192);
 for(let [r,a] of [[0,.96],[.58,.96],[.683,.79],[.713,.78],[.775,.44],[.86,.17],[1,0]])g.addColorStop(r,'rgba(39,11,3,'+a+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,384,384);
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
 mesh.material.map.colorSpace=T.SRGBColorSpace;mesh.rotation.x=-pi/2;
 return mesh;
}
export class Studio{
 constructor(canvas){
  const renderer=this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const mobile=this.mobile=matchMedia('(pointer:coarse)').matches;
  const targets=this.target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:Math.min(4,renderer.capabilities.maxSamples)});
  const scene=this.scene=new T.Scene();
  const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  this.hdr=pmrem.fromScene(env,.04);scene.environment=this.hdr.texture;scene.environmentIntensity=.38;
  pmrem.dispose();env.dispose();
  const key=this.key=attach(scene,new T.DirectionalLight(0xffe6c6,2.18),-5.8,7.5,5.1);
  key.castShadow=true;
  const sh=key.shadow;
  sh.mapSize.setScalar(mobile?1536:3072);
  Object.assign(sh.camera,{left:-4.38,right:4.38,bottom:-4.36,top:4.36,near:1,far:21});sh.camera.updateProjectionMatrix();sh.bias=-.00015;sh.normalBias=.011;sh.radius=10;
  this.hemi=attach(scene,new T.HemisphereLight(0xfff9ef,0xffd5a5,.78));
  this.rim=attach(scene,new T.DirectionalLight(0xffcf96,2.37),2.6,4,-5.7);
  this.fill=attach(scene,new T.DirectionalLight(0xffefe3,.75),4.3,1.3,4.8);
  scene.add(this.shadow=shadow());
  this.camera=new T.PerspectiveCamera(27,1,1,40);
  this.uniforms={frame:{value:targets.texture},ztex:{value:targets.depthTexture},pixel:{value:new T.Vector2()},plane:{value:new T.Vector2()},night:{value:0},mood:{value:1},draft:{value:false}};
  this.post=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.uniforms,depthTest:false,depthWrite:false}));
  this.post.frustumCulled=false;
  this.tiles=new Map();this.reset();this.objects=[];this.ray=new T.Raycaster();
 }
 reset(){this.yaw=.54;this.elev=.312;this.zoom=1;this.pan=V()}
 weather(night){
  this.key.intensity=night?.62:2.74;this.key.color.setHex(night?0xafcfff:0xffe6cd);
  this.hemi.intensity=night?.22:.37;this.hemi.color.setHex(night?0x99aaff:0xfff9ed);
  this.rim.intensity=night?1.65:1.55;this.rim.color.setHex(night?0xa9d9ff:0xffd69f);
  this.fill.intensity=night?.17:.32;this.fill.color.setHex(night?0xffbd83:0xffebdc);
  this.scene.environmentIntensity=night?.086:.146;
  this.uniforms.mood.value=night?.95:1.00;this.uniforms.night.value=night?1:0;
 }
 build(state){
  const {scene}=this;
  this.clearPreview();let reuse=this.ds?.free&&!!state.cfg.blocks;this.ds=dimensions(state.cfg);
  if(!reuse){
  if(this.main){scene.remove(this.main);discard(this.main)}
  this.main=structure(this.ds);scene.add(this.main);
  }
  this.syncTiles(state);
  this.shadow.scale.setScalar(this.ds.R*2.9);this.shadow.position.set(.065,-.31,-.012);
  this.weather(state.cfg.night);
  this.populate(state.parts);
 }
 syncTiles(state,fast=false){
  const bs=state.cfg.blocks||[],active=new Set(bs.map(b=>b.id));
  for(let [key,o] of this.tiles){
   if(!active.has(key)){this.scene.remove(o);discard(o);this.tiles.delete(key)}
  }
  for(const b of bs){
   let prev=this.tiles.get(b.id),serial=JSON.stringify(b);
   if(prev?.userData.serial===serial)continue;
   if(prev&&fast){moveTile(prev,b);prev.userData.serial=serial;continue}
   if(prev){this.scene.remove(prev);discard(prev)}
   let group=freeTile(b);
   this.scene.add(group);this.tiles.set(b.id,group);group.updateMatrixWorld(true);
  }
  this.renderer.shadowMap.needsUpdate=true;
 }
 changeTile(state,b,fast=false){
  registerBlock(this.ds,b);if(b.t==='roof')ridges(this.ds);this.syncTiles(state,fast);
  state.parts.forEach((p,i)=>{
   if(this.ds.faces[p.s]?.edge==='f'+b.id||p.s==='f'+b.id||p.s==='b'+b.id||p.s==='i'+b.id||b.t==='roof'&&this.ds.faces[p.s]?.ridge){
    if(p.pts)this.update(p,i);else mount(this.ds,p,this.objects[i])
   }
  });
 }
 boardPoint(x,y,height=0){
  this.ray.setFromCamera({x:x*2-1,y:1-y*2},this.camera);
  const r=this.ray.ray;
  if(r.direction.y>=-.00001)return null;
  return r.at((height-r.origin.y)/r.direction.y,V());
 }
 populate(parts){
  this.ds.parts=parts;
  for(let o of this.objects){this.scene.remove(o);discard(o)}
  this.objects=parts.map((p,i)=>this.make(p,i));
  this.renderer.shadowMap.needsUpdate=true;
 }
 make(p,i){
  let o;
  if(p.pts)o=stroke(this.ds,p);
  else{o=object3d(p.type,p.color,this.ds.c.night);mount(this.ds,p,o)}
  o.traverse(m=>{m.userData.id=i});
  this.scene.add(o);return o;
 }
 update(p,i){
  const prev=this.objects[i];
  if(prev){this.scene.remove(prev);discard(prev)}
  this.objects[i]=this.make(p,i);
  if(p.pts){
   this.ds.parts.forEach((c,j)=>{if(!c.pts&&c.s===p.s&&this.objects[j])mount(this.ds,c,this.objects[j])});
  }
  this.renderer.shadowMap.needsUpdate=true;
 }
 preview(p){
  if(!this.ghost||this.ghostKey!==p.type+p.color){
   this.clearPreview();
   this.ghostKey=p.type+p.color;
   this.ghost=object3d(p.type,p.color,this.ds.c.night);
   this.ghost.traverse(m=>{if(m.isMesh){m.castShadow=false;m.material=m.material.clone();m.material.transparent=true;m.material.opacity*=.68}});
   this.scene.add(this.ghost);
  }
  mount(this.ds,p,this.ghost);
 }
 clearPreview(){
  if(!this.ghost)return false;
  this.scene.remove(this.ghost);discard(this.ghost);this.ghost.traverse(m=>{if(m.isMesh)m.material.dispose()});this.ghost=null;return true;
 }
 view(w,h,ratio){
  let {target,renderer,camera,ds,zoom,elev,yaw}=this;
  let aspect=w/h;const rw=Math.round(w*ratio),rh=Math.round(h*ratio);
  if(target.width!==rw||target.height!==rh){
   renderer.setSize(rw,rh,false);target.setSize(rw,rh);
   this.uniforms.pixel.value.set(1/rw,1/rh);
  }
  camera.aspect=aspect;
  let tall=ds.c.walls?ds.Y+(ds.c.base?.14:0):1.74;
  if(ds.c.step>=0&&ds.c.step<2)tall=.96;
  const k=Math.cos(elev),rise=Math.sin(elev);
  let span=Math.max(7.05*ds.R/3.045/aspect,(tall+.72)*k+rise*ds.R*1.77+1.45,ds.R*2.44*rise+.9);
  let centre=V(0,(tall*.49-.74)*k+.06,0).add(this.pan);
  if(ds.c.step>=0){
    span=Math.max(7.35/aspect,ds.c.step===0?7.4:8.29);
    centre.y=(ds.c.step===0?-.18:ds.c.step===1?.71:.98)+this.pan.y;
  }
  if(ds.free){
   const h=this.drawing?Math.max(3.2,this.roofHeight||0,...ds.c.blocks.map(top)):Math.max(2.4,this.roofHeight||0,...ds.c.blocks.map(top));
   span=Math.max(7.85/aspect,this.drawing?8.26:7.18,h*k+3.45*rise+2.55,ds.R*2.35*rise+.65);
   centre.y=(this.drawing?(h*.33-.61)*k-.05:(h*.5-.71)*k)+this.pan.y;
   if(this.drawing){span=Math.max(7.85/aspect,8.35,h*k+3.45*rise+2.55,ds.R*2.35*rise+.65);centre.y=(h*.33-.61)*k-.05+this.pan.y;}
  }
  let f=2*Math.tan(27*pi/360),distance=Math.min(30,span/f);
  zoom*=distance*f/span;camera.zoom=zoom;
  camera.position.copy(centre).addScaledVector(V(k*Math.sin(yaw),rise,k*Math.cos(yaw)),distance);
  camera.lookAt(centre);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  this.uniforms.plane.value.set(f*aspect/zoom,f/zoom);
  this.span=span/this.zoom;
 }
 render(draft=false){
  const {renderer,scene,camera,post}=this;
  this.uniforms.draft.value=draft;
  renderer.setRenderTarget(this.target);renderer.render(scene,camera);
  renderer.setRenderTarget(null);renderer.render(post,camera);
 }
 pick(x,y,parts=true,decorate=false,overIcing=false,door=false){
  this.ray.setFromCamera({x:x*2-1,y:1-y*2},this.camera);
  let nearest=Infinity,hit=null;
  if(this.ds.free){
   const g=this.ray.intersectObjects(Array.from(this.tiles.values(),a=>a.children[0]),false)[0];
   if(g){
    let id=g.object.userData.block,front=this.ds.faces['f'+id],back=this.ray.ray.direction.dot(front.z)>0;
    nearest=g.distance;hit=jambHit(this.ds,id,g.point)||surface(this.ds,(back?'b':'f')+id,g.point);
   }
  }
  for(let [s,f] of Object.entries(this.ds.faces)){
   if(f.edge){
    if(!decorate)continue;
   }else if(f.ridge){
    if(!decorate||!f.active)continue;
   }else if(this.ds.free&&s!=='ground')continue;
   if(!visible(this.ds,s))continue;
   let ray=this.ray.ray,dp=ray.direction.dot(f.z);
   if(dp>=-.001)continue;
   let k=f.origin.clone().add(V(0,this.ds.c.base&&s!=='ground'?.14:0,0)).sub(ray.origin).dot(f.z)/dp;
   if(k<=0||k>=nearest+(f.edge&&hit?.s===f.edge ? .015 : 0))continue;
   let pt=ray.at(k,V());
   if(this.ds.c.base){
    if(s!=='ground')pt.y-=.14;
    else if(Math.abs(pt.x)<this.ds.W+.16&&Math.abs(pt.z)<this.ds.D+.16){k+=.14/dp;pt=ray.at(k,V())}
   }
   let a=anchor(this.ds,s,pt);
   if(s==='ground'){
    if(pt.length()>this.ds.R-.159)continue;
   }else{
    if(Math.abs(a.x)>1||a.y<0||a.y>((s==='front'||s==='back')?2-Math.abs(a.x):1))continue;
   }
   if(f.ridge)a.x=0;
   nearest=k;hit=a;
  }
  if(door&&this.ds.free){
   const seat=doorTarget(this.ds,this.ray.ray,nearest);
   if(seat)({hit,nearest}=seat);
  }
  let id=-1;
  if(parts||overIcing){
   const targets=this.objects.filter((o,i)=>o.visible&&(parts||this.ds.parts[i]?.pts));
   const hits=this.ray.intersectObjects(targets,true);
   const v=hits.find(v=>v.object.material.blending!==T.AdditiveBlending);
   if(v&&v.distance<nearest+.045){
    id=v.object.userData.id;
    const line=this.ds.parts[id];
    if(overIcing&&line?.pts&&hit?.doorFit)id=-1;
    else if(overIcing&&line?.pts){
     const f=this.ds.faces[line.s],point=v.point.clone();
     if(this.ds.c.base&&line.s!=='ground')point.y-=.14;
     const q=f.door?jambHit(this.ds,Number(line.s.slice(1)),point)||hit:anchor(this.ds,line.s,point);
     if(q)hit=nearestIcing(line,q,f).hit;
     id=-1;
    }
   }
  }
  return {hit,id};
 }
 thumbnail(type,size){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.65,.65,.65,-.65,.1,10);
  let tree=type==='pine'||type==='snow';
  let block=typeof type==='object';
  let o=block?freeTile(type):object3d(type,defaultColors[type]);
  let box=new T.Box3().setFromObject(o),offset=box.getCenter(V()).negate();
  o.position.add(offset);scene.add(o);
  camera.position.set(['cane','man','flake','star','bow'].includes(type)?.45:1.1,type==='drop'?1.1:.84,4.25);camera.lookAt(0,0,0);
  if(block){camera.position.set(-2.1,2.25,4.35);camera.lookAt(0,0,0)}
  camera.zoom=1.07/Math.max(...box.getSize(V()).toArray());camera.updateProjectionMatrix();
  scene.environment=this.hdr.texture;scene.environmentIntensity=.43;
  attach(scene,new T.HemisphereLight(0xfff5e5,0xffe0c3,1.1));attach(scene,new T.DirectionalLight(0xfff2dc,2.27),-3,6,5);attach(scene,new T.DirectionalLight(0xffe7b5,2.58),4,3,-4);
  const r=this.renderer;r.setSize(size,size,false);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.14;r.render(scene,camera);r.toneMapping=T.NoToneMapping;
  return r.domElement.toDataURL();
 }
}
