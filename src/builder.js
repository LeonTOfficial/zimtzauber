import {groupControls,coach,small,wallLabel,wallTrail} from './mobile.js';
import {sound} from './sound.js';
import {GlueTool} from './glueTool.js';
import {glueNew,locked,release} from './contacts.js';
import {RoofTool} from './roofTool.js';
import {showParts} from './partsList.js';
import {Bench} from './bench.js';
import * as T from 'three';
import {ic} from './icons.js';
import {axis,blockLabel,blockTypes,clamp,completeGable,fitGableRoof,createBlock,ends,flat,frame,matching,nextID,normalize,onFloor,peak,rd,segment,snapPoint,turn} from './freestyle.js';
const $=q=>document.querySelector(q),get=id=>document.getElementById(id);
const button=(id,label,icon)=>'<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+ic(icon,18)+'</button>';
const types=['floor',...Object.keys(blockTypes).filter(t=>t!=='floor')];
const equal=(object,id)=>+id===object.id;
const On=(id,fn)=>{get(id).onclick=fn};
export class Builder {
 constructor(studio,api){
  this.studio=studio;this.api=api;
  this.glueWidth=22;
  try{const w=Number(localStorage.getItem('Zimtzauber-Guss'));if(w>=12&&w<=32)this.glueWidth=w}catch{}
  this.active=0;this.armed=null;this.snap=true;this.flavor=0;
  this.panel=get('content');this.stage=get('stage');
  this.layer=document.createElementNS('http://www.w3.org/2000/svg','svg');
  this.layer.id='construction';this.stage.insertBefore(this.layer,get('guide'));
  this.drag=null;this.bench=new Bench(this);
  this.roof=new RoofTool(this);
  get('partList').onclick=()=>showParts(this);
  this.gluer=new GlueTool(this);
  this.glue='manual';
 }
 get pipe(){return this.glue==='auto'}
 unglue(b){
  const before=!!b.partial||b.glued;
  delete b.partial;delete b.joints;b.glued=false;
  return before;
 }
 cutPreview(b,before,field){
  const original=JSON.parse(before).cfg.blocks.find(o=>o.id===b.id);
  if(!original||Math.abs(original[field]-b[field])<.0001)return false;
  const next=normalize({...b});Object.assign(b,original);
  this.studio.changeTile(this.api.state(),b);
  this.bench.start(b,next,field);
  return true;
 }
 get bs(){return this.api.state().cfg.blocks}
 get current(){return this.bs?.find(b=>b.id===this.active)}
 get parts(){return this.api.state().parts}
 get editing(){return !this.roof.active&&this.bs&&this.api.mode()==='build'&&!document.body.classList.contains('focus')}
 reset(armed=null){this.gluer.stop();this.roof.clear();this.active=0;this.armed=armed;this.drag=null;this.layer.innerHTML='';this.buffer=null}
 arm(t){this.api.select();this.reset(t);this.api.ui();this.panel.scrollTop=0;this.api.render()}
 select(b){this.reset();this.active=b?.id||0;this.api.ui();this.panel.scrollTop=0;this.api.render()}
 commit(before,b){this.api.rebuild();this.api.record(before);this.select(b)}
 remove(b){
  if(!b)return;
  const before=this.api.snap();
  const state=this.api.state();
  state.parts=this.parts.filter(p=>!p.s.startsWith('edge:f'+b.id+':')&&p.s!=='f'+b.id&&p.s!=='b'+b.id&&p.s!=='i'+b.id&&p.s!=='r'+b.id);
  release(b,this.bs);this.bs.splice(this.bs.indexOf(b),1);this.commit(before,null);
 }
 duplicate(){
  let b=this.current;if(!b||this.limit())return;
  const before=this.api.snap(),delta=b.x<0?.42:-.42;
  let copy=normalize({...b,id:nextID(this.bs),x:b.x+delta,z:b.z+.34});
  delete copy.footprint;this.bs.push(copy);glueNew([copy],this.bs,this.pipe,this.glueWidth);
  for(const p of this.parts.slice()){
   if(this.parts.length>=360)break;
   if(p.s.startsWith('edge:f'+b.id+':'))this.parts.push({...p,s:'edge:f'+copy.id+':'+p.s.split(':')[2]});
   else if(p.s==='f'+b.id||p.s==='b'+b.id||p.s==='i'+b.id)this.parts.push({...p,s:p.s[0]+copy.id});
  }
  sound('wood');this.commit(before,copy)
 }
 rotate(delta=90){
  const b=this.current;if(!b||locked(b,this.bs))return;
  const prev=this.api.snap();b.a=turn(b.a+delta);
  this.unglue(b);this.studio.changeTile(this.api.state(),b);this.api.record(prev);this.api.render();this.show()
 }
 limit(n=1){if(this.bs.length+n<=72)return false;this.api.notice('Auf das Brett passen bis zu 72 Platten.');return true}
 extend(all){
  const b=this.current;if(!b)return;
  const prev=this.api.snap(),m=matching(b,this.bs);
  let pieces=completeGable(b,this.bs,all,m.found?null:this.depth);
  if(this.limit(pieces.length))return;
  sound('done');this.bs.push(...pieces);glueNew(pieces,this.bs,this.pipe,this.glueWidth);this.commit(prev,pieces.at(-1));
  this.api.notice(!this.pipe?'Die neuen Platten sind lose aufgestellt.':all?'Jede neue Platte ist einzeln verstellbar.':'Beide Dachhälften sind eingesetzt.');
 }
 point(x,y,h=0){
  return this.studio.boardPoint(x/this.stage.clientWidth,y/this.stage.clientHeight,h);
 }
 project(p){
  let pt=p.clone().project(this.studio.camera);
  return [(pt.x+1)*this.stage.clientWidth*.5,(1-pt.y)*this.stage.clientHeight*.5];
 }
 valid(p){return p&&Math.hypot(p.x,p.z)<this.studio.ds.R-.07}
 handles(b){
  if(!b)return [];
  let [a,c]=ends(b).map(p=>this.project(p.add(new T.Vector3(0,flat(b)?b.h*Math.sin(b.pitch*Math.PI/180)*.5+.09:.054,0))));
  if(this.gluer.targets.length&&this.glue!=='off'&&!this.drag){
   const scale=27/Math.max(1,Math.hypot(c[0]-a[0],c[1]-a[1]));
   const delta=c.map((n,i)=>(n-a[i])*scale);
   a=a.map((n,i)=>n-delta[i]);c=c.map((n,i)=>n+delta[i]);
  }
  return [a,c];
 }
 endAt(x,y){
  return this.handles(this.current).findIndex(([a,b])=>Math.hypot(x-a,y-b)<18);
 }
 // Pick a visible edge on the top face, even after cutting or rotating the floor.
 wallPath(){
  const floor=this.bs.at(-1);
  if(this.armed!=='wall'||floor?.t!=='floor')return;
  const {origin,x,y}=frame(floor),w=floor.w/2,h=floor.h;
  const pad=Math.min(.24,w*.32,h*.24);
  const corners=[[-w+pad,h-pad],[w-pad,h-pad],[-w+pad,pad],[w-pad,pad]]
   .map(([u,v])=>origin.clone().addScaledVector(x,u).addScaledVector(y,v));
  const view=corners.map(p=>this.project(p));
  const stage=this.stage.getBoundingClientRect();
  const controls=[get('coach'),$('.dock'),$('.top-tools')].map(node=>node.getBoundingClientRect());
  const visible=i=>{
   const [px,py]=view[i],sx=px+stage.left,sy=py+stage.top;
   if(!this.valid(corners[i])||px<16||px>stage.width-16||py<16||py>stage.height-16)return false;
   return controls.every(rect=>sx<rect.left-18||sx>rect.right+18||sy<rect.top-18||sy>rect.bottom+18);
  };
  for(const [a,b] of [[0,1],[2,3],[2,0],[3,1]]){
   if(!visible(a)||!visible(b)||corners[a].distanceTo(corners[b])<.35)continue;
   if(Math.hypot(view[a][0]-view[b][0],view[a][1]-view[b][1])<52)continue;
   return [corners[a],corners[b]];
  }
 }
 nearHint(point,x,y){
  const [px,py]=this.project(point);
  return Math.hypot(x-px,y-py)<=22;
 }
 draw(){
  this.gluer.btn.hidden=true;
  if(!this.editing){this.layer.innerHTML='';return}
  let b=this.drag?.b||this.current,s='';
  const line=(a,c,color,width,extra='')=>'<path d="M'+a.join(' ')+'L'+c.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" '+extra+'/>';
  const tip=get('wallTip');
  const guide=tip&&(this.drag?this.drag.guide:this.wallPath());
  if(tip&&!this.drag){
   const label=guide?wallLabel:'Zieh eine Linie auf dem Boden.';
   if(tip.textContent!==label)tip.textContent=label;
  }
  if(guide)s+=wallTrail(this.project(guide[0]),this.project(guide[1]),this.drag);
  if(this.armed&&this.snap&&!b&&!guide){
   let grid=[];
   for(let x=-3;x<=3;x+=.5)for(let z=-3;z<=3;z+=.5)if(Math.hypot(x,z)<3.15){
    let pt=this.project(new T.Vector3(x,.02,z));grid.push('<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="1.5"/>')
   }
   s+='<g fill="#72432c" opacity=".32">'+grid.join('')+'</g>';
  }
  if(this.gluer.active){this.layer.innerHTML=this.gluer.draw(b);return}
  if(b&&!guide&&this.api.tool()==='select'&&!locked(b,this.bs)){
   const [a,c]=this.handles(b);
   if((this.drag||!this.gluer.targets.length||this.glue==='off')&&!(this.drag?.type==='create'&&b.glued&&!flat(b)))s+=line(a,c,'#6e371fa6',5)+line(a,c,'#fff9ec',3)+line(a,c,'#b7352c',2,'stroke-dasharray="4 5"');
   for(let [x,y] of [a,c])s+='<circle cx="'+x+'" cy="'+y+'" r="8" fill="#fffdf3" stroke="#ab3026" stroke-width="2.5"/><circle cx="'+x+'" cy="'+y+'" r="2" fill="#ab3026"/>';
   if(this.drag&&!small()){
    let x=(a[0]+c[0])/2,y=(a[1]+c[1])/2+28;
    s+='<rect x="'+(x-37)+'" y="'+(y-14)+'" width="74" height="28" rx="14" fill="#422719"/><text text-anchor="middle" fill="white" x="'+x+'" y="'+(y+5)+'" font-size="13">'+Math.round(b.w*100)+' mm</text>';
   }
  }
  this.layer.innerHTML=s+this.gluer.draw(b);
 }
 cursor(x,y,hit){
  if(!this.editing)return 'grab';
  if(this.armed)return this.valid(this.point(x,y))?'crosshair':'grab';
  if(this.gluer.hit(x,y))return 'pointer';
  if(this.endAt(x,y)>=0&&!locked(this.current,this.bs))return 'ew-resize';
  if(hit&&hit.s!=='ground')return 'move';
  return 'grab';
 }
 begin(x,y,hit,erase){
  const prev=this.api.snap();get('toast').hidden=true;
  const under=hit&&hit.s!=='ground'?this.bs.find(b=>equal(b,hit.s.slice(1))):null;
  if(erase){
   if(under)this.remove(under);return true;
  }
  if(this.armed){
   const path=get('wallTip')&&this.wallPath();
   const guide=path&&this.nearHint(path[0],x,y)?path:null;
   let p=guide?guide[0]:this.armed==='roof'&&under?this.point(x,y,under.y+under.h):this.point(x,y);
   if(this.snap&&this.armed==='roof'&&under&&peak(under)&&matching(under,this.bs).found){
    const f=frame(under,hit.s[0]==='b');
    const side=hit.x<0?-1:1;
    const center=completeGable(under,this.bs).sort((a,b)=>side*f.x.dot(new T.Vector3(b.x-a.x,0,b.z-a.z)))[0];
    p=new T.Vector3(center.x,0,center.z);
   }
   if(!this.valid(p))return false;
   if(this.limit())return true;
   const q=guide?p:snapPoint(p,this.bs,-1,this.snap),b=createBlock(this.armed,nextID(this.bs));
   b.x=q.x;b.z=q.z;b.flavor=this.flavor;b.glued=b.t!=='floor'&&this.pipe;
   if(b.t!=='roof')b.y=onFloor(q,this.bs);
   else{
    let highest=Math.max(0,...this.bs.filter(o=>!flat(o)).map(o=>o.y+o.h));
    if(highest)b.y=highest;
   }
   // Start with a short preview so a drag grows from the dot.
   if(guide)segment(b,q,q.clone().lerp(guide[1],.01),false);
   else normalize(b);
   this.bs.push(b);
   if(this.pipe&&b.t!=='floor')glueNew([b],this.bs,true,this.glueWidth);
   this.drag={prev,b,x,y,q,type:'create',dirty:false,guide,height:guide?q.y:0};
   this.studio.changeTile(this.api.state(),b);this.gluePreview(b,x,y);this.api.render();return true;
  }
  const joint=this.gluer.hit(x,y);
  const edge=this.current&&!locked(this.current,this.bs)?this.endAt(x,y):-1;
  if(joint&&this.current){
   this.drag={type:'glue',prev,b:this.current};this.gluer.begin(joint);return true;
  }
  if(this.gluer.active)return false;
  let b=edge>=0?this.current:under;
  if(!b)return false;
  if(locked(b,this.bs)){
   this.select(b);this.drag={type:'locked',b,x,y};return true;
  }
  this.active=b.id;
  const height=edge>=0?b.y+(flat(b)?b.h*Math.sin(b.pitch*Math.PI/180)*.5+.09:.054):0;
  let q=this.point(x,y,height);
  if(!q)return false;
  this.drag={prev,b,x,y,q,height,edge,orig:{...b},type:edge>=0?'resize':'move',dirty:false};
  this.api.render();return true;
 }
 gluePreview(b,x,y){
  if(flat(b)||!b.glued){get('bag').hidden=true;return}
  const obj=this.studio.tiles.get(b.id).children[0];
  obj.visible=false;
  get('bag').style.left=x+'px';get('bag').style.top=y+'px';get('bag').hidden=false;
 }
 settle(b){
  get('bag').hidden=true;
  const tile=this.studio.tiles.get(b.id);
  if(!tile||flat(b))return;
  const cookie=tile.children[0];cookie.visible=true;this.studio.renderer.shadowMap.needsUpdate=true;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const time=performance.now();
  const animate=t=>{
   if(this.studio.tiles.get(b.id)!==tile)return;
   const f=Math.min(1,(t-time)/(b.glued?240:440));
   if(b.glued)cookie.position.y=.325*(1-f)**2;
   else cookie.rotation.x=.058*Math.sin(f*3*Math.PI)*(1-f)**2;
   if(f<1){requestAnimationFrame(animate);this.api.moving()}
   else{this.studio.renderer.shadowMap.needsUpdate=true;this.api.render()}
  };
  requestAnimationFrame(animate)
 }
 move(x,y){
  const g=this.drag;
  if(g?.type==='glue'){this.gluer.trace(x,y);return}
  if(g?.type==='locked'){
   if(!g.warned&&Math.hypot(x-g.x,y-g.y)>9){g.warned=true;this.api.notice('Festgeklebt. Zum Verschieben erst lösen.')}
   return;
  }
  if(!g||Math.hypot(g.x-x,g.y-y)<5&&!g.dirty)return;
  const b=g.b,bs=this.bs;
  let p=this.point(x,y,g.height||0);if(!p)return;
  if(Math.hypot(p.x,p.z)>3.36){let a=3.36/Math.hypot(p.x,p.z);p.x*=a;p.z*=a}
  if(g.type==='move'){
   const orig=g.orig;
   let pt=new T.Vector3(orig.x+p.x-g.q.x,0,orig.z+p.z-g.q.z);
   if(this.snap){
    pt.x=rd(Math.round(pt.x*20)/20);pt.z=rd(Math.round(pt.z*20)/20);
    const e=ends({...b,x:pt.x,z:pt.z});
    let min=.20,saved;
    for(const o of bs)if(o!==b&&!flat(o))for(const other of ends(o))for(const start of e){
     let len=Math.hypot(start.x-other.x,start.z-other.z);if(len<min){min=len;saved=other.clone().sub(start)}
    }
    if(saved){pt.add(saved);if(!g.snapped)sound('snap')}
    g.snapped=!!saved;
   }
   b.x=pt.x;b.z=pt.z;
   if(b.t!=='floor'&&orig.y<=.165&&this.snap)b.y=onFloor(pt,bs);
   normalize(b);
  }else{
   if(g.type==='resize')p.add(ends(g.orig)[g.edge]).sub(g.q);
   g.atGoal=g.guide&&this.nearHint(g.guide[1],x,y);
   p=g.atGoal?g.guide[1]:snapPoint(p,bs,b.id,this.snap);
   if(p.snapped&&!g.snapped&&!flat(b))sound('snap');
   g.snapped=p.snapped;
   if(g.type==='resize'){
    const original=ends(g.orig);
    if(g.edge===1)segment(b,original[0],p,this.snap);else segment(b,p,original[1],this.snap);
   }else if(b.t==='floor'){
    b.x=(g.q.x+p.x)/2;b.z=(g.q.z+p.z)/2;b.w=Math.abs(p.x-g.q.x);b.h=Math.abs(p.z-g.q.z);normalize(b);
   }else segment(b,g.q,p,this.snap&&!g.atGoal);
  }
  if(g.type==='create'){
   if(!flat(b))b.y=Math.max(onFloor(g.q,bs),onFloor(b,bs));
   if(this.pipe&&b.t!=='floor')glueNew([b],bs,true,this.glueWidth);
  }
  g.dirty=true;
  const lifted=g.type==='move'&&this.unglue(b);
  this.studio.changeTile(this.api.state(),b,g.type==='move'&&!lifted);
  if(g.type==='create')this.gluePreview(b,x,y);
  this.api.moving();
 }
 end(x,y,cancel){
  let g=this.drag;if(!g)return;
  if(g.type==='glue'){this.drag=null;this.gluer.end(cancel);return}
  if(g.type==='locked'){this.drag=null;this.api.render();return}
  if(cancel){get('bag').hidden=true;this.drag=null;this.api.restore(g.prev);return}
  if(Math.hypot(x-g.x,y-g.y)>5)this.move(x,y);
  this.drag=null;
  // A tap on the dot places the suggested wall in one step.
  if(g.guide&&!g.dirty)segment(g.b,g.q,g.guide[1],false);
  if(g.type==='resize'&&g.dirty){
   if(this.cutPreview(g.b,g.prev,'w'))return;
   this.unglue(g.b);this.studio.changeTile(this.api.state(),g.b)
  }
  if(this.snap&&g.type==='create'&&g.b.t==='roof'){
   const seat=fitGableRoof(g.b,this.bs,true);
   if(seat){Object.assign(g.b,seat);this.studio.changeTile(this.api.state(),g.b);sound('snap');this.api.notice('An die Giebel angepasst.')}
  }
  if(g.type==='create'||g.type==='move'&&g.dirty){
   sound('wood');
   if(g.type==='create'&&g.q.snapped&&!flat(g.b))sound('snap');
   if(this.pipe&&g.b.t!=='floor')sound('cream');
  }
  if(g.type==='create'||g.type==='move'&&g.dirty&&this.pipe){
   glueNew([g.b],this.bs,this.pipe&&g.b.t!=='floor',this.glueWidth);
   this.studio.changeTile(this.api.state(),g.b);this.settle(g.b)
  }
  this.api.record(g.prev);this.select(g.b);
 }
 show(){
  if(this.roof.active){this.roof.show();return}
  const p=this.panel,b=this.current,tool=this.api.tool(),empty=!this.bs.length;
  const width='<details class="fold"><summary>Klebeguss · <span id="glueSize">'+this.glueWidth+' mm</span></summary>'+this.api.range('glueWidth','Stärke für neue Fugen',this.glueWidth,12,32,1,' mm')+'</details>';
  const opened=b&&p.querySelector('#sizes[open]')?.dataset.block===String(b.id);
  const h='<div class="headrow"><h2>Frei bauen</h2><button class="mini" id="overhead" title="Zwischen Draufsicht und 3D wechseln">'+ic('fit',17)+(this.studio.elev>1.3?'3D-Ansicht':'Draufsicht')+'</button></div>';
  if(!b){
   const modes='<div class="glueChoice"><strong>Kleben</strong><div class="segments" aria-label="Klebeart">'+[['manual','Selbst'],['auto','Auto'],['off','Ohne']].map(([key,title])=>'<button data-glue="'+key+'" aria-pressed="'+(this.glue===key)+'">'+title+'</button>').join('')+'</div></div>';
   p.innerHTML=h+modes+width+'<div class="piecePicker">'+types.map(k=>'<button class="piece '+(this.armed===k?'active':'')+'" data-build="'+k+'" aria-pressed="'+(this.armed===k)+'"><img src="thumbs/panel-'+k+'.png" alt="" draggable="false"><span>'+blockTypes[k]+'</span></button>').join('')+'</div><div class="buildNote">'+ic(this.armed?'icing':'pointer',21)+'<div>'+(
    tool==='erase'?'Tippe auf die Platte, die du mit ihrer Deko entfernen möchtest.':this.armed?'<b>'+blockTypes[this.armed]+' setzen</b><br>'+(this.armed==='floor'?'Tippe aufs Brett oder ziehe ein Rechteck.':this.pipe&&this.armed!=='roof'?'Ziehe eine Spur aus Zuckerguss. Die Platte setzt sich darauf.':'Ziehe eine Linie aufs Brett oder tippe für die Standardgröße.')+(this.armed==='floor'?' Danach kannst du Wände daraufsetzen.':this.glue==='manual'?' Tippe danach auf den Spritzbeutel und fahre die Fuge nach.':this.glue==='off'?' Die Platte bleibt lose.':''):empty?'Wähle ein Bauteil. Ziehe dann über das Brett, um es zu platzieren.':'Tippe auf eine Platte, um sie zu ändern. Ziehe eine freie Stelle zum Drehen.')+'</div></div><div class="miniTools"><button class="switch '+(this.snap?'on':'')+'" role="switch" aria-checked="'+this.snap+'" id="snap">Einrasten</button>'+(this.armed?'<button class="mini" id="stopDraw">'+ic('x',15)+'Abbrechen</button>':'<b>'+this.bs.length+' Platten</b>')+'</div><div class="extra"><p class="groupTitle">Teig für neue Platten</p>'+this.flavors(this.flavor)+'</div><button id="emptyBoard" class="pill soft">'+ic('reset')+'Leeres Brett</button>';
   p.querySelectorAll('[data-build]').forEach(o=>o.onclick=()=>this.arm(o.dataset.build));
   On('snap',()=>{this.snap=!this.snap;this.show();this.api.render()});
   if(this.armed)On('stopDraw',()=>this.arm(null));
   p.querySelectorAll('[data-glue]').forEach(btn=>btn.onclick=()=>{
    this.glue=btn.dataset.glue;
    this.show();this.api.render();
   });
   On('emptyBoard',()=>this.api.blank());
  }else{
   let ff=flat(b),r=this.api.range;
   const measure=(k,label,low,hi)=>r('custom-'+k,label,Math.round(b[k]*100),low,hi,1,' mm');
   const row='<div class="blockTools">'+button('twist','Um 90° drehen','rotate')+button('dupPanel','Kopieren','copy')+button('delPanel','Platte entfernen','trash')+'</div>';
   const mat=matching(b,this.bs);this.depth=2.38;
   p.innerHTML='<div class="headrow selectedHead"><button id="returnTools" aria-label="Alle Bauteile">'+ic('previous',17)+'</button><h2>'+blockLabel(b)+'</h2>'+row+'</div><button class="pill primary addMore" id="addMore">'+ic('plus')+'Weiterbauen</button><div class="plateActions"><button id="cutTile">'+ic('knife',18)+'Zuschneiden</button><button id="seam" class="'+(b.glued?'stuck':'')+'">'+ic(b.glued?'check':'icing',18)+(b.glued?'Kleber lösen':b.partial?'Weiterkleben':'Selbst kleben')+'</button></div><div id="jointNote"></div>'+width+'<details id="sizes" data-block="'+b.id+'" class="fold" '+(opened?'open':'')+'><summary>Maße &amp; Position</summary><div class="fields edits">'+
    measure('w','Breite',b.t==='port'?145:35,560)+(b.t==='triangle'?'':measure('h',ff?'Tiefe':'Wandhöhe',b.t==='port'?104:30,560))+
    (peak(b)?measure('r','Giebelhöhe',b.t==='triangle'?53:b.t==='port'?0:5,380):'')+
    (b.t==='roof'?r('custom-pitch','Neigung',b.pitch,0,89,1,'°'):'')+r('custom-a','Drehung',b.a,-180,180,1,'°')+
    measure('y','Höhe über Brett',0,580)+'</div></details>'+
    (peak(b)?'<div class="roofOptions">'+(mat.found?'<p>Abstand zum zweiten Giebel · '+Math.round(Math.abs(mat.dist)*100)+' mm</p>':r('depthMate','Haustiefe',238,65,480,1,' mm'))+'<div class="pair"><button id="makeRoof">Dach ergänzen</button><button id="houseAuto">Haus ergänzen</button></div></div>':'')+
    '<div class="miniTools"><span class="glueState">'+(locked(b,this.bs)?'Festgeklebt':b.partial?'Glasur begonnen':b.t==='floor'?'Bodenplatte':'Lose aufgestellt')+'</span><button class="mini" id="overhead">'+ic('fit',15)+(this.studio.elev>1.3?'3D-Ansicht':'Draufsicht')+'</button></div>'+
    '<div class="extra">'+this.flavors(b.flavor)+'</div><p class="note small">An der Platte ziehen zum Verschieben. Mit den roten Griffen legst du Länge und Richtung fest.</p>';
   On('addMore',()=>this.arm(null));On('returnTools',()=>this.arm(null));
   On('twist',()=>this.rotate());On('dupPanel',()=>this.duplicate());On('delPanel',()=>this.remove(b));
   On('cutTile',()=>this.bench.start(b,{...b}));
   this.gluer.show(b);
   if(b.t==='port'){
    const door=document.createElement('button');door.id='addDoor';door.className='mini';door.textContent='Tür einsetzen';
    door.onclick=()=>this.api.door(b);get('jointNote').after(door);
   }
   if(b.t==='roof'){
    const seat=fitGableRoof(b,this.bs);
    const tools=document.createElement('div');tools.className='pair roofFit';
    if(seat&&!locked(b,this.bs)&&Object.keys(seat).some(k=>Math.abs(seat[k]-b[k])>.003)){
     const fit=document.createElement('button');fit.id='fitGable';fit.textContent='An Giebel anpassen';
     fit.onclick=()=>{
      const before=this.api.snap();
      Object.assign(b,seat);glueNew([b],this.bs,this.pipe,this.glueWidth);
      sound('snap');this.commit(before,b);
     };
     tools.append(fit);
    }
    const chimney=document.createElement('button');chimney.id='addChimney';chimney.textContent='Kamin setzen';
    chimney.onclick=()=>this.api.chimney();tools.append(chimney);
    get('jointNote').after(tools);
   }
   if(peak(b)){
    On('makeRoof',()=>this.extend(false));On('houseAuto',()=>this.extend(true));
    if(!mat.found)get('depthMate').oninput=e=>{this.depth=this.api.setRange(e)/100};
   }
   for(let input of p.querySelectorAll('.edits input')){
    const field=input.id.slice(7);
    input.oninput=e=>{
     this.buffer??=this.api.snap();const value=this.api.setRange(e);
     b[field]=['pitch','a'].includes(field)?value:value/100;
     const pose=['y','a','pitch'].includes(field);
     const lifted=pose&&this.unglue(b);
     this.studio.changeTile(this.api.state(),b,pose&&!lifted);this.api.moving()
    };
    input.onchange=()=>{
     const before=this.buffer;this.buffer=null;if(!before)return;
     if(['w','h','r'].includes(field)&&this.cutPreview(b,before,field))return;
     this.api.record(before);this.api.render();this.show()
    };
   }
  }
  get('glueWidth').oninput=e=>{
   this.glueWidth=this.api.setRange(e);get('glueSize').textContent=this.glueWidth+' mm';
   try{localStorage.setItem('Zimtzauber-Guss',this.glueWidth)}catch{}
  };
  groupControls(p,ic);
  coach(this,'build',this.parts);
  if(!this.armed&&tool==='select')this.roof.offer();
  On('overhead',()=>{let s=this.studio;s.yaw=s.elev>1.3?.48:0;s.elev=s.elev>1.3?.55:1.482;s.pan.set(0,0,0);s.zoom=1;this.show();this.panel.scrollTop=0;this.api.render()});
  p.querySelectorAll('[data-flavor]').forEach(o=>o.onclick=()=>{
   let prev=this.api.snap();this.flavor=Number(o.dataset.flavor);
   if(b){b.flavor=this.flavor;this.studio.changeTile(this.api.state(),b);this.api.record(prev)}
   this.show();this.api.render()
  })
 }
 flavors(v){return '<div class="choices">'+['Honig','Kakao','Karamell'].map((f,i)=>'<button data-flavor="'+i+'" class="choice '+(i===v?'active':'')+'"><i></i>'+f+'</button>').join('')+'</div>'}
}
