import {neutralMotion} from './avatar-motion.mjs';

export function captions(text){
 const lines=[];
 for(const word of text.trim().split(/\s+/).filter(Boolean)){
  const prev=lines.at(-1);
  if(!prev||prev.length+word.length>=31||/[.!?]$/.test(prev))lines.push(word);
  else lines[lines.length-1]+=' '+word;
 }
 const weights=lines.map(s=>s.length+(/[.!?]$/.test(s)?5:1));
 const sum=weights.reduce((a,b)=>a+b,0);
 let end=0;
 return lines.map((line,i)=>({line,end:(end+=weights[i])/sum}));
}
export function speechMotion(time,level){
 const mouth=Math.min(.85,Math.max(0,(level-.009)*4.3));
 const blink=Math.max(0,1-Math.abs(time%3.9-3.45)/.11);
 return {...neutralMotion(),tracked:true,mouth,jaw:mouth,blinkL:blink,blinkR:blink,
  pitch:.035*Math.sin(time*2.1),roll:.022*Math.sin(time*1.3),yaw:.045*Math.sin(time*.9),
  brow:.16*mouth,smile:.07};
}
