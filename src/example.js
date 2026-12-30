import {createBlock,completeGable,normalize,rd} from './freestyle.js';
import {recipe,defaultColors,randomSeed} from './bakery.js';
export function blank(){
 const state=recipe(4);state.name='Mein Entwurf';state.cfg.blocks=[];return state;
}
// This is a regular save, so even the sample's individual walls and pipes are editable.
export function example(){
 const s=blank(),b=s.cfg.blocks,parts=s.parts;
 s.name='Honighäuschen';
 const rand=randomSeed(516);
 const front={...createBlock('gable',1),x:0,z:1.26,h:1.92,r:1.53,w:3.26};
 b.push(front,...completeGable(front,[front],true,2.7));
 const add=(id,type,x,y,size,rot=0,color=defaultColors[type])=>parts.push({s:id?'f'+id:'ground',type,x:rd(x),y:rd(y),size,rot,color});
 const line=(id,pts,size=.054,type='pipe',color=1)=>parts.push({s:id?'f'+id:'ground',type,size,color,pts:pts.map(([x,y])=>[rd(x),rd(y)])});
 const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
 const wiggle=k=>(rand()-.5)*k;
 for(let id of [1,2]){
  if(id===1)add(id,'door',.006,.178,1.31,-.5);
  else add(id,'window',0,.273,.74);
  for(let j of [-1,1]){
   const x=j*.646;
   add(id,'window',x,.255,.81,j*1.35);
   add(id,'berry',x,.443,.262,3);
   line(id,path(20,t=>[j*(.96+wiggle(.015)),.005+t*.535]),.1);
   line(id,path(40,t=>[j*(.90*t+.005),.92-.398*t-.026*Math.sin(5*Math.PI*t)**2+wiggle(.006)]),.051);
   line(id,[[.064*j,.461],[.213*j,.474],[.313*j,.512],[.409*j,.544],[.465*j,.521],[.39*j,.491],[.362*j,.514]],.043);
   line(id,path(5,t=>[j*(.916*t),.867-.388*t]),.054,'dots');
   line(id,path(30,t=>[j*(.331+t*.621),.075+.018*Math.cos(8*Math.PI*t)]),.041);
   for(let i=0;i<6;i++)add(id,i%2?'lentil':'pearl',j*.947,.07+i*.077,i%2?.157:.104,0,i%3===0?0:i%3===1?4:3);
  }
  add(id,'heart',.028,.718,.534,-3,0);
  line(id,path(54,t=>{let u=2*Math.PI*t;return [.227*Math.sin(u)**3,.716+.0068*(13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u))]}),.045);
  line(id,[[-.32,.592],[-.16,.554],[0,.538],[.16,.554],[.32,.592]],.066,'dots');
 }
 for(let id of [3,4]){
  for(let j of [-1,1]){
   add(id,'window',j*.487,.491,.783,j*1.2);
   line(id,[[j*.975,0],[j*.978,1]],.096);
  }
  add(id,'ivory',0,.48,.394,4);
  line(id,path(60,t=>[2*t-1,.148+.034*Math.cos(14*Math.PI*t)+wiggle(.008)]),.051);
  line(id,path(60,t=>[2*t-1,.814+.050*Math.cos(12*Math.PI*t)+wiggle(.005)]),.062);
 }
 for(let id of [5,6]){
  const base=[0,4,0,3,4,0,2,4,3];
  for(let j of [-1,1]){
   line(id,path(32,t=>[j*(.981+wiggle(.023)),t]),.137);
   line(id,path(18,t=>[j*(.974+wiggle(.02)),.02+.97*t]),.157,'dots');
  }
  for(let k=0;k<4;k++){
   let row=.067+k*.236;
   line(id,path(75,t=>[t*1.952-.976,row+.082*(1-Math.pow(Math.abs(Math.sin(t*5*Math.PI)),.58))+wiggle(.008)]),.075);
   for(let i=0;i<5;i++){
    let x=(i-2)*.389+wiggle(.017);
    let kind=k===3?'lentil':(i+2*k)%5===0?'nonpareil':(i+2*k)%5===3?'berry':'lentil';
    add(id,kind,x,row+.098+wiggle(.022),kind==='lentil'?.233:.28,Math.round(rand()*15),kind==='lentil'?base[i+k]:defaultColors[kind]);
   }
  }
  line(id,path(51,t=>[2*t-1,.012+wiggle(.022)]),.142);
  line(id,path(31,t=>[2*t-1,.023+wiggle(.023)]),.192,'dots');
  line(id,path(21,t=>[2*t-1,.982+wiggle(.01)]),.164);
  if(id===6)for(let k=0;k<11;k++)add(id,'pearl',-.92+k*.184,.942,.146,0,k%2===0?0:3);
 }
 add(0,'pine',-2.21,-1.02,1.89,6);add(0,'pine',2.24,1.12,1.57,-6);
 add(0,'snow',-1.42,2.11,1.06,5);
 add(0,'man',1.5,-1.87,.99,18);
 add(0,'cane',-1.52,-1.82,1.08,-12);
 for(let i=0;i<3;i++)add(0,'domino',wiggle(.10),-1.85-i*.393,.464,90+Math.round(wiggle(6)));
 for(let j of [-1,1])for(let n=0;n<3;n++)add(0,'drop',j*(.614+.28*n),-1.66+wiggle(.095),.28,0,[4,0,3,5,0][n+(j>0?1:0)]);
 for(let j of [-1,1])line(0,path(12,t=>[j*(.367+.096*t),-1.69-1.145*t]),.13,'dots');
 return s;
}
