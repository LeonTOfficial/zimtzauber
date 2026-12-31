import {sound} from './sound.js';
import {glueNew} from './contacts.js';
import {footprints,designRoof,roofDefaults,roofRange} from './roofs.js';
import {ic} from './icons.js';
import {top} from './freestyle.js';

const get=id=>document.getElementById(id);
export class RoofTool {
 constructor(builder){
  this.host=builder;
  this.index=0;
 }
 offer(){
  const {bs,active,panel}=this.host;
  if(bs.length<3)return;
  const plans=footprints(bs);
  if(!plans.length)return;
  const button=document.createElement('button');
  button.id='adaptRoof';button.className='pill addMore';
  button.innerHTML=ic('roof',19)+'Dach anpassen';
  const add=get('addMore');
  if(add){
   const actions=document.createElement('div');actions.className='roofActions';
   add.replaceWith(actions);actions.append(add,button);
  }else panel.querySelector('.headrow').after(button);
  button.onclick=()=>{
   get('toast').hidden=true;
   this.host.api.select();
   this.plans=plans;
   this.index=Math.max(0,plans.findIndex(p=>p.ids.includes(active)));
   if(this.host.studio.elev>1.3){
    this.previousView={elev:this.host.studio.elev,yaw:this.host.studio.yaw};
    Object.assign(this.host.studio,{elev:.55,yaw:.47});
   }
   this.choose(this.index);
  };
 }
 choose(index){
  this.index=(index+this.plans.length)%this.plans.length;
  this.plan=this.plans[this.index];
  this.settings=roofDefaults(this.plan);
  const variants=this.plan.rectangle?[
   {kind:'gable',rotate:this.settings.rotate},
   {kind:'gable',rotate:!this.settings.rotate},
   {kind:'tent',rotate:false}
  ]:[{kind:'tent',rotate:false}];
  this.options=variants.map(v=>({...v,range:roofRange(this.plan,v,this.host.bs)})).filter(v=>v.range);
  // Very narrow walls may not fit two gables. Use a tent in that case.
  const best=this.options.find(v=>v.range.min<=this.settings.rise*100+16)||this.options[0];
  if(best)Object.assign(this.settings,best);
  this.show();
  this.host.panel.scrollTop=0;
 }
 get active(){return !!this.plan}
 clear(accepted=false){
  if(!this.active)return;
  const {studio,api}=this.host;
  cancelAnimationFrame(this.pending);
  if(!accepted&&this.previousView)Object.assign(studio,this.previousView);
  this.previousView=null;
  this.plan=null;this.plans=null;this.pieces=null;studio.roofHeight=0;
  // Drop only the temporary meshes. Committed ones stay in the normal tile cache.
  studio.syncTiles(api.state());
  api.render();
 }
 renderPreview(){
  const {studio,bs,pipe}=this.host;
  this.pieces=designRoof(this.plan,this.settings,bs,pipe);
  glueNew(this.pieces,[...bs,...this.pieces],pipe,this.host.glueWidth);
  const count=this.pieces.length;
  const problem=!count?'Für diesen Grundriss sind einzelne Dachplatten besser geeignet.':
    bs.length+count>72?'Zu wenig Platz für '+count+' weitere Teile. Maximal 72 Platten.':'';
  get('roofApply').disabled=!!problem;
  get('roofInfo').textContent=problem||count+' Teile · '+(pipe?'automatisch geklebt':'lose aufgestellt');
  studio.roofHeight=Math.max(0,...this.pieces.map(top));
  studio.syncTiles({cfg:{blocks:[...bs,...this.pieces]}});
  this.host.api.render();
 }
 show(){
  const {panel,api}=this.host,{plan,settings:s}=this;
  const multiple=this.plans.length>1;
  const compact=matchMedia('(max-width:760px)').matches;
  const hasBoth=new Set(this.options.map(v=>v.kind)).size===2;
  const turn=this.options.find(v=>v.kind==='gable'&&v.rotate!==s.rotate);
  const {min,max}=s.range||{min:60,max:300};
  s.rise=Math.min(max,Math.max(min,Math.round(s.rise*100)))/100;
  const switcher=multiple?'<div class="planSwitch" aria-label="Grundriss"><button id="prevPlan" aria-label="Vorheriger Grundriss">'+ic('previous',17)+'</button><b>'+(compact?'':'Grundriss ')+(this.index+1)+(compact?' / ':' von ')+this.plans.length+'</b><button id="nextPlan" aria-label="Nächster Grundriss">'+ic('next',17)+'</button></div>':'';
  const options=hasBoth?'<div class="segments" role="group" aria-label="Dachform">'+
   ['gable','tent'].map((k,i)=>'<button data-roof="'+k+'" aria-pressed="'+(s.kind===k)+'">'+ic(k,20)+(i?'Zeltdach':'Satteldach')+'</button>').join('')+'</div>':
   '<div class="tentName">'+ic(s.kind,22)+(s.kind==='tent'?'Zeltdach · '+plan.sides.length+' Ecken':'Satteldach')+'</div>';
  panel.innerHTML='<div class="headrow"><h2>Dachvorschau</h2>'+(compact?switcher:'')+'<button class="blockClose" id="cancelRoof" aria-label="Dachvorschau schließen">'+ic('x',19)+'</button></div>'+
   '<div class="roofForm">'+(compact?'':switcher)+options+
   (min===max||!s.range?'':api.range('roofRise','Dachhöhe',Math.round(s.rise*100),min,max,1,' mm'))+
   (s.kind==='gable'&&turn?'<button class="mini" id="rotateRoof">'+ic('rotate',16)+'First um 90° drehen</button>':'')+
   '<div id="roofInfo" role="status"></div><button id="roofApply" class="pill primary">'+ic('check',19)+'Dach aufsetzen</button></div>';
  if(multiple){
   get('prevPlan').onclick=()=>this.choose(this.index-1);
   get('nextPlan').onclick=()=>this.choose(this.index+1);
  }
  for(const btn of panel.querySelectorAll('[data-roof]'))btn.onclick=()=>{
   const choices=this.options.filter(v=>v.kind===btn.dataset.roof);
   Object.assign(s,choices.find(v=>v.rotate===s.rotate)||choices[0]);this.show();
  };
  if(get('rotateRoof'))get('rotateRoof').onclick=()=>{Object.assign(s,turn);this.show()};
  if(get('roofRise'))get('roofRise').oninput=e=>{
   s.rise=api.setRange(e)/100;
   cancelAnimationFrame(this.pending);
   get('roofApply').disabled=true;
   this.pending=requestAnimationFrame(()=>this.renderPreview());
  };
  get('cancelRoof').onclick=()=>{this.clear();api.ui();panel.scrollTop=0};
  get('roofApply').onclick=()=>{
   if(!this.pieces?.length||this.host.limit(this.pieces.length))return;
   const before=api.snap();
   this.host.bs.push(...this.pieces);this.clear(true);
   this.host.commit(before,null);sound('done');
   api.notice('Dach aufgesetzt · Jedes Teil bleibt einzeln wählbar.');
  };
  cancelAnimationFrame(this.pending);
  this.renderPreview();
 }
}
