import {candlelight} from './lights.js';
import {pattern,patternGuide} from './pattern.js';
import {setupShelf,tutorial,coach,icingStroke} from './mobile.js';
import {crossing} from './edges.js';
import {setupReset} from './reset.js';
import {sound,setupSound} from './sound.js';
import {refine,perimeter,nearestBorder} from './piping.js';
import {openPhoto} from './photo.js';
import {readLink} from './houseLink.js';
const linkModel=id=>id===4?example():recipe(id);
let sharedView;
import {Builder} from './builder.js';
import {example,blank} from './example.js';
import {validateBlocks} from './freestyle.js';
let builder,resume=null,drawPattern=null;
const decorating=()=>mode!=='intro'&&state.decorStep!=null;
function finishPattern(part,last){
 const before=snap();
 if(part){
  Object.assign(state.cfg,part.settings);
  state.parts.push(...part.items);
 }
 if(!part||last){
  delete state.decorStep;defaultCandy();
  if(last){sound('done');notice('Dein Häuschen ist fertig!')}
 }else state.decorStep++;
 rebuild();home();ui();panel.scrollTop=0;record(before);
}
import * as T from 'three';
import {V,pi,initMaterials,recipe,recipes,assembly,buildPlan,items,defaultColors,palette,flavours,dimensions,cfg0,placeAnchor,stroke} from './bakery.js';
import {Studio} from './studio.js';
import {ic} from './icons.js';
import biscuitUrl from './media/biscuit.webp';
const $=s=>document.querySelector(s),el=id=>document.getElementById(id);
const canvas=el('world'),stage=el('stage'),panel=el('content'),popup=el('dialog'),row=el('actions');
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),key='Zimtzauber-Haus-1',num=x=>Math.round(x*10000)/10000;
const viewSmall=()=>matchMedia('(max-width:760px)').matches;
const names=['Kirschrot','Vanilleweiß','Rosa','Honiggelb','Minzgrün','Himmelblau','Kakao'];
const pages=[['peppermint','cane','heart','drop','lentil','star','man','flake','pine'],['nonpareil','berry','domino','ivory','cat','bear','pretzel','choco','mallow'],['window','door','chimney','wreath','snow','bow','pearl']];
const sets=[pages.slice(),[1,10,19].map((n,i)=>Array.from({length:i===2?6:9},(_,j)=>'zw'+String(n+j).padStart(2,'0')))];
pages.push(...sets[1]);
const labels={pipe:'Zuckerguss',dots:'Tupfen',sprinkles:'Streusel'};
const allKeys=pages.flat(), snap=()=>JSON.stringify(state);
let state=example(),mode='intro',tool='select',page=0,choice=0,selected=-1,kind='lentil',tone=0,amount=100,angle=0,brush='pipe',frost=1,radius=7,studio,frame,toastTimer,history=[],future=[],started=false,local=true,interactive=false;
let tmp=null,touch=null,drag=null,stamping=false,buildTimer=0,buildFrame=0,previewTimer=0;
const part=()=>state.parts[selected],making=()=>state.cfg.step>=0;
const setClick=(id,f)=>el(id).onclick=f;
const active=(b,on)=>{b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))};
function notice(t,d=2100){let a=el('toast');a.textContent=t;a.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>a.hidden=true,d)}
function hud(){
 const n=state.cfg.blocks?.length||0;
 const list=el('partList');
 list.hidden=mode!=='build'||!n;
 list.title='Bauteilliste · '+n+(n===1?' Bauteil':' Bauteile');
 list.setAttribute('aria-label',list.title);
 el('partCount').textContent=n;
 el('undo').disabled=!history.length;el('redo').disabled=!future.length;
 el('title').firstElementChild.textContent=state.name;
 document.body.classList.toggle('night',state.cfg.night);
 let w=el('weather');w.innerHTML=ic(state.cfg.night?'sun':'moon');
 w.title=state.cfg.night?'Tageslicht einschalten':'Abendlicht einschalten';w.setAttribute('aria-label',w.title);
 for(let id of ['select','pan','erase'])active(el(id),tool===id);
 for(let id of ['build','deco','ice'])active(el(id),mode===id);
 document.body.classList.toggle('guided',making()||decorating());
 document.body.classList.toggle('sandbox',!!state.cfg.blocks&&mode==='build');
 document.body.classList.toggle('isFree',!!state.cfg.blocks);
 studio.drawing=!!state.cfg.blocks&&mode==='build'&&!document.body.classList.contains('focus');
 if(!studio.drawing&&builder)builder.layer.innerHTML='';
 document.body.classList.toggle('intro',mode==='intro');
}
function persist(){
 try{localStorage.setItem(key,snap());local=true}
 catch{if(local)notice('Lokaler Speicher ist voll. Sichere dein Haus als Datei.',4000);local=false}
}
function record(prev){
 if(!prev||prev===snap())return;
 history.push(prev);
 if(history.length>60)history.shift();future=[];persist();hud();
}
function travel(from,to){
 if(!from.length||staging||builder.drag||mode==='intro')return;
 let last=making(),wasFree=!!state.cfg.blocks;to.push(snap());state=JSON.parse(from.pop());selected=-1;
 if(making())mode='guide';else if(state.cfg.blocks)mode='build';else if(last||mode==='intro')mode='deco';builder.reset();
 tool='select';rebuild();if(last||making()||wasFree!==!!state.cfg.blocks||decorating()||drawPattern)home();ui();persist();
}
function resetTool(t='select'){
 if(builder.armed||t!=='select')builder.reset();tool=t;selected=-1;studio.clearPreview();render();ui();
}
function home(){
 studio.reset();
 if(state.cfg.blocks&&mode==='build'){studio.elev=state.cfg.blocks.length?.55:.83;studio.yaw=state.cfg.blocks.length?.47:.19}
 if(decorating()){
  const step=pattern(state.cfg)[state.decorStep];
  studio.yaw=step.yaw;studio.elev=step.elev;
  studio.zoom=step.name==='Garten'?1:1.13;
 }else if(making()){
  let st=stepInfo();studio.yaw=st.yaw;studio.elev=st.elev;
 }
 render();
}
function render(){
 if(frame)return;frame=requestAnimationFrame(()=>{frame=0;paint()})
}
function paint(){
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!studio||!w||!h)return;
 let ratio=Math.min(Math.max(1.38,devicePixelRatio),2,Math.sqrt((studio.mobile?2100000:4000000)/(w*h)));
 studio.view(w,h,ratio);
 if(builder?.bench.active){builder.bench.paint();return}
 studio.render(interactive);
 el('zoom').textContent=Math.round(studio.zoom*100)+' %';
 if(making())drawGuide();builder.draw();drawPattern?.();
}
function moving(){
 interactive=true;clearTimeout(previewTimer);
 previewTimer=setTimeout(()=>{interactive=false;render()},145);
 render()
}
function rebuild(){
 clearTimeout(buildTimer);cancelAnimationFrame(buildFrame);buildFrame=0;
 studio.build(state);if(builder.roof.active)builder.roof.renderPreview();hud();render();
}
function zoom(v){studio.zoom=clamp(v,.63,2.85);moving()}
function previousHouse(){
 const before=resume?JSON.stringify(resume):snap();
 resume=null;return before;
}
function startFree(sample=false){
 if(staging)return;el('toast').hidden=true;
 tutorial(false);
 let prev=previousHouse();state=sample?example():blank();mode='build';
 selected=-1;tool='select';defaultCandy();
 builder.glue='manual';builder.reset(sample?null:'floor');popup.close();rebuild();home();ui();panel.scrollTop=0;record(prev);persist();
 if(!sample)welcome();
}
const introKey='Zimtzauber-Einstieg';
let welcomed=false;
function welcome(manual=false){
 if(!manual&&welcomed)return;
 welcomed=true;
 // Older versions stored either "1" or a release number. Both mean seen.
 for(const store of ['localStorage','sessionStorage']){
  try{
   if(!manual&&window[store].getItem(introKey)!==null)return;
   window[store].setItem(introKey,'1');
   break;
  }catch{}
 }
 tutorial(true,()=>finishLesson(!manual));coach(builder,mode,state.parts);
}
function finishLesson(fresh){
 if(fresh){
  startFree();
  studio.reset();home();
 }
 sound('done');
 const banner=document.createElement('div');
 banner.className='lessonDone';banner.setAttribute('role','status');
 banner.innerHTML='<img src="logo.svg" alt=""><strong>Geschafft!</strong><span>'+(fresh?'Jetzt kannst du frei bauen.':'Du kannst jetzt weiterbauen.')+'</span>';
 stage.append(banner);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced){
  for(let i=0;i<32;i++){
   const fleck=document.createElement('i'),side=i%2?1:-1;
   const lift=65+(i*37)%85,spread=18+(i*31)%82;
   fleck.style.background=palette[i%6];fleck.style.left=side<0?'0':'100%';
   banner.append(fleck);
   fleck.animate([{transform:'translate(0,0)',opacity:0},{opacity:1,offset:.12},
    {transform:'translate('+side*spread+'px,-'+lift+'px) rotate(215deg)',offset:.55,opacity:1},
    {transform:'translate('+side*spread*1.25+'px,65px) rotate(510deg)',opacity:0}],{duration:1380,delay:i*12,fill:'both'});
  }
 }
 setTimeout(()=>banner.remove(),2500);
}
function start(i,assemble){
 if(staging)return;
 builder.reset();
 let prev=previousHouse();let preserve=mode==='intro'?state.cfg.night:null;state=assemble?assembly(i):recipe(i);if(preserve!==null&&!assemble)state.cfg.night=preserve;mode=assemble?'guide':i===4?'build':'deco';choice=i;
 tool='select';selected=-1;defaultCandy();popup.close();rebuild();home();ui();record(prev);persist();
}
function templates(){
 modal('Vorlagen','<div id="templatesGrid">'+[0,3,1,2].map(i=>'<button data-rec="'+i+'"><img src="thumbs/template'+i+'.png" alt="">'+recipes[i]+'</button>').join('')+'<button data-rec="4">'+ic('plus')+'Frei bauen · Leeres Brett</button></div><button id="sampleLink" class="pill">'+ic('edit',18)+'Honighäuschen umbauen</button><p>Du kannst den Wechsel rückgängig machen.</p>');
 setClick('sampleLink',()=>startFree(true));
 $('#templatesGrid').onclick=e=>{
  let b=e.target.closest('button');if(!b)return;let i=Number(b.dataset.rec);
  if(i===4)return startFree();
  modal(recipes[i],'<img class="demo" alt="" src="thumbs/template'+i+'.png"><button id="newKit" class="pill primary">'+ic('icing')+'Von Grund auf bauen</button><button id="newStyle" class="pill">'+ic('candy')+'Verzierte Vorlage öffnen</button>');
  setClick('newKit',()=>start(i,true));setClick('newStyle',()=>start(i,false));
 }
}
function modal(title,html){
 el('modal').innerHTML='<h2 id="modalHeading">'+title+'</h2>'+html;
 if(!popup.open)popup.showModal();
}
let rainbow=true,rainbowIndex=0;
const rainbowTones=[0,3,4,5,2,6,1];
function defaultCandy(){
 kind='lentil';rainbow=true;rainbowIndex=0;tone=rainbowTones[0];page=0;
 angle=0;amount=100;thumbScroll=0;brush='pipe';edgeStyle='free';
}
function colorControl(col){
 const lentil=kind==='lentil'&&mode==='deco';
 const multi=lentil&&rainbow;
 if(multi)col=-1;
 const mix=lentil?'<button id="rainbow" aria-pressed="'+multi+'" title="Farbe nach jeder Schokolinse wechseln"><i></i>Bunt</button>':'';
 return '<div class="field"><strong>Farbe</strong>'+mix+'<div class="colors">'+palette.map((c,i)=>'<button aria-label="'+names[i]+'" title="'+names[i]+'" class="color '+(i===1?'light ':'')+(col===i?'active':'')+'" data-col="'+i+'" style="--c:'+c+'" aria-pressed="'+(col===i)+'">'+(col===i?ic('check',16):'')+'</button>').join('')+'</div></div>'
}
function range(id,label,v,min,max,step,suffix){
 let pos=100*(v-min)/(max-min);
 return '<div class="field"><div class="row"><label for="'+id+'">'+label+'</label><output for="'+id+'">'+Math.round(v)+suffix+'</output></div><input id="'+id+'" data-unit="'+suffix+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" style="--pos:'+pos+'%"></div>';
}
function setRange(e){
 let input=e.target,v=input.valueAsNumber;
 input.style.setProperty('--pos',(v-input.min)/(input.max-input.min)*100+'%');input.previousElementSibling.lastElementChild.textContent=Math.round(v)+input.dataset.unit;
 return v;
}
function showStart(){
 if(sharedView){
  sharedView=null;document.body.classList.remove('visiting');
  window.history.replaceState(null,'',location.pathname+location.search);
 }
 if(builder.drag||builder.bench.active||staging||stamping)return;
 if(mode!=='intro'){resume=state;persist()}
 builder.reset();clearGuide();state=example();mode='intro';tool='select';selected=-1;
 rebuild();home();ui();panel.scrollTop=0;
}
function intro(){
 if(sharedView){
  panel.innerHTML='<div class="entryMenu guest"><div class="menuLabel">'+ic('sparkle',16)+' Für dich gebacken</div><h2>Ein kleiner Zimtgruß</h2><p>Zieh am Haus, um es zu drehen.</p><button id="makeOwn" class="pill primary">'+ic('house',19)+'Eigenes Haus bauen</button></div>';
  setClick('makeOwn',showStart);
  return;
 }
 if(!state.cfg.blocks)return guidedChooser();
 const pictures=(names)=>'<span class="menuArt">'+names.map(n=>'<img alt="" src="thumbs/'+n+'.png" draggable="false">').join('')+'</span>';
 panel.innerHTML='<div class="entryMenu"><div class="menuLabel">'+ic('sparkle',16)+' Deine Backstube</div>'+
  '<h2>Los geht’s!</h2><p>Wie möchtest du dein Haus bauen?</p>'+
  '<div class="menuChoices"><button id="emptyStart">'+pictures(['panel-floor','panel-gable','cane'])+'<span><b>Frei bauen</b><small>Mit leerem Brett</small></span>'+ic('next',20)+'</button>'+
  '<button id="chooseTemplates">'+pictures(['template0'])+'<span><b>Vorlagen</b><small>Bauen oder verzieren</small></span>'+ic('next',20)+'</button></div>'+
  '<div id="villageSoon"><span class="villageArt" aria-hidden="true">'+[1,2,0].map(i=>'<img alt="" draggable="false" src="thumbs/template'+i+'.png">').join('')+'</span><b>Zimtdorf</b><small>Kommt bald</small></div>'+
  (resume?'<button id="resume">'+ic('rotate',17)+'<span>Weiterspielen<small></small></span>'+ic('next',16)+'</button>':
  '<button id="editSample">'+ic('edit',16)+'Dieses Haus umbauen</button>')+
  '<span class="buildVersion">Zimtzauber · 3.1.2</span><a class="githubLink" href="https://github.com/LeonTOfficial" target="_blank" rel="noopener noreferrer">LeonTOfficial auf GitHub ↗</a></div>';
 setClick('emptyStart',()=>startFree());
 setClick('chooseTemplates',()=>{choice=0;state=recipe(0);rebuild();home();guidedChooser()});
 if(resume){
  $('#resume small').textContent=resume.name;
  setClick('resume',()=>{
   builder.reset();defaultCandy();state=resume;resume=null;mode=making()?'guide':state.cfg.blocks?'build':'deco';
   if(mode==='build'&&!state.cfg.blocks.length)builder.reset('floor');
   selected=-1;tool='select';rebuild();home();ui();panel.scrollTop=0;
  });
 }else setClick('editSample',()=>startFree(true));
}
function guidedChooser(){
 panel.innerHTML='<button id="guidedBack">'+ic('previous',16)+'Startmenü</button>'+
  '<div class="introHead"><h2>Wähle dein Haus</h2><p>Baue es Schritt für Schritt oder verziere das fertige Haus.</p></div>'+
  '<div class="kitCards" role="group" aria-label="Hausvorlagen">'+[0,3,1,2].map(i=>
   '<button data-house="'+i+'" aria-pressed="'+(i===choice)+'"><img draggable="false" alt="" src="thumbs/template'+i+'.png">'+
   '<span>'+recipes[i]+'</span>'+ic('check',15)+'</button>').join('')+'</div>'+
  '<div class="kitSummary"><span>'+ic('house',19)+'<b id="kitCount"></b></span><span>'+ic('candy',19)+'48 Dekomotive</span></div>'+
  '<button id="begin" class="pill primary">'+ic('icing',22)+'Selber bauen</button>'+
  '<button class="pill" id="skip">'+ic('sparkle',19)+'Vorlage verzieren</button>';
 const cards=panel.querySelectorAll('[data-house]');
 const updateCount=()=>{el('kitCount').textContent=buildPlan(studio.ds).length+' Bauteile'};
 updateCount();
 cards.forEach(b=>b.onclick=()=>{
  choice=+b.dataset.house;state=recipe(choice);rebuild();home();
  cards.forEach(card=>card.setAttribute('aria-pressed',String(card===b)));
  updateCount();
 });
 setClick('guidedBack',showStart);
 setClick('begin',()=>start(choice,true));
 setClick('skip',()=>start(choice,false));
}
function deco(){
 const category=page>=3?1:0;
 const keyList=viewSmall()?sets[category].flat():pages[page];
 const title=['Dekoration','Naschwerk','Details','Süßigkeiten','Figuren & Deko','Gebäck'][page];
 const disabledColors=kind.startsWith('zw')||['pine','snow','window','door','wreath','chimney'].includes(kind);
 panel.innerHTML='<div class="headrow"><h2>'+(viewSmall()?'Dekoration':title)+'</h2><div class="pages"><button aria-label="Vorige Seite" id="prev">'+ic('previous')+'</button><span id="pageLabel">'+(page%3+1)+' von 3</span><button aria-label="Nächste Seite" id="next">'+ic('next')+'</button></div><span class="scrollHint">Wischen '+ic('next',14)+'</span></div><div class="segments families" aria-label="Dekoset"><button data-set="0" aria-pressed="'+(!category)+'">Klassisch</button><button data-set="1" aria-pressed="'+!!category+'">'+ic('candy',16)+'Zimtwerk</button></div><div id="grid">'+keyList.map(k=>'<button class="piece '+(kind===k&&tool==="select"?"active":"")+'" title="'+items[k][0]+'" data-kind="'+k+'" aria-pressed="'+(kind===k)+'"><img draggable="false" alt="" src="thumbs/'+k+'.png"><span>'+items[k][0]+'</span></button>').join('')+'</div><div class="settings">'+(disabledColors?'':colorControl(tone))+range('size','Größe',amount,35,220,1,' %')+'</div><p class="hint">'+ic('pointer')+''+(kind==='chimney'?'Tippe auf eine Dachfläche.':'Klicken zum Platzieren, ziehen zum Drehen.')+'</p>';
 panel.querySelectorAll('[data-set]').forEach(o=>o.onclick=()=>{thumbScroll=0;choose(+o.dataset.set?'zw01':'lentil');panel.scrollTop=0;});
 setClick('prev',()=>{page=category*3+(page+2)%3;ui()});setClick('next',()=>{page=category*3+(page+1)%3;ui()});
 document.querySelectorAll('[data-kind]').forEach(b=>{
  b.addEventListener('pointerdown',e=>gridStart(b,e));b.onclick=()=>{if(!stamping)choose(b.dataset.kind)}
 });
 if(viewSmall()){
  const sc=el('grid');
  sc.scrollLeft=thumbScroll;
  const refresh=()=>{
   thumbScroll=sc.scrollLeft;
   const stride=sc.children[1].offsetLeft-sc.children[0].offsetLeft;
   const first=Math.round(thumbScroll/stride),n=sc.children.length;
   el('pageLabel').textContent=(first+1)+'–'+Math.min(n,first+Math.round(sc.clientWidth/stride))+' von '+n;
   el('prev').disabled=thumbScroll<1;el('next').disabled=thumbScroll+sc.clientWidth>=sc.scrollWidth-1;
  };
  sc.onscroll=refresh;refresh();
  for(const [id,dir] of [['prev',-1],['next',1]])setClick(id,()=>sc.scrollBy({left:dir*sc.clientWidth*.85,behavior:'smooth'}));
 }
 bindControls();
}
let thumbScroll=0;
function choose(k){
 if(k==='lentil'&&kind!==k)rainbow=true;
 selected=-1;kind=k;page=pages.findIndex(p=>p.includes(k));angle=0;tone=k==='lentil'&&rainbow?rainbowTones[rainbowIndex]:defaultColors[kind];amount=100;resetTool();
}
let edgeStyle='free';
function ice(){
 const hints={free:'Für Linien, Bögen, Kreise und Vierecke am Ende kurz stillhalten.',trace:'Fahre am Rand entlang. Auch auf den schmalen Seiten rastet der Guss ein.',auto:'Tippe auf eine Platte, um ihren Rand zu verzieren.'};
 const styles=brush==='pipe'?'<div class="segments edgeStyle">'+[['free','Freihand'],['trace','Nachziehen'],['auto','Auto']].map(([id,name])=>'<button data-edge="'+id+'" aria-pressed="'+(edgeStyle===id)+'">'+name+'</button>').join('')+'</div><p class="edgeHint">'+hints[edgeStyle]+'</p>':'';
 let icons=['<path d="M5 26 Q13 -1 27 21 T55 11" stroke="#fffdf3" stroke-width="8" fill="none" stroke-linecap="round"/>',Array.from({length:5},(_,i)=>'<circle cx="'+(6+i*12)+'" cy="'+(22+7*Math.cos(i*1.36))+'" r="5.6" fill="#fffdf3"/>').join(''),Array.from({length:18},(_,i)=>'<rect x="-4" y="-2" width="8" height="4" rx="2" fill="'+palette[i%6]+'" transform="translate('+(6+(i*19)%49)+' '+(9+(i*13)%26)+') rotate('+(i*23)+')"/>').join('')];
 panel.innerHTML='<div class="headrow"><h2>Zierguss</h2></div><div class="choices">'+Object.entries(labels).map(([k,l],i)=>'<button data-brush="'+k+'" class="mode '+(k===brush?'active':'')+'"><svg viewBox="0 0 60 42">'+icons[i]+'</svg>'+l+'</button>').join('')+'</div>'+styles+'<div class="settings">'+(brush!=='sprinkles'?colorControl(frost):'')+range('width','Stärke',radius,2,18,1,' mm')+'</div><div class="extra"><h3>Nur zum Verzieren</h3><p class="note">Male mit dem Spritzbeutel auf dein Haus. Zum Festkleben wähle unter „Bauen“ eine Platte und dann „Selbst kleben“.</p><button id="rotateView" class="pill">'+ic('spin')+'Ansicht drehen</button></div>';
 panel.querySelectorAll('[data-edge]').forEach(b=>b.onclick=()=>{edgeStyle=b.dataset.edge;resetTool()});
 document.querySelectorAll('[data-brush]').forEach(b=>b.onclick=()=>{brush=b.dataset.brush;resetTool()});
 setClick('rotateView',()=>{studio.yaw+=pi/2;render()});bindControls();
}
function bindControls(){
 if(el('rainbow'))setClick('rainbow',()=>{
  rainbow=!rainbow;selected=-1;tool='select';
  if(rainbow)tone=rainbowTones[rainbowIndex];
  studio.clearPreview();ui();render();
  if(rainbow)notice('Jede Schokolinse bekommt eine neue Farbe.');
 });
 panel.querySelectorAll('.color').forEach(b=>b.onclick=()=>{
  let prev=snap();const color=+b.dataset.col;
  if(mode==='deco'){tone=color;if(kind==='lentil')rainbow=false}else frost=color;
  if(part()){part().color=color;studio.update(part(),selected);record(prev)}
  studio.clearPreview();tool='select';ui();render();
 });
 let r=panel.querySelector('input[type=range]');
 r.oninput=e=>{
  tmp??=snap();
  if(mode==='deco')amount=setRange(e);else radius=setRange(e);
  if(part()){part().size=num(mode==='deco'?items[kind][1]*amount/100:radius/100);studio.update(part(),selected);moving()}
 };
 r.onchange=()=>{record(tmp);tmp=null};
}
function build(){
 if(state.cfg.blocks){builder.show();return}
 const c=state.cfg;
 let toggles={walls:'Wände',roof:'Dach',door:'Tür',windows:'Fenster',chimney:'Schornstein',trim:'Wandglasur',icing:'Dachglasur',garden:'Garten'};
 if(c.aframe)delete toggles.chimney;
 panel.innerHTML='<div class="headrow"><h2>Hausform</h2><button class="mini" id="kitAgain">'+ic('icing',16)+'Bausatz</button></div><details class="fold"><summary>Maße</summary><div class="fields">'+range('w','Breite',c.w*100,258,397,1,' mm')+range('d','Tiefe',c.d*100,230,363,1,' mm')+(c.aframe?'':range('h','Wandhöhe',c.h*100,155,255,1,' mm'))+range('r','Dachhöhe',c.r*100,c.aframe?205:115,c.aframe?363:233,1,' mm')+'</div></details><div class="extra"><p class="groupTitle">Lebkuchen</p><div class="choices">'+flavours.map((f,i)=>'<button data-flavor="'+i+'" class="choice '+(c.flavor===i?'active':'')+'"><i></i>'+f+'</button>').join('')+'</div></div><div class="extra"><p class="groupTitle">Bauteile & Extras</p><div class="switches">'+Object.keys(toggles).map(k=>'<button role="switch" aria-checked="'+c[k]+'" class="switch '+(c[k]?'on':'')+'" data-setting="'+k+'" '+((!c.walls&&!['walls','garden'].includes(k))||(!c.roof&&['chimney','icing'].includes(k))?'disabled':'')+'>'+toggles[k]+'</button>').join('')+'</div></div>';
 panel.querySelector('.choices').style.setProperty('--swatch','url('+biscuitUrl+')');
 setClick('kitAgain',templates);
 panel.querySelectorAll('[data-setting],[data-flavor]').forEach(b=>b.onclick=()=>{
  let prev=snap(),key=b.dataset.setting;if(key)c[key]=!c[key];else c.flavor=Number(b.dataset.flavor);record(prev);rebuild();ui();
 });
 panel.querySelectorAll('input').forEach(r=>{
  r.oninput=e=>{tmp??=snap();c[r.id]=setRange(e)/100;clearTimeout(buildTimer);buildTimer=setTimeout(rebuild,92)};
  r.onchange=()=>{record(tmp);tmp=null;rebuild()};
 });
}
function selectionUI(){
 let p=part();row.hidden=!p;
 if(!p)return;
 row.innerHTML='<b>'+(p.pts?labels[p.type]:items[p.type][0])+'</b><span class="divider"></span>'+(p.pts?'':'<button id="turn" aria-label="Drehen" title="90° drehen (R)">'+ic('rotate',18)+'</button><button id="clone" aria-label="Duplizieren" title="Duplizieren">'+ic('copy',18)+'</button>')+'<button id="remove" aria-label="Entfernen" title="Entfernen">'+ic('trash',19)+'</button><button id="done" aria-label="Auswahl aufheben">'+ic('check')+'</button>';
 if(!p.pts){setClick('turn',rotate);setClick('clone',duplicate)}
 setClick('remove',()=>remove(selected));setClick('done',()=>resetTool());
}
function ui(){
 if(builder?.bench.active){builder.bench.show();return}
 const old=panel.scrollTop;hud();selectionUI();
 stage.querySelector('.patternTargets')?.remove();drawPattern=null;
 if(decorating()){
  clearGuide();
  drawPattern=patternGuide({panel,stage,studio,state,advance:finishPattern,exit:()=>finishPattern(null,true)});
  render();
 }else if(making())guideUI();else {clearGuide();({intro,build,deco,ice})[mode]()}
 panel.scrollTop=old;
 if(mode!=='build')coach(builder,mode,state.parts);
}
// The assembly guide is projected from the actual contact edges of each biscuit.
import {panelPiece} from './bakery.js';
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
svg.id='guide';stage.insertBefore(svg,canvas.nextSibling);
const bag=document.createElement('div');bag.id='bag';bag.hidden=true;stage.appendChild(bag);
bag.innerHTML='<svg viewBox="0 0 90 140" width="79" height="123"><defs><linearGradient id="milk" x1="0" x2="1"><stop stop-color="#bba890"/><stop offset=".23" stop-color="#f8ebd9"/><stop offset=".54" stop-color="white"/><stop offset="1" stop-color="#d2c4ac"/></linearGradient><linearGradient id="metal"><stop stop-color="#644f45"/><stop offset=".45" stop-color="white"/><stop offset=".68" stop-color="#98908d"/><stop offset="1" stop-color="#4f4747"/></linearGradient></defs><path d="M37 24 24 4 43 7 62 1 54 24 Q91 30 63 84 L51 113H39L27 85 Q-1 35 37 24" fill="url(#milk)"/><path d="M35 21Q45 18 55 21L54 28H36Z" fill="#be3426"/><path d="M37 107H53L48 137H42Z" fill="url(#metal)"/><path d="M42 69Q29 62 33 55Q37 50 45 57Q52 49 57 56Q61 63 45 72Z" fill="#c43932"/></svg>';
const cells=48;
const wet=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshStandardMaterial({color:0xfff8ec,roughness:.31}),cells*3);
wet.frustumCulled=false;wet.castShadow=false;wet.receiveShadow=true;wet.count=0;
function freshIcing(){
 let n=0;
 if(making()){
  const pose=new T.Object3D();
  stepInfo().lines.forEach(([a,b],i)=>{
   const start=V(...a),end=V(...b);
   const length=start.distanceTo(end)/cells;
   pose.quaternion.setFromUnitVectors(V(0,0,1),end.clone().sub(start).normalize());
   state.glue[i]?.forEach((filled,k)=>{
    if(!filled)return;
    let r=.092+.004*Math.sin(k*1.6);
    pose.position.lerpVectors(start,end,(k+.5)/cells);pose.position.y+=.152;
    pose.scale.set(r,r,length+.055);pose.updateMatrix();wet.setMatrixAt(n++,pose.matrix);
   })
  })
 }
 wet.count=n;wet.instanceMatrix.needsUpdate=true;render();
}

