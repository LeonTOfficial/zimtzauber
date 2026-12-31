import {tent,rd} from './freestyle.js';

// All coordinates share a fixed lower left corner on the cutting board.
// The remainder is cut from the same raw rectangle as the retained biscuit.
export function cutPlan(original,b){
 const w=b.w,h=b.h+b.r,oldH=original.h+original.r,peak=tent(b)||b.r>0;
 const newBlank=w>original.w+.0001||h>oldH+.0001;
 const stock=(before,after)=>after>before+.0001?Math.ceil((after+.08)*2)/2:before;
 const W=rd(stock(original.w,w)),H=rd(stock(oldH,h));
 const paths=[];
 const add=(a,c,polygon)=>{
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  if(length<.002)return;
  paths.push({a,c,polygon,out:[(a[1]-c[1])/length,(c[0]-a[0])/length]});
 };
 const changed=['w','h','r'].some(k=>Math.abs(b[k]-original[k])>.0001);
 if(changed){
  if(W>w+.0001)add([w,H],[w,0],[[w,0],[W,0],[W,H],[w,H]]);
  if(peak){
   const y=tent(b)?0:b.h,tip=w*(.5+(b.tip||0));
   const peakPoint=[tip,h];
   const left=[[0,y],peakPoint,[0,h]],right=[peakPoint,[w,y],[w,h]];
   if(H>h+.0001){
    left.splice(2,1,[tip,H],[0,H]);right.splice(2,1,[w,H],[tip,H]);
   }
   add([0,y],peakPoint,tip>.002&&tip<w?left:[]);
   add(peakPoint,[w,y],tip>=0&&tip<w-.002?right:[]);
  }else if(H>h+.0001)add([0,h],[w,h],[[0,h],[w,h],[w,H],[0,H]]);
 }
 return {paths,W,H,w,h,newBlank,changed};
}
