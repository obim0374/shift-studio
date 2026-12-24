// Coordinates are in source face widths, positive y down.
export function portraitRig(image,marks){
 const w=image.naturalWidth,h=image.naturalHeight;
 const point=i=>[marks[i]?.x*w, marks[i]?.y*h];
 const [l,r]=[point(234),point(454)];
 const size=Math.hypot(r[0]-l[0],r[1]-l[1]);
 const cx=(l[0]+r[0])/2,cy=(point(10)[1]+point(152)[1])/2;
 const at=i=>point(i).map((n,j)=>(n-[cx,cy][j])/size);
 const pair=(i,j)=>{const a=at(i),b=at(j);return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0])]};
 const lips=pair(61,291);
 const rig={frame:[cx/w,cy/h,size/w,size/h],left:pair(33,133),right:pair(362,263),lips:[...at(13),lips[2],lips[3]]};
 if(size<16||!Object.values(rig).flat().every(Number.isFinite)||[rig.left,rig.right,rig.lips].some(p=>p[2]<.02))throw Error('Choose a larger, front-facing portrait.');
 return rig;
}
export function portraitLean(width,baseline){
 if(!(width>0&&baseline>0&&Number.isFinite(width)&&Number.isFinite(baseline)))return 0;
 const delta=width/baseline-1;
 return Math.sign(delta)*Math.min(.14,Math.max(0,Math.abs(delta)-.035)*.65);
}
const vertex='attribute vec2 pos; varying vec2 uv; void main(){gl_Position=vec4(pos,0.,1.);uv=pos*vec2(.5,-.5)+.5;}';
const fragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D photo;
uniform vec4 frame,leftEye,rightEye,lips,pose,expression,smiles,body;
uniform vec2 span,move,center;
uniform float lean;
vec2 rotate2(vec2 v,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*v;}
float zone(vec2 v){return 1.-smoothstep(.45,1.,length(v));}
vec2 eyelid(vec2 p,vec4 eye,float blink){
 vec2 d=rotate2(p-eye.xy,-eye.w)/eye.z;
 float w=zone(d/vec2(1.35,1.1));
 float close=clamp((blink-.035)*1.18,0.,1.);
 // Pull skin toward the lid seam from above and below.
 d.y+=w*close*(d.y<.04?-.44:.34);
 d.y+=expression.w*.17*zone((d+vec2(0.,1.04))/vec2(1.8,.9));
 return eye.xy+rotate2(d*eye.z,eye.w);
}
void main(){
 vec2 p=(uv-.5)*span+center;
 // Taper perspective changes at the edges to keep the room steady.
 p/=1.+lean*(1.-smoothstep(.68,1.3,length(p*vec2(1.,.79))));
 float torso=smoothstep(.38,1.05,p.y);
 vec2 b=p-vec2(0.,1.);
 b=rotate2(b-body.xy,-body.z);
 b.x/=body.w;
 p=mix(p,b+vec2(0.,1.),torso);
 float head=zone(p/vec2(1.04,1.24));
 p-=head*move;
 p=rotate2(p-vec2(0.,.32),-pose.x*head)+vec2(0.,.32);
 float face=zone(p/vec2(.69,.81));
 p-=vec2(pose.y,pose.z)*(.045*head+.105*face);
 p.y*=1.+.12*abs(pose.z)*head;
 p=eyelid(p,leftEye,expression.x);
 p=eyelid(p,rightEye,expression.y);
 vec2 d=rotate2(p-lips.xy,-lips.w);
 float influence=zone(d/vec2(.40,.36));
 d.x/=1.+influence*(.24*smiles.x-.36*smiles.y);
 float u=d.x/lips.z;
 d.y+=influence*mix(smiles.z,smiles.w,smoothstep(-.55,.55,u))*.06*min(1.,abs(u));
 float gap=expression.z*.107*max(0.,1.-u*u);
 float inside=step(.002,gap)*smoothstep(-.003,.004,d.y)*(1.-smoothstep(gap-.004,gap+.003,d.y));
 float lower=smoothstep(-.003,.004,d.y);
 d.y-=lower*gap*(1.-smoothstep(.13,.34,d.y));
 p=lips.xy+rotate2(d,lips.w);
 p.y-=pose.w*.055*zone((p-vec2(0.,.64))/vec2(.46,.35));
 vec2 sampleAt=frame.xy+p*frame.zw;
 vec3 color=texture2D(photo,clamp(sampleAt,vec2(0.),vec2(1.))).rgb;
 vec3 cavity=mix(vec3(.105,.045,.054),vec3(.30,.105,.12),smoothstep(-.05,0.,d.y));
 color=mix(color,cavity,inside);
 gl_FragColor=vec4(color,1.);
}`;
export function preparePortrait(image,marks){
 const rig=portraitRig(image,marks);
 const surface=document.createElement('canvas');
 const g=surface.getContext('webgl',{alpha:false,antialias:false});
 if(!g)throw Error('Portrait mode needs WebGL.');
 const program=g.createProgram();
 for(const [type,source] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
  const shader=g.createShader(type);g.shaderSource(shader,source);g.compileShader(shader);
  if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
  g.attachShader(program,shader);g.deleteShader(shader);
 }
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);
 const buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buffer);
 g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
 const pos=g.getAttribLocation(program,'pos');g.enableVertexAttribArray(pos);g.vertexAttribPointer(pos,2,g.FLOAT,false,0,0);
 const texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,texture);
 for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);
 if(g.getError()!==g.NO_ERROR)throw Error('Try a smaller portrait.');
 const locations=new Map();
 function set(name,values){
  if(!locations.has(name))locations.set(name,g.getUniformLocation(program,name));
  g['uniform'+values.length+'fv'](locations.get(name),values);
 }
 set('frame',rig.frame);set('leftEye',rig.left);set('rightEye',rig.right);set('lips',rig.lips);
 return {
  close(){g.deleteTexture(texture);g.deleteBuffer(buffer);g.deleteProgram(program);g.getExtension('WEBGL_lose_context')?.loseContext();},
  draw(ctx,m,b,lean=0){
   const {width:total,height:h}=ctx.canvas;
   const w=Math.min(total,Math.round(h*Math.max(.5,1/(rig.frame[2]*2.45))));
   if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;g.viewport(0,0,w,h);}
   const span=Math.min(2.45,1/rig.frame[3],h/w/rig.frame[2]);
   const half=[span*w/h/2,span/2];
   const center=half.map((v,i)=>Math.min((1-rig.frame[i])/rig.frame[i+2]-v,Math.max(v-rig.frame[i]/rig.frame[i+2],i ? .06 : 0)));
   if(!locations.has('lean'))locations.set('lean',g.getUniformLocation(program,'lean'));
   g.uniform1f(locations.get('lean'),lean);
   set('span',half.map(v=>v*2));set('center',center);
   set('move',[m.x*.13,m.y*.10]);set('pose',[m.roll*.62,m.yaw,m.pitch,m.jaw]);
   set('expression',[m.blinkL,m.blinkR,m.mouth,m.brow]);
   set('smiles',[m.smile+m.stretch,m.pucker,m.smileL-m.frownL,m.smileR-m.frownR]);
   set('body',b.tracked?[b.x*.15,b.y*.11,b.roll*.55,1+(b.spread-1)*.5]:[0,0,0,1]);
   g.drawArrays(g.TRIANGLE_STRIP,0,4);
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#17181c';ctx.fillRect(0,0,total,h);
   if(!g.isContextLost())ctx.drawImage(surface,Math.round((total-w)/2),0);
   const label=g.isContextLost()?'PORTRAIT UNAVAILABLE':m.tracked?'AI-ANIMATED PORTRAIT':'AI-ANIMATED PORTRAIT · TRACKING PAUSED';
   ctx.font='bold '+Math.max(11,Math.round(h*.024))+'px system-ui';
   ctx.fillStyle='#101216ed';ctx.fillRect(10,h-42,ctx.measureText(label).width+24,32);
   ctx.fillStyle='white';ctx.fillText(label,22,h-21);ctx.restore();
  }
 };
}