const stepInfo=()=>buildPlan(studio.ds)[state.cfg.step];
let guideLines=[],placement=null,placementAt=-1,guidePos=null,autoRAF=0,staging=false;
function clearGuide(){
 wet.count=0;svg.innerHTML='';bag.hidden=true;guideLines=[];guidePos=null;
 cancelAnimationFrame(autoRAF);autoRAF=0;
 if(placement){
  studio.scene.remove(placement);
  placement.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
  placement=null;placementAt=-1;
 }
}
function coverage(){
 const st=stepInfo();if(!st.lines.length)return 1;
 return st.lines.reduce((a,line,i)=>a+(state.glue?.[i]||[]).filter(Boolean).length,0)/(cells*st.lines.length);
}
function guideUI(){
 clearGuide();const arr=buildPlan(studio.ds),idx=state.cfg.step,st=arr[idx];
 if(!state.glue)state.glue=[];
 st.lines.forEach((v,i)=>{if(!state.glue[i])state.glue[i]=Array(cells).fill(0)});
 panel.innerHTML='<div class="guideHead"><div class="eyebrow">Schritt '+(idx+1)+' von '+arr.length+'</div><h2>'+st.label+'</h2><p id="stepText"></p></div><div id="stepMeter"><div class="row"><strong>Zuckerguss</strong><output id="meterText"></output></div><div class="meter"><div></div></div></div><button id="place" class="pill primary"></button><button id="assist" class="pill">'+ic('icing')+'Mit Spritzhilfe</button><div class="extra kitList"><h3>Bausatz</h3>'+arr.map((t,i)=>'<div class="pieceRow '+(i<idx?'complete':i===idx?'current':'')+'"><span>'+(i<idx?ic('check',15):i+1)+'</span>'+t.label+'</div>').join('')+'</div>';
 setClick('place',placePiece);setClick('assist',assist);
 syncGuide();render();
}
function syncGuide(){
 if(!making())return;
 freshIcing();
 let n=coverage(),step=stepInfo();let ok=n>=1;
 el('meterText').textContent=Math.floor(n*100)+' %';
 $('.meter div').style.width=n*100+'%';
 el('stepMeter').hidden=!step.lines.length;
 el('place').disabled=!ok||staging;el('place').innerHTML=ic('plus')+(step.id==='base'?'Bodenplatte auflegen':'Bauteil einsetzen');
 el('stepText').textContent=ok?(step.id==='base'?'Beginne mit der Bodenplatte aus Lebkuchen. Tippe auf die Platte, um sie aufzulegen.':'Die Klebekanten sind bereit. Tippe auf das schwebende Bauteil, um es einzusetzen.'):'Fahre die gestrichelten Linien mit gedrücktem Spritzbeutel nach.';
 el('assist').hidden=ok;el('assist').disabled=!!autoRAF;
 if(!ok||placement)return;
 placement=panelPiece(studio.ds,step.id);
 placement.traverse(m=>{if(m.isMesh){
  m.material=m.material.clone();m.material.opacity=.83;m.material.transparent=true;m.castShadow=false;
 }});
 placement.position.y=step.id==='base'?.34:.53;
 if(step.id.startsWith('roof'))placement.position.x=step.id==='roofR'?.42:-.42;
 placementAt=state.cfg.step;studio.scene.add(placement);
 bag.hidden=true;render();
}
function project(v){
 let pt=V(...v);pt.y+=.14;pt.project(studio.camera);
 return [(pt.x+1)*stage.clientWidth*.5,(1-pt.y)*stage.clientHeight*.5];
}
const lerp2=([x,y],[xx,yy],t)=>[x+(xx-x)*t,y+(yy-y)*t];
function drawGuide(){
 if(!making()||!el('meterText'))return;
 const st=stepInfo();
 let paths=[],curves=[];
 guideLines=st.lines.map(([a,b])=>[project(a),project(b)]);
 guideLines.forEach(([a,b],i)=>{
  let arr=state.glue[i];if(!arr)return;
  let first=-1;
  for(let j=0;j<=cells;j++){
   if(j<cells&&!arr[j]&&first<0)first=j;
   if((j===cells||arr[j])&&first>=0){
    let seg='M'+lerp2(a,b,first/cells).join(' ')+' L'+lerp2(a,b,j/cells).join(' ');
    paths.push('<path d="'+seg+'" stroke="#773b20" opacity=".8" stroke-width="8"/><path d="'+seg+'" stroke="#fff5cb" stroke-width="4" stroke-dasharray="6 9"/>');
    first=-1;
   }
  }
 });
 if(st.lines.length&&coverage()<1){
  let i=state.glue.findIndex(a=>a.includes(0));
  if(i>=0&&guideLines[i]){
   let point=lerp2(...guideLines[i],(state.glue[i].indexOf(0)+.5)/cells);
   if(!drag&&!autoRAF)curves.push('<circle cx="'+point[0]+'" cy="'+point[1]+'" r="9" stroke="#fffdf6" stroke-width="3" fill="#c53326"/>');
   bag.hidden=false;moveBag(guidePos||point);
  }
 }else bag.hidden=true;
 svg.innerHTML='<g stroke-linecap="round" fill="none">'+paths.join('')+curves.join('')+'</g>';
}
function moveBag([x,y]){bag.style.left=x+'px';bag.style.top=y+'px'}
function gluePoint(x,y){
 let nearest=null,dist=Infinity;
 for(let [i,[a,b]] of guideLines.entries()){
  let u=b[0]-a[0],v=b[1]-a[1],t=clamp(((x-a[0])*u+(y-a[1])*v)/(u*u+v*v+.001),0,1);
  let pt=lerp2(a,b,t),l=Math.hypot(x-pt[0],y-pt[1]);
  if(l<dist){dist=l;nearest={i,t,pt,dist}}
 }
 return nearest;
}
function fillGlue(x,y){
 let q=gluePoint(x,y);
 if(!q||q.dist>46||coverage()>=1)return;
 sound('cream');let a=state.glue[q.i],k=Math.min(cells-1,Math.floor(q.t*cells)),last=drag.last;
 let l=last&&last.i===q.i&&Math.abs(k-last.k)<46?last.k:k;
 for(let j=Math.max(0,Math.min(l,k)-2);j<=Math.min(cells-1,Math.max(l,k)+2);j++)a[j]=1;
 if(last&&last.i!==q.i){
  const first=state.glue[last.i];
  if(last.k>cells-10&&k<10){first.fill(1,last.k);a.fill(1,0,k+1)}
  if(last.k<10&&k>cells-10){first.fill(1,0,last.k+1);a.fill(1,k)}
 }
 for(const line of state.glue)if(line.filter(Boolean).length>=cells-8)line.fill(1);
 drag.last={i:q.i,k};guidePos=q.pt;drawGuide();syncGuide();
}
function assist(){
 if(autoRAF||!making()||coverage()>=1)return;
 let prev=snap(),t0=performance.now(),n=state.glue.length*cells;
 function run(t){
  if(!making())return;
  sound('cream');let end=Math.min(n,Math.ceil((t-t0)*.087));
  for(let k=0;k<end;k++)state.glue[Math.floor(k/cells)][k%cells]=1;
  let i=Math.min(state.glue.length-1,Math.floor(end/cells));
  if(guideLines[i])guidePos=lerp2(...guideLines[i],end===n?1:(end%cells)/cells);
  if(end<n)autoRAF=requestAnimationFrame(run);
  else{autoRAF=0;record(prev)}
  drawGuide();syncGuide();
 }
 autoRAF=requestAnimationFrame(run);
}
function placePiece(){
 if(!making()||coverage()<1||staging||!placement)return;
 const prev=snap(),origin=placement.position.clone(),t0=performance.now(),step=state.cfg.step;
 staging=true;el('place').disabled=true;
 function tick(now){
  if(!placement||!making()||step!==state.cfg.step){staging=false;return}
  let u=Math.min(1,(now-t0)/300);
  placement.position.copy(origin).multiplyScalar((1-u)**2);render();
  if(u<1){requestAnimationFrame(tick);return}
  sound('wood');staging=false;clearGuide();state.cfg.step++;state.glue=[];
  if(state.cfg.step===buildPlan(studio.ds).length){
   state.cfg.step=-1;state.decorStep=0;mode='deco';defaultCandy();
   sound('done');notice('Das Haus steht!',1300);
  }
  rebuild();home();ui();record(prev);
 }
 requestAnimationFrame(tick);
}
function choosePlaced(i){
 selected=i;let p=part();if(!p)return;
 tool='select';
 if(p.pts){mode='ice';brush=p.type;frost=p.color;radius=Math.round(p.size*100)}
 else{mode='deco';kind=p.type;tone=p.color;amount=Math.round(p.size/items[kind][1]*100);angle=p.rot;page=pages.findIndex(v=>v.includes(kind))}
 ui();
}
function rotate(){
 if(mode!=='deco')return;
 angle=(angle+90)%360;
 if(part()){
  let prev=snap();part().rot=angle;studio.update(part(),selected);record(prev);render();
 }else notice('Drehung '+angle+'°',900);
}
function remove(i){
 if(i<0){notice('Feste Bauteile kannst du unter „Bauen“ ausblenden.');return}
 let prev=snap();state.parts.splice(i,1);studio.populate(state.parts);selected=-1;ui();record(prev);render();
}
function checkLimit(){if(state.parts.length>=360){notice('Auf deinem Haus ist Platz für 360 Verzierungen.');return false}return true}
function duplicate(){
 if(!part()||!checkLimit())return;
 let prev=snap(),p={...part()};delete p.doorFit;if(studio.ds.faces[p.s]?.ridge)p.y=clamp(p.y+(p.y>.5?-.14:.14),0,1);else p.x+=p.x>0?-.19:.19;
 playDecoration(p);state.parts.push(p);studio.update(p,state.parts.length-1);choosePlaced(state.parts.length-1);record(prev);render()
}
function supports(a,type){
 if(!a)return false;
 if(type!=='chimney')return true;
 const roof=/^f[0-9]+$/.test(a.s)&&state.cfg.blocks?.find(b=>b.id===Number(a.s.slice(1)))?.t==='roof';
 return (roof||a.s==='roofR'||a.s==='roofL')&&studio.ds.faces[a.s].z.y>.24;
}
function placeable(a){return {...a,type:kind,color:tone,rot:angle,size:num(items[kind][1]*amount/100)}}
function playDecoration(p){
 const x=placeAnchor(studio.ds,p.s,p.x,p.y).project(studio.camera).x;
 sound(p.type,x);
}
function stamp(a){
 if(!supports(a,kind)){if(kind==='chimney')notice('Wähle die Oberseite eines Dachs.');return}
 if(!checkLimit())return;
 let prev=snap(),p=placeable(a);playDecoration(p);state.parts.push(p);selected=-1;
 if(kind==='lentil'&&rainbow){
  rainbowIndex=(rainbowTones.indexOf(tone)+1)%rainbowTones.length;
  tone=rainbowTones[rainbowIndex];
 }
 studio.clearPreview();studio.update(p,state.parts.length-1);record(prev);selectionUI();render();
 coach(builder,mode,state.parts);
 let pt=placeAnchor(studio.ds,p.s,p.x,p.y).project(studio.camera);
 sparkle((pt.x+1)*stage.clientWidth*.5,(1-pt.y)*stage.clientHeight*.5);
}
function sparkle(x,y){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<6;i++){
  let node=document.createElement('span');node.className='starburst';
  node.style.left=x+'px';node.style.top=y+'px';stage.appendChild(node);
  let u=i*pi/3+.26;
  node.animate([{transform:'scale(0)',opacity:0},{opacity:1,offset:.24},{transform:'translate('+Math.sin(u)*48+'px,'+Math.cos(u)*48+'px) rotate(110deg) scale(1.3)',opacity:0}],{duration:480,easing:'ease-out'}).onfinish=()=>node.remove()
 }
}
function coords(e){let r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function pick(x,y,parts=true){
 const placing=mode==='deco'&&tool==='select';
 const type=drag?.type==='piece'?state.parts[drag.id]?.type:kind;
 return studio.pick(x/stage.clientWidth,y/stage.clientHeight,parts,mode==='deco'||mode==='ice',placing,placing&&(type==='door'||type==='zw12'));
}
function gridStart(b,e){
 if(e.button||e.pointerType==='touch')return;
 let ox=e.clientX,oy=e.clientY;
 function move(v){
  if(!stamping&&Math.hypot(v.clientX-ox,v.clientY-oy)<7)return;
  if(!stamping){stamping=true;choose(b.dataset.kind)}
  let [x,y]=coords(v),a=pick(x,y,false).hit;
  if(supports(a,kind))studio.preview(placeable(a));else studio.clearPreview();render();
 }
 function up(v){
  window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
  if(stamping){
   const [x,y]=coords(v);
   if(v.type==='pointerup'&&x>=0&&x<stage.clientWidth&&y>=0&&y<stage.clientHeight)stamp(pick(x,y,false).hit);
   studio.clearPreview();render();setTimeout(()=>stamping=false,5);
  }
 }
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
}
const pointers=new Map();
const separation=()=>{let [a,b]=Array.from(pointers.values());return Math.hypot(a[0]-b[0],a[1]-b[1])};
function begin(e){
 if(!started||staging||stamping||builder.bench.active)return;
 canvas.setPointerCapture(e.pointerId);let [x,y]=coords(e);pointers.set(e.pointerId,[x,y]);
 if(pointers.size>1){
  if(builder.drag)builder.end(x,y,true);
  if(drag?.type==='pipe'||drag?.type==='border'){clearTimeout(drag.hold);drag.practice?.end(false);state=JSON.parse(drag.before);studio.populate(state.parts);render()}
  if(drag?.type==='glue'||drag?.type==='piece')record(drag.before);
  drag=null;touch={span:separation(),zoom:studio.zoom};return;
 }
 if(document.body.classList.contains('focus'))tool='select';
 studio.clearPreview();
 let {hit,id}=making()||decorating()||mode==='intro'?{hit:null,id:-1}:pick(x,y);
 drag={x,y,px:x,py:y,id,hit,type:'orbit',moved:false,button:e.button};
 if(e.button===2||tool==='pan'||e.shiftKey)drag.type='pan';
 else if(making()){
  if(coverage()<1&&!autoRAF&&gluePoint(x,y)?.dist<41){drag.type='glue';drag.before=snap();fillGlue(x,y)}
 }else if(!decorating()&&mode!=='intro'&&!document.body.classList.contains('focus')){
  if(builder.editing&&!e.altKey){
   if(builder.begin(x,y,hit,tool==='erase')){drag=null;return}
  }
  else if(tool==='erase')drag.type='erase';
  else if(mode==='ice'&&hit&&!e.altKey&&!(id>=0&&state.parts[id].pts)){
   if(!checkLimit())return;
   selected=-1;selectionUI();
   drag.type='pipe';drag.before=snap();
   const p={s:hit.s,color:frost,size:radius/100,type:brush,pts:[[hit.x,hit.y]]};
   if(brush==='pipe'&&edgeStyle!=='free'){
    if(hit.s==='ground'){drag.type='orbit';notice('Wähle eine Lebkuchenplatte.');return}
    if(edgeStyle==='auto'){p.pts=perimeter(studio.ds,p.s);drag.type='border'}
    else{drag.trace=true;p.pts=[nearestBorder(studio.ds,hit)]}
   }
   if(drag.type==='pipe')drag.practice=icingStroke(x,y);
   sound(brush==='sprinkles'?'sprinkles':'cream',2*x/stage.clientWidth-1);state.parts.push(p);drag.i=state.parts.length-1;studio.update(p,drag.i);
  }else if(id>=0&&!state.parts[id].pts&&!e.altKey&&mode!=='build'){
   drag.type='piece';drag.before=snap();
  }
 }
 render();
}
function move(e){
 if(!started||staging||stamping||builder.bench.active)return;
 let [x,y]=coords(e);
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,[x,y]);
 if(touch&&pointers.size>=2){zoom(touch.zoom*separation()/Math.max(1,touch.span));return}
 if(builder.drag){builder.move(x,y);return}
 if(!drag){
  if(e.pointerType==='touch')return;
  if(making()){canvas.style.cursor=coverage()>=1?'pointer':gluePoint(x,y)?.dist<41?'crosshair':'grab';return}
  if(mode==='intro'||decorating()||tool==='pan'||document.body.classList.contains('focus')){canvas.style.cursor='grab';return}
  let {hit,id}=pick(x,y);
  if(builder.editing){canvas.style.cursor=builder.cursor(x,y,hit);return}
  if(tool==='select'&&mode==='deco'&&supports(hit,kind)&&id===-1&&selected===-1){studio.preview(placeable(hit));moving()}
  else if(studio.clearPreview())render();
  canvas.style.cursor=tool==='erase'?'crosshair':id>=0?'pointer':hit&&mode!=='build'?'crosshair':'grab';return;
 }
 const g=drag,dx=x-g.px,dy=y-g.py;
 if(Math.hypot(x-g.x,y-g.y)>4)g.moved=true;
 if(g.type==='glue'){fillGlue(x,y);return}
 if(!g.moved)return;
 if(g.type==='orbit'){
  studio.yaw-=dx*.009;studio.elev=clamp(studio.elev+dy*.006,.07,1.49);
 }else if(g.type==='pan'){
  let k=studio.span/stage.clientHeight;
  studio.pan.addScaledVector(V(1,0,0).applyQuaternion(studio.camera.quaternion),-dx*k).addScaledVector(V(0,1,0).applyQuaternion(studio.camera.quaternion),dy*k).clampLength(0,2.95);
 }else if(g.type==='piece'){
  let a=pick(x,y,false).hit;
  if(supports(a,state.parts[g.id].type)){let p=state.parts[g.id];delete p.doorFit;Object.assign(p,a);studio.update(p,g.id)}
 }else if(g.type==='pipe'){
  let a=pick(x,y,false).hit,p=state.parts[g.i];
  if(a&&p&&a.s!==p.s&&state.parts.length<360&&p.pts.length<420){
   const f=studio.ds.faces[p.s],next=studio.ds.faces[a.s],joint=crossing(f,next),last=p.pts.at(-1);
   if(joint&&Math.abs(last[1]-joint[0])*f.height<.42&&Math.abs(a.y-joint[1])*next.height<.42){
    clearTimeout(g.hold);g.snapped=null;
    p.pts.push([last[0],joint[0]]);studio.update(p,g.i);
    p={...p,s:a.s,pts:[[last[0],joint[1]]]};
    g.i=state.parts.push(p)-1;studio.update(p,g.i);
   }
  }
  if(a&&p&&a.s===p.s&&p.pts.length<420){
   if(g.trace)[a.x,a.y]=nearestBorder(studio.ds,a);
   let last=p.pts.at(-1),d=Math.hypot(last[0]-a.x,last[1]-a.y);
   if(g.snapped){
    if(Math.hypot(x-g.snapped.x,y-g.snapped.y)<14)return;
    p.pts=g.snapped.original;
    g.snapped=null;
   }
   if(d>.004&&(!g.sample||Math.hypot(x-g.sample.x,y-g.sample.y)>2.6)){
    g.sample={x,y};
    g.practice?.move(x,y);
    g.snapped=null;
    sound(p.type==='sprinkles'?'sprinkles':'cream',2*x/stage.clientWidth-1);p.pts.push([num(a.x),num(a.y)]);studio.update(p,g.i);
    if(p.type==='pipe'&&!g.trace){
     clearTimeout(g.hold);
     g.hold=setTimeout(()=>{
      if(drag!==g||state.parts[g.i]!==p)return;
      const face=studio.ds.faces[p.s];
      const clean=refine(p.pts,face)||screenShape(p);
      if(clean?.some(pt=>pt.some(v=>!Number.isFinite(v)||Math.abs(v)>6)))return;
      if(clean){g.snapped={x,y,original:p.pts};p.pts=clean;studio.update(p,g.i);render();notice(clean.length===81?'Kreis geglättet':clean.length===65?'Viereck geglättet':'Form geglättet',950)}
     },460);
    }
   }
  }
 }
 g.px=x;g.py=y;moving();
}
// A circle traced on the display can project to an ellipse on a sloped roof.
// Only accept the screen-space fit if it stays on the original biscuit.
function screenShape(p){
 const w=stage.clientWidth,h=stage.clientHeight;
 const path=p.pts.map(([x,y])=>{
  const q=placeAnchor(studio.ds,p.s,x,y).project(studio.camera);
  return [(1+q.x)*w/200,(1-q.y)*h/200];
 });
 const fit=refine(path,{width:1,height:1});
 if(!fit)return;
 const out=[];
 for(const [x,y] of fit){
  const a=pick(x*100,y*100,false).hit;
  if(a?.s!==p.s)return;
  out.push([num(a.x),num(a.y)]);
 }
 return out;
}
function fillGlueEnd(g,e){
 if(!making()||autoRAF||coverage()>=1)return;
 drag=g;fillGlue(...coords(e));drag=null;

}
function end(e){
 pointers.delete(e.pointerId);
 if(pointers.size<2)touch=null;
 if(builder.drag){builder.end(...coords(e),e.type==='pointercancel');return}
 const g=drag;drag=null;
 if(!g)return;
 if(e.type==='pointercancel'){
  clearTimeout(g.hold);g.practice?.end(false);
  if(g.before){state=JSON.parse(g.before);rebuild();ui()}
  return
 }
 const free=document.body.classList.contains('focus');
 if(g.type==='glue'){fillGlueEnd(g,e);guidePos=null;record(g.before);drawGuide()}
 else if(g.type==='pipe'||g.type==='border'){
  clearTimeout(g.hold);
  record(g.before);
  g.practice?.end(true);
 }
 else if(g.type==='piece'){if(g.moved)playDecoration(state.parts[g.id]);record(g.before);choosePlaced(g.id)}
 else if(!g.moved&&g.button===0&&!free){
  if(making()){
   if(coverage()>=1)placePiece();
   else if(!autoRAF)notice('Ziehe den Guss über die Linie.');
  }else if(!decorating()&&mode!=='intro'&&g.type!=='pan'){
   if(builder.roof.active)return;
   if(builder.editing){if(builder.current&&!builder.gluer.active)builder.select(null)}
   else if(g.type==='erase')remove(g.id);
   else if(g.id>=0)choosePlaced(g.id);
   else if(selected>=0)resetTool();
   else if(g.hit&&mode==='deco')stamp(g.hit);
  }
 }
 render();
}
function freeView(){
 let f=document.body.classList.toggle('focus');
 const button=el('expand');
 button.innerHTML=ic(f?'shrink':'eye');
 button.title=f?'Zurück zum Bearbeiten':'Freie Ansicht';
 button.setAttribute('aria-label',button.title);
 if(f){selected=-1;tool='select';studio.clearPreview()}
 ui();render();
}
// Fullscreen keeps the entire editor and dialogs in the browser's top layer.
const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
function syncFullscreen(){
 const button=el('fullscreen'),on=!!fullElement();
 button.innerHTML=ic(on?'shrink':'expand');
 button.setAttribute('aria-pressed',String(on));
 button.setAttribute('aria-label',on?'Vollbild verlassen':'Vollbild');
 button.title=button.getAttribute('aria-label')+' (F)';
 render();
}
async function toggleFullscreen(){
 const root=document.documentElement;
 try{
  if(fullElement()){
   const exit=document.exitFullscreen||document.webkitExitFullscreen;
   await exit.call(document);
  }else if(root.requestFullscreen){
   await root.requestFullscreen({navigationUI:'hide'});
  }else if(root.webkitRequestFullscreen){
   await root.webkitRequestFullscreen();
  }else{
   notice('Dieser Browser unterstützt kein Seitenvollbild.',3600);
  }
 }catch{
  notice('Vollbild ist hier gesperrt. Öffne das Spiel direkt im Browser.',4000);
 }
 syncFullscreen();
}
function installInputs(){
 setClick('fullscreen',toggleFullscreen);
 for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,syncFullscreen);

 canvas.onpointerdown=begin;canvas.onpointermove=move;canvas.onpointerup=canvas.onpointercancel=end;
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerleave=()=>{if(studio.clearPreview())render()};
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(builder.bench.active)return;zoom(studio.zoom*Math.exp(-clamp(e.deltaY,-150,150)*.00165))},{passive:false});
 for(let id of ['select','pan','erase'])setClick(id,()=>resetTool(id));
 for(let id of ['build','deco','ice'])setClick(id,()=>{mode=id;selected=-1;panel.scrollTop=0;builder.reset();resetTool();render()});
 setClick('undo',()=>travel(history,future));setClick('redo',()=>travel(future,history));
 setClick('templates',templates);setClick('startMenu',showStart);
 setClick('directFree',()=>startFree(false));

 setClick('fit',home);setClick('zoom',()=>zoom(1));
 setClick('smaller',()=>zoom(studio.zoom-.1));setClick('larger',()=>zoom(studio.zoom+.1));setClick('expand',freeView);
 setClick('weather',()=>{if(staging)return;let prev=snap();state.cfg.night=!state.cfg.night;rebuild();if(mode!=='intro')record(prev);if(making())ui()});
 setClick('close',()=>popup.close());
 popup.addEventListener('click',e=>{if(e.target===popup&&(e.clientX<popup.getBoundingClientRect().left||e.clientX>popup.getBoundingClientRect().right||e.clientY<popup.getBoundingClientRect().top||e.clientY>popup.getBoundingClientRect().bottom))popup.close()});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&fullElement())return;
  if(!popup.open&&started&&!drag&&!builder.drag&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='f'&&e.target.tagName!=='INPUT'){
   if(!e.repeat)toggleFullscreen();
   return;
  }
  if(builder.bench.active){if(e.key==="Escape")builder.bench.leave(false);return}
  if(popup.open||!started||drag||builder.drag||staging||(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow')))return;
  let k=e.key.toLowerCase(),mod=e.metaKey||e.ctrlKey;
  if(mod){
   if(mode==='intro')return;
   if(['z','y','s'].includes(k)){e.preventDefault();el(k==='s'?'save':k==='y'||e.shiftKey?'redo':'undo').click()}
   return
  }
  if(k==='escape'){
   if(document.body.classList.contains('focus'))freeView();else {builder.reset();resetTool()}
  }else if(k==='0')home();
  else if(k==='+'||k==='=')zoom(studio.zoom+.1);
  else if(k==='-')zoom(studio.zoom-.1);
  else if(k.startsWith('arrow')){
   e.preventDefault();studio.yaw+=k==='arrowright'?.14:k==='arrowleft'?-.14:0;studio.elev=clamp(studio.elev+(k==='arrowup'?.09:k==='arrowdown'?-.09:0),.07,1.49);moving()
  }else if(!making()&&!decorating()&&mode!=='intro'){
   if(k==='delete'||k==='backspace'){if(builder.editing)builder.remove(builder.current);else if(selected>=0)remove(selected)}
   else if(k==='r'){if(builder.editing)builder.rotate();else rotate()}
   else if(['v','h','e'].includes(k))resetTool({v:'select',h:'pan',e:'erase'}[k]);
  }
 });
}
function validate(value){
 const result=JSON.parse(value),bad=()=>{throw new Error('Datei passt nicht zu Zimtzauber.')};
 let c=result.cfg;
 if(!c||typeof result.name!=='string'||result.name.length>42||!Array.isArray(result.parts)||result.parts.length>360)bad();
 const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 for(let [k,d] of Object.entries(cfg0))if(typeof c[k]!==typeof d)bad();
 if(!number(c.w,2.58,3.98)||!number(c.d,2.3,3.64)||!number(c.h,.1,2.56)||!number(c.r,1.14,3.65)||![0,1,2].includes(c.flavor)||![0,1,2].includes(c.theme)||!Number.isInteger(c.step)||!number(c.step,-1,c.aframe?4:6))bad();
 if(c.step>=0){
  let glue=result.glue;if(!Array.isArray(glue)||glue.length!==buildPlan(dimensions(c))[c.step].lines.length||glue.some(row=>!Array.isArray(row)||row.length!==cells||row.some(v=>![1,0].includes(v))))bad();
 }
 if(c.blocks!==undefined&&(!validateBlocks(c.blocks)||c.step!==-1||c.base||c.walls||c.roof))bad();
 if(result.decorStep!=null){
  if(c.blocks||c.step!==-1||!Number.isInteger(result.decorStep)||result.decorStep<0||result.decorStep>=pattern(c).length||result.parts.length>260)bad();
 }
 const surfaces=Object.keys(dimensions(c).faces);
 let count=0;
 for(let p of result.parts){
  if(!surfaces.includes(p.s)||!Number.isInteger(p.color)||!number(p.color,0,6)||!number(p.size,.01,4))bad();
  if(p.pts){
   if(!Object.prototype.hasOwnProperty.call(labels,p.type)||!Array.isArray(p.pts)||!p.pts.length||p.pts.length>420||p.pts.some(a=>!Array.isArray(a)||a.length!==2||a.some(v=>!number(v,-6,6))))bad();
   count+=p.pts.length;
  }else if(!allKeys.includes(p.type)||!number(p.x,-6,6)||!number(p.y,-6,6)||!number(p.rot,-360,360))bad()
 }
 if(count>151200)bad();
 return result;
}
function download(data,ext){
 const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=(state.name.replace(/[^\w ÄäöÖüÜß-]/g,'').trim()||'Zimtzauber')+ext;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000);
}
function rename(saveAfter=false){
 modal('Haus umbenennen','<form id="rename"><input aria-label="Name" maxlength="42" required><button class="pill primary">Übernehmen</button></form>');
 let field=$('#rename input');field.value=state.name;field.select();
 el('rename').onsubmit=e=>{e.preventDefault();let prev=snap();state.name=field.value.trim()||'Mein Lebkuchenhaus';record(prev);popup.close();if(saveAfter)save()};
}
function save(){
 modal('Dein Haus sichern','<div class="row"><strong id="projectName"></strong><button title="Umbenennen" id="renameBtn">'+ic('edit',17)+'</button></div><p>'+(local?'Änderungen werden automatisch in diesem Browser gespeichert. ':'')+'Mit einer Projektdatei kannst du dein Haus auch auf einem anderen Gerät weiterbauen.</p><button id="backup" class="pill primary">'+ic('download')+'Projektdatei speichern</button><button id="load" class="pill">'+ic('upload')+'Projektdatei öffnen</button>');
 el('projectName').textContent=state.name;
 setClick('renameBtn',()=>rename(true));setClick('backup',()=>{download(new Blob([snap()],{type:'application/json'}),'.zimt.json');popup.close();notice('Projektdatei erstellt.')});
 setClick('load',()=>el('file').click());
}
function photo(){
 if(builder.drag||staging||stamping)return;
 builder.gluer.stopAnimation();
 openPhoto(studio,state.cfg.night,modal,paint,download,notice,state,linkModel);
}
function setupFiles(){
 setClick('title',()=>rename());setClick('save',save);setClick('photo',photo);
 el('file').onchange=async e=>{
  let f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   if(f.size>5500000)throw Error();
   let data=validate(await f.text()),prev=snap();
   tutorial(false);popup.close();builder.reset();defaultCandy();resume=null;state=data;mode=making()?'guide':state.cfg.blocks?'build':'deco';selected=-1;tool='select';rebuild();home();ui();record(prev);persist();notice('Haus geöffnet.');
  }catch{modal('Datei nicht erkannt','<p>Wähle die von Zimtzauber gespeicherte Projektdatei mit der Endung .zimt.json aus.</p>')}
 };
 setClick('help',()=>{
  let details=[['house','Frei bauen','Ziehe mit einem gewählten Bauteil über das Brett oder tippe, um es zu setzen. Eine Platte kannst du verschieben und an den roten Griffen verlängern. Bei einem Giebel kannst du zwei Dachplatten oder die fehlenden Wände samt Dach hinzufügen.'],['roof','Dach und Bauteile','Schließe einen Umriss aus gleich hohen Wänden und wähle „Dach anpassen“. Erst „Dach aufsetzen“ übernimmt die Vorschau. Bei zwei passenden Giebeln kannst du eine lose Dachplatte mit „An Giebel anpassen“ ausrichten.'],['knife','Zuschneiden','Ziehe die grünen Griffe auf dem Keks. Die schraffierten Stücke fallen weg. Ziehe das Messer über die Linien oder wähle „Schneiden lassen“.'],['icing','Selbst kleben','Tippe unter „Bauen“ auf den Spritzbeutel und fahre die grüne Linie nach. Du kannst absetzen und weiterziehen. „Ab jetzt Auto“ klebt diese und weitere Platten. Mit „Lösen“ kannst du die Platte wieder bewegen. „Zierguss“ ist zum Verzieren.'],['icing','Mit Anleitung','Wähle einen Bausatz und „Selber bauen“. Ziehe weißen Zuckerguss über jede markierte Kante. Sobald alle Linien bedeckt sind, setzt du das Bauteil ein. Danach kannst du auch die Dekoration der Vorlage nachbauen.'],['spin','Ansicht','Ziehe zum Drehen. Zoome mit zwei Fingern oder dem Mausrad. Die Hand verschiebt den Ausschnitt. Die Würfeltaste stellt die Ansicht zurück.'],['candy','Dekorieren','Wähle ein Motiv und tippe auf eine Fläche. Ziehe Süßigkeiten zum Verschieben. Türen rasten in Türbögen ein. Setze einen Kamin auf die Dachfläche oder Schokolinsen auf Zierguss.'],['erase','Entfernen','Klicke mit dem Radierer auf Süßigkeiten oder Glasurlinien. Unter „Bauen“ entfernst du ganze Platten.'],['camera','Behalten','Drehe und zoome direkt im Foto. Mit der Hand verschiebst du den Ausschnitt. Unter „Teilen“ kannst du den 3D-Hauslink mit einem Gruß oder das Foto mit dem Hauslogo weitergeben. Unter „Speichern“ kannst du eine Projektdatei für später herunterladen und wieder öffnen.']];
  const tour=builder.bs?'<button id="tourAgain" class="pill primary">Mitmach-Tutorial starten</button>':'';
  modal('So geht’s',tour+details.map(([i,t,l])=>'<div class="helpRow">'+ic(i,22)+'<div><strong>'+t+'</strong><br>'+l+'</div></div>').join('')+'<button id="ok" class="pill primary">Verstanden</button>');
  if(tour)setClick('tourAgain',()=>{popup.close();welcome(true)});
  setClick('ok',()=>popup.close());
 });
}
async function boot(){
 document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=ic(n.dataset.icon));
 setupSound(modal,range,setRange,ic);
 await initMaterials();studio=new Studio(canvas);studio.scene.add(wet);
 builder=new Builder(studio,{door:b=>{
  const front=studio.ds.faces['f'+b.id];
  const s=(studio.camera.position.clone().sub(front.origin).dot(front.z)>0?'f':'b')+b.id;
  const {d,v}=studio.ds.faces['i'+b.id].door;
  builder.reset();mode='deco';choose('door');panel.scrollTop=0;
  const seat={s,x:0,y:(d+v)/2/front.height,doorFit:true};
  const existing=state.parts.findIndex(p=>(p.type==='door'||p.type==='zw12')&&p.s===s&&
   (p.doorFit||(Math.abs(p.x*front.width)<d+.28&&Math.abs((p.y-seat.y)*front.height)<.5)));
  if(existing<0){stamp(seat);return}
  const before=snap(),p=state.parts[existing];
  Object.assign(p,seat,{rot:0,size:items[p.type][1]});
  studio.update(p,existing);record(before);choosePlaced(existing);render();
 },chimney:()=>{
  builder.reset();mode='deco';choose('chimney');panel.scrollTop=0;
  panel.querySelector('[data-kind=chimney]')?.scrollIntoView({block:'nearest',inline:'center'});
  notice('Tippe auf die Dachfläche.');
 },state:()=>state,mode:()=>mode,tool:()=>tool,select:()=>{tool='select';selected=-1},blank:startFree,modal,notice,record,rebuild,render,moving,range,setRange,ui,snap,restore:before=>{state=JSON.parse(before);rebuild();ui()}});

 try{let stored=localStorage.getItem(key);if(stored)resume=validate(stored);}catch{}
 candlelight();setupShelf();installInputs();setupFiles();
 setupReset(el('startMenu'),modal,notice,key,introKey,()=>!drag&&!builder.drag&&!builder.bench.finger&&!builder.bench.busy&&!staging&&!stamping&&!popup.open);
 if(location.hash.startsWith('#haus=')){
  try{
   const guest=await readLink(location.hash,linkModel,validate);
   state=guest.state;sharedView=guest.view;
   document.body.classList.add('visiting');
  }catch{
   notice('Dieser Hauslink ist unvollständig. Lass dir den Link noch einmal schicken.',6500);
  }
 }
 rebuild();home();
 if(sharedView)[studio.yaw,studio.elev]=sharedView;
 ui();paint();
 new ResizeObserver(()=>render()).observe(stage);
 matchMedia('(max-width:760px)').addEventListener('change',ui);
 window.addEventListener('hashchange',()=>{
  if(location.hash.startsWith('#haus=')||sharedView)location.reload();
 });
 el('loader').hidden=true;started=true;window.ready=true;
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
}
boot().catch(err=>{
 console.error(err);
 el('loader').innerHTML='<b>Die 3D-Backstube konnte nicht starten.</b><p>Bitte öffne sie in einem aktuellen Browser mit aktiviertem WebGL 2.</p><button class="pill primary">Neu laden</button>';
 $('#loader button').onclick=()=>location.reload();
});
