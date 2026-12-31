import {locked} from './contacts.js';
import {frame,blockLabel,tent} from './freestyle.js';
import {ic} from './icons.js';

// A tiny plan distinguishes same-size pieces even if one is hidden by the roof.
function outline(b){
 const {origin,x,y}=frame(b);
 const points=[[-b.w/2,0],[b.w/2,0]];
 if(tent(b))points.push([b.w*b.tip,b.h]);
 else {
  points.push([b.w/2,b.h]);
  if(b.r)points.push([0,b.h+b.r]);
  points.push([-b.w/2,b.h]);
 }
 return points.map(([u,v])=>{
  const p=origin.clone().addScaledVector(x,u).addScaledVector(y,v);
  return p.x.toFixed(2)+','+p.z.toFixed(2);
 }).join(' ');
}
export function showParts(builder){
 const blocks=builder.bs;
 if(!blocks?.length||builder.drag||builder.roof.active)return;
 const outlines=blocks.map(outline);
 const plan=outlines.map(p=>'<polygon points="'+p+'"/>').join('');
 const rows=blocks.map((b,i)=>{
  const selected=b.id===builder.active;
  const status=locked(b,blocks)?'Festgeklebt':b.partial?'In Arbeit':'Lose';
  return '<button class="partRow" data-part="'+b.id+'" aria-current="'+selected+'">'+
   '<svg viewBox="-4 -4 8 8" width="48" height="48" aria-hidden="true"><circle r="3.89" fill="#f3e5d1"/><g stroke-linejoin="round"><g fill="none" stroke="#b8997d" stroke-width=".13">'+plan+'</g><polygon points="'+outlines[i]+'" fill="#30806366" stroke="#125842" stroke-width=".38"/></g></svg>'+
   '<span><strong>'+blockLabel(b)+' '+(i+1)+'</strong><small>'+Math.round(b.w*100)+' × '+Math.round((b.h+b.r)*100)+' mm · '+status+'</small></span>'+ic(selected?'check':'next',17)+'</button>';
 }).join('');
 builder.api.modal('Bauteilliste','<div class="partRows">'+rows+'</div>');
 const list=document.querySelector('.partRows');
 const current=list.querySelector('[aria-current=true]');
 if(current)current.scrollIntoView({block:'nearest'});
 list.onclick=e=>{
  const btn=e.target.closest('button');
  const b=blocks.find(b=>b.id===Number(btn?.dataset.part));
  if(!b)return;
  document.getElementById('dialog').close();
  builder.api.select();builder.select(b);
 };
}
