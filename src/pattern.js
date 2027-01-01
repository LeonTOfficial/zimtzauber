import {recipe,placeAnchor} from './bakery.js';
import {sound} from './sound.js';
import {ic} from './icons.js';

// Reuse the recipe's exact colours, poses and sizes on all four kits.
export function pattern(cfg){
 const model=recipe(cfg.aframe?3:cfg.theme);
 const steps=[];
 const add=(name,yaw,items,settings={},elev=.35)=>steps.push({name,yaw,elev,items,settings});
 const on=s=>model.parts.filter(p=>p.s===s);
 add('Fenster & Glasur',.44,[],{door:true,windows:true,trim:true,icing:true,chimney:model.cfg.chimney});
 for(const [s,name,yaw] of [['front','Vorderseite',0],['right','Rechte Wand',1.57],['back','Rückseite',Math.PI],['left','Linke Wand',-1.57]]){
  if(on(s).length)add(name,yaw,on(s));
 }
 for(const [s,yaw] of [['roofR',1.57],['roofL',-1.57]]){
  const pieces=on(s),side=s==='roofR'?'rechts':'links';
  add('Dach '+side,yaw,pieces.filter(p=>!p.pts),{},.72);
  add('Streusel '+side,yaw,pieces.filter(p=>p.pts),{},.72);
 }
 add('Garten',.27,on('ground'),{garden:true},.48);
 return steps;
}

export function patternGuide({panel,stage,studio,state,advance,exit}){
 const step=state.decorStep,steps=pattern(state.cfg),part=steps[step];
 const dots=part.items[0]?.pts,seen=new Set();
 const marker=document.createElement('div');
 marker.className='patternTargets';
 stage.append(marker);
 let targets=[],finger;
 const next=()=>{
  if(!marker.isConnected)return;
  if(!seen.size)sound(dots?'sprinkles':part.items[0]?.type||'cream');
  advance(part,step+1===steps.length);
 };
 const info=step===0?'Möchtest du die Vorlage nachbauen?':dots?'Zieh die Streusel über die markierte Linie.':'Tippe auf die Markierungen oder setze die ganze Gruppe.';
 panel.innerHTML='<div class="guideHead"><div class="eyebrow">Verzieren · '+(step+1)+' / '+steps.length+'</div><h2>'+part.name+'</h2><p>'+info+'</p></div>'+
 '<div class="meter"><div style="width:'+step/steps.length*100+'%"></div></div>'+
 '<button id="patternNext" class="pill primary">'+ic('sparkle',19)+(step===0?'Vorlage nachbauen':dots?'Streusel auftragen':'Gruppe setzen')+'</button>'+
 '<button id="patternExit" class="pill">Frei verzieren</button>'+
 '<div class="extra kitList">'+steps.map((s,i)=>'<div class="pieceRow '+(i<step?'complete':i===step?'current':'')+'"><span>'+(i<step?ic('check',15):i+1)+'</span>'+s.name+'</div>').join('')+'</div>';
 panel.querySelector('#patternNext').onclick=next;
 panel.querySelector('#patternExit').onclick=exit;
 const meter=panel.querySelector('.meter div');
 function touch(i){
  if(seen.has(i)||!marker.isConnected)return;
  seen.add(i);
  const el=marker.children[i];el.classList.add('filled');
  if(!dots){el.disabled=true;el.innerHTML='<img alt="" src="thumbs/'+part.items[i].type+'.png">'}
  sound(dots?'sprinkles':part.items[i].type);
  meter.style.width=(step+seen.size/targets.length)/steps.length*100+'%';
  if(seen.size===targets.length)setTimeout(next,180);
 }
 const items=dots?dots.map(([x,y])=>({x,y,s:part.items[0].s})):part.items;
 items.forEach((p,i)=>{
  const el=document.createElement(dots?'i':'button');
  if(!dots){
   el.setAttribute('aria-label','Verzierung '+(i+1)+' setzen');
   el.style.setProperty('--swatch',['#da3028','#fff7ef','#ec91b0','#faae24','#24ab78','#5ba8e7','#784431'][p.color]);
   el.onclick=()=>touch(i);
  }
  marker.append(el);
 });
 if(dots){
  const trace=e=>{
   const rect=marker.getBoundingClientRect();
   const x=e.clientX-rect.left,y=e.clientY-rect.top;
   targets.forEach(([a,b],i)=>{if(Math.hypot(x-a,y-b)<22)touch(i)});
  };
  marker.onpointerdown=e=>{
   if(finger!=null)return;
   marker.setPointerCapture(e.pointerId);finger=e.pointerId;trace(e);
  };
  marker.onpointermove=e=>{if(finger===e.pointerId)trace(e)};
  marker.onpointerup=marker.onpointercancel=marker.onlostpointercapture=()=>{finger=null};
 }
 return ()=>{
  const w=stage.clientWidth,h=stage.clientHeight;
  targets=items.map(({s,x,y},i)=>{
   const p=placeAnchor(studio.ds,s,x,y).project(studio.camera);
   const a=(1+p.x)*w/2,b=(1-p.y)*h/2;
   const el=marker.children[i];el.style.left=a+'px';el.style.top=b+'px';
   return [a,b];
  });
 };
}
