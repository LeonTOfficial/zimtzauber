// The source image is 1672 by 941. Keep every bloom locked to the actual
// bokeh, even when the background is cropped by the responsive cover layout.
export function candlelight(){
 const el=id=>document.getElementById(id);
 const points=[[46,25,14],[153,18,11],[135,70,13],[93,107,13],[48,131,12],[127,174,13],[192,154,10],[196,219,11],[77,230,12],[168,239,12],[121,299,14],[87,352,13],[51,370,13],[24,419,14],[853,12,12],[1070,13,12],[1108,5,14],[1209,72,13],[1394,101,12],[1435,120,14],[1450,4,13],[1518,46,13],[1603,61,13],[1633,87,14],[950,209,13],[1010,213,14],[843,310,13],[1217,344,12],[718,319,19]];
 const host=el('kitchen'),light=document.createElement('div');
 light.id='bulbs';light.setAttribute('aria-hidden','true');host.append(light);
 const resize=()=>{
  const w=host.clientWidth,h=host.clientHeight,s=Math.max(w/1672,h/941);
  light.style.transform='translate3d('+((w-1672*s)/2)+'px,'+((h-941*s)/2)+'px,0) scale('+s+')';
 };
 new ResizeObserver(resize).observe(host);resize();
 points.forEach(([x,y,r],i)=>{
  const t=(i*1.618034)%1,glow=document.createElement('i');
  const R=r*4.4;
  glow.style.cssText='left:'+(x-R)+'px;top:'+(y-R)+'px;width:'+2*R+'px;height:'+2*R+'px;--period:'+(4.65+(i*2.613)%4.5)+'s;--phase:-'+(t*7+.7)+'s;--glow:'+(.71+.24*t);
  light.append(glow);
 });
 const button=el('lightMode');
 function change(on){
  button.title=on?'Lichterkette ausschalten':'Lichterkette einschalten';
  button.setAttribute('aria-pressed',String(on));
  light.classList.toggle('still',!on);
 }
 button.onclick=()=>change(button.getAttribute('aria-pressed')!=='true');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 change(!motion.matches);
 motion.addEventListener('change',()=>change(!motion.matches));
}
