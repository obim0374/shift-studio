// A deliberately stylized synthetic character renderer, not a face-replacement model.
// All graphics are drawn locally with Canvas 2D and are independent of uploaded photos.
export const AVATARS = {
  nova: {name:'Nova',bgA:'#202341',bgB:'#101322',glow:'#7772b2',skin:'#a7a8e8',shade:'#7772af',light:'#d4d5ff',hair:'#25264d',hairLight:'#414673',cloth:'#353b5d',trim:'#b9ffae',iris:'#444368'},
  sol: {name:'Sol',bgA:'#373025',bgB:'#17171c',glow:'#c18b50',skin:'#e5ac78',shade:'#b16d51',light:'#ffd8ad',hair:'#503630',hairLight:'#865742',cloth:'#484146',trim:'#ffdd91',iris:'#463a3a'}
};
const ellipse=(ctx,x,y,rx,ry,color)=>{ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()};
const path=(ctx,start,segments,fill,stroke,width=1)=>{
  ctx.beginPath();ctx.moveTo(...start);
  for(const s of segments)ctx.bezierCurveTo(...s);
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke()}
};
const grad=(ctx,x1,y1,x2,y2,stops)=>{const g=ctx.createLinearGradient(x1,y1,x2,y2);for(const [n,c] of stops)g.addColorStop(n,c);return g};
function eye(ctx,x,y,blink,iris,yaw){
  const h=10*Math.max(.09,1-blink*.94);
  if(h<2){path(ctx,[x-22,y],[[x-10,y+2,x+9,y+2,x+22,y]],null,'#322c45',3);return}
  ellipse(ctx,x,y,23,h,'#f5f4ff');
  ctx.save();ctx.beginPath();ctx.ellipse(x,y,23,h,0,0,2*Math.PI);ctx.clip();
  ellipse(ctx,x+yaw*5,y,9,12,iris);ellipse(ctx,x+yaw*5,y,4.5,8,'#171821');ellipse(ctx,x+yaw*5-2.5,y-4,2.2,2.2,'#fff');
  ctx.restore();
  path(ctx,[x-23,y],[[x-12,y-h*1.2,x+12,y-h*1.2,x+23,y]],null,'#322c45',2.4);
}
export function drawAvatar(ctx, width, height, motion, avatarKey='nova'){
  const a=AVATARS[avatarKey]||AVATARS.nova;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle=grad(ctx,0,0,width,height,[[0,a.bgA],[1,a.bgB]]);ctx.fillRect(0,0,width,height);
  const glow=ctx.createRadialGradient(width*.5,height*.46,height*.06,width*.5,height*.46,height*.6);
  glow.addColorStop(0,a.glow+'65');glow.addColorStop(1,a.bgB+'00');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  const scale=Math.min(width/800,height/600);
  ctx.translate(width/2,height/2);ctx.scale(scale,scale);ctx.translate(-400,-300);
  // Soft geometric halo and subtle studio graphic behind the character.
  ctx.strokeStyle=a.glow+'60';ctx.lineWidth=1;
  for(const r of [166,194,222]){ctx.beginPath();ctx.arc(400,278,r,0,2*Math.PI);ctx.stroke()}
  ctx.save();
  const x=motion.x*48, y=motion.y*36, roll=motion.roll*.85, yaw=motion.yaw;
  const pitch=Math.max(-.85,Math.min(.85,motion.pitch||0));
  ctx.translate(400+x,300+y);
  // Neck and shoulders stay anchored as the head nods.
  path(ctx,[-43,74],[[-49,128,-43,172,-55,204],[-20,235,20,235,55,204],[43,172,49,128,43,74]],a.shade);
  // Shoulders and hoodie remain relatively steady when the head tilts.
  const cloth=grad(ctx,-120,200,140,360,[[0,a.cloth],[1,a.hair]]);
  path(ctx,[-220,303],[[-216,227,-162,209,-76,193],[-48,175,46,175,76,193],[163,209,214,227,220,303],[220,329,220,329,220,329],[-220,329,-220,329,-220,303]],cloth);
  path(ctx,[-87,184],[[-90,218,-77,252,0,283],[77,252,90,218,87,184],[36,173,-36,173,-87,184]],a.hairLight);
  path(ctx,[-53,197],[[-42,220,-23,237,0,247],[23,237,42,220,53,197],[35,188,-35,188,-53,197]],a.shade);
  path(ctx,[-28,239],[[-32,267,-29,292,-31,316]],null,a.trim,2.5);
  path(ctx,[28,239],[[32,267,29,292,31,316]],null,a.trim,2.5);
  // Head pivots independently of the shoulders.
  ctx.save();ctx.translate(0,-33+pitch*39);ctx.rotate(roll);
  // Approximate foreshortening on our 2D artwork as the head rotates up/down.
  ctx.scale(1-Math.abs(yaw)*.08,1-Math.abs(pitch)*.25);ctx.translate(yaw*16,0);
  // Ear shadows.
  ellipse(ctx,-109,3,15,29,a.shade);ellipse(ctx,109,3,15,29,a.shade);
  ellipse(ctx,-111,4,5,15,a.light);ellipse(ctx,111,4,5,15,a.light);
  // Custom synthetic face silhouette.
  const skin=grad(ctx,-90,-120,100,160,[[0,a.light],[.35,a.skin],[1,a.shade]]);
  path(ctx,[-111,-25],[[-115,-113,-64,-157,0,-157],[64,-157,115,-113,111,-25],[107,47,88,96,42,134],[16,155,-16,155,-42,134],[-88,96,-107,47,-111,-25]],skin);
  // Stylized angular hairstyle.
  const hair=grad(ctx,-100,-160,103,-30,[[0,a.hairLight],[1,a.hair]]);
  path(ctx,[-112,-24],[[-137,-77,-100,-166,-27,-172],[31,-198,113,-156,119,-87],[130,-62,110,-28,110,-14],[97,-72,74,-76,68,-102],[35,-61,-20,-67,-43,-83],[-63,-56,-88,-75,-106,-35],[-108,-31,-110,-28,-112,-24]],hair);
  path(ctx,[-87,-117],[[-52,-152,32,-174,80,-135]],null,a.hairLight,5);
  ctx.save();ctx.translate(0,pitch*29);
  ellipse(ctx,-73,46,16,8,a.shade+'65');ellipse(ctx,73,46,16,8,a.shade+'65');
  const shift=yaw*15;
  // Expressions: eyebrows, blinking eyes, nose and animated mouth.
  const browY=-29-motion.brow*12;
  path(ctx,[-68+shift,browY],[[-55+shift,browY-8,-37+shift,browY-9,-23+shift,browY-2]],null,a.hair,6.5);
  path(ctx,[23+shift,browY-2],[[37+shift,browY-9,55+shift,browY-8,68+shift,browY]],null,a.hair,6.5);
  eye(ctx,-45+shift,-8,motion.blinkL,a.iris,yaw);
  eye(ctx,45+shift,-8,motion.blinkR,a.iris,yaw);
  path(ctx,[yaw*19,-1],[[yaw*19-7,14,yaw*19-10,28,yaw*19-9,33],[yaw*19,39,yaw*19+11,39,yaw*19+13,33]],null,a.shade,3);
  const mouthY=64, mouthW=21+motion.smile*16, open=2+motion.mouth*21, mx=yaw*20;
  if(open>5){
    path(ctx,[mx-mouthW,mouthY-motion.smile*5],[[mx-14,mouthY-2,mx+14,mouthY-2,mx+mouthW,mouthY-motion.smile*5],[mx+12,mouthY+open*1.6,mx-12,mouthY+open*1.6,mx-mouthW,mouthY-motion.smile*5]],'#3d2941');
    if(open>9)path(ctx,[mx-mouthW*.66,mouthY+2],[[mx-7,mouthY-1,mx+7,mouthY-1,mx+mouthW*.66,mouthY+2],[mx+7,mouthY+7,mx-7,mouthY+7,mx-mouthW*.66,mouthY+2]],'#f7edf5');
  } else {
    path(ctx,[mx-mouthW,mouthY-motion.smile*9],[[mx-8,mouthY+4+motion.smile*6,mx+8,mouthY+4+motion.smile*6,mx+mouthW,mouthY-motion.smile*9]],null,'#62435c',3);
  }
  // Small luminous accents make the design explicitly digital.
  ellipse(ctx,-82,22,3.3,3.3,a.trim);ellipse(ctx,82,22,3.3,3.3,a.trim);
  ctx.restore();ctx.restore();ctx.restore();
  // Disclosure is embedded in the rendered frames, including canvas captures.
  const fontSize=Math.max(12,Math.round(Math.min(width,height)*.022));
  ctx.setTransform(1,0,0,1,0,0);ctx.font='700 '+fontSize+'px system-ui';
  const label='SYNTHETIC AVATAR';
  const labelW=ctx.measureText(label).width+24, labelH=fontSize+18;
  ctx.fillStyle='#101216df';ctx.fillRect(12,height-labelH-12,labelW,labelH);
  ctx.fillStyle='#ffffff';ctx.fillText(label,24,height-24);
  if(!motion.tracked){
    ctx.font='600 '+Math.max(12,fontSize)+'px system-ui';ctx.fillStyle='#dedee5';
    ctx.fillText('Waiting for face tracking',16,Math.max(24,fontSize+12));
  }
  ctx.restore();
}
