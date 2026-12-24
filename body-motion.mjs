// Extract only coarse shoulder pose for the fictional avatar's upper body.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:0));
export const neutralBody=()=>({tracked:false,x:0,y:0,roll:0,spread:1});
export function measureShoulders(marks,aspect=4/3){
  const l=marks?.[11],r=marks?.[12];
  if(![l,r].every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.visibility>=.5))return null;
  const width=Math.hypot((r.x-l.x)*aspect,r.y-l.y);
  if(width<.06)return null;
  // Sort by screen x before computing tilt; the drawn camera is mirrored.
  const [a,b]=l.x<r.x?[l,r]:[r,l];
  return {x:(l.x+r.x)/2,y:(l.y+r.y)/2,roll:-Math.atan2(b.y-a.y,(b.x-a.x)*aspect),width};
}
export function bodyFromShoulders(pose,baseline){
  if(!pose||!baseline)return neutralBody();
  return {tracked:true,x:clamp((.5-pose.x)*2,-.7,.7),y:clamp((pose.y-baseline.y)*3,-.8,.8),
    roll:clamp(pose.roll-baseline.roll,-.34,.34),spread:clamp(pose.width/baseline.width,.78,1.18)};
}
export function smoothBody(previous,next,amount=.55){
  const out={tracked:next.tracked};
  for(const k of ['x','y','roll','spread'])out[k]=previous[k]*(1-amount)+next[k]*amount;
  return out;
}
