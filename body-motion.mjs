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

// Map both hands into the same shoulder-relative space, even when they cross.
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const visible=p=>valid(p)&&p.visibility>=.45;
export function gestureArms(marks,hands,aspect,body,previous=[]){
 const pose=measureShoulders(marks,aspect);
 if(!body.tracked||!pose||pose.width<.12)return [];
 const scale=318*body.spread/pose.width;
 const project=p=>[400+64*body.x+(pose.x-p.x)*aspect*scale,530+65*body.y+(p.y-pose.y)*scale];
 const wrists=[marks[15],marks[16]];
 const candidates=[];
 for(const hand of hands){
  if(hand.length!==21||!hand.every(valid))continue;
  wrists.forEach((p,side)=>{
   if(!visible(p))return;
   const distance=Math.hypot((hand[0].x-p.x)*aspect,hand[0].y-p.y);
   if(distance<pose.width*.38)candidates.push({distance,side,hand});
  });
 }
 const pairs=new Map();
 for(const {side,hand} of candidates.sort((a,b)=>a.distance-b.distance)){
  if(!pairs.has(side)&&![...pairs.values()].includes(hand))pairs.set(side,hand);
 }
 const arms=[];
 for(const side of [0,1]){
  const elbow=marks[13+side], wrist=wrists[side];
  if(!visible(wrist)||wrist.y>1.08||wrist.y<-.08||wrist.x<-.08||wrist.x>1.08)continue;
  const hand=pairs.get(side),sign=marks[11+side].x>pose.x?-1:1;
  const shoulder=[400+64*body.x+sign*154*body.spread,530+65*body.y+sign*154*body.roll];
  const tip=project(hand?.[0]||wrist);
  const joint=visible(elbow)?project(elbow):[shoulder[0]+sign*62,Math.max(shoulder[1]+80,tip[1]+115)];
  const points=hand?hand.map(project):[];
  const last=previous.find(a=>a.side===side);
  const ease=(p,q)=>q?p.map((v,i)=>v*.72+q[i]*.28):p;
  arms.push({side,shoulder,elbow:ease(joint,last?.elbow),wrist:ease(tip,last?.wrist),
   points:points.map((p,i)=>ease(p,last?.points[i]))});
 }
 return arms;
}

export function drawGestures(ctx,arms,palette,sleeve,tee){
 function stroke(points,width,color){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const p of points.slice(1))ctx.lineTo(...p);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(const {shoulder,elbow,wrist,points} of arms){
  stroke([shoulder,elbow],76,sleeve);
  stroke([elbow,wrist],49,tee?palette.skin:sleeve);
  if(!tee)stroke([wrist,[wrist[0]+.11*(elbow[0]-wrist[0]),wrist[1]+.11*(elbow[1]-wrist[1])]],51,palette.hairLight);
  if(!points.length){
   ctx.beginPath();ctx.ellipse(...wrist,26,31,0,0,Math.PI*2);ctx.fillStyle=palette.skin;ctx.fill();continue;
  }
  const palm=[0,1,5,9,13,17,0].map(i=>points[i]);
  const size=clamp(Math.hypot(points[9][0]-wrist[0],points[9][1]-wrist[1])*.24,9,23);
  stroke(palm,size*1.65,palette.skin);ctx.fillStyle=palette.skin;ctx.fill();
  for(const i of [1,5,9,13,17]){
   const finger=points.slice(i,i+4);
   stroke(finger,size+2,palette.shade);stroke(finger,size,palette.skin);
   stroke(finger.slice(2),size*.25,palette.light);
  }
 }
 ctx.restore();
}
