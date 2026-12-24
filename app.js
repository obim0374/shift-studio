import {setupCapture} from './capture.mjs';
import {measurePitch, motionFromFace, neutralMotion, smoothMotion} from './avatar-motion.mjs';
import {getPortrait} from './reference-image.js';
import {preparePortrait,portraitLean} from './portrait.mjs';
import {drawAvatar} from './avatar-engine.js';
import {gestureArms,measureShoulders,bodyFromShoulders,neutralBody,smoothBody} from './body-motion.mjs';
import {loadLookImage} from './avatar-look.mjs';
const $=id=>document.getElementById(id);
const camera=$('camera'), canvas=$('transformed'), preview=$('preview');
const capture=setupCapture(camera,$('capturePanel'));
window.addEventListener('pagehide',capture.clear);
const avatarCanvas=$('avatarCanvas'), avatarCtx=avatarCanvas.getContext('2d');
const fields=['width','jaw','eyes','warm'];
const presets={natural:[0,0,0,0],defined:[-20,-32,8,-5],soft:[18,22,15,14]};
const state={stream:null,detector:null,loading:false,face:null,raf:0,lastFrame:-1,lastDetection:0,frames:0,lastFPS:0,output:null,outputStream:null,mic:null,voice:null,voiceBusy:false,view:'effect',motion:neutralMotion(),neutralPitch:null,lastPitch:null,avatar:'nova',look:{outfit:'hoodie',background:'studio',fabricImage:null,backgroundImage:null},body:neutralBody(),bodyEnabled:false,bodyDetector:null,bodyLoading:false,bodyBaseline:null,bodyLast:null,lastBodyDetection:0,outputCanvas:null};
let gl, program, tex, uniforms={};
function status(text,live=false){$('globalStatus').textContent=text;$('liveDot').classList.toggle('live',live);}
function tracking(text){$('trackingStatus').textContent=text;}
function values(){return fields.map(k=>Number($(k).value)/100);}
function setPreset(name){fields.forEach((k,i)=>{$(k).value=presets[name][i];$(k+'Val').value=presets[name][i];});document.querySelectorAll('.preset').forEach(b=>{b.classList.toggle('active',b.dataset.preset===name);b.setAttribute('aria-pressed',String(b.dataset.preset===name))});}
document.querySelectorAll('.preset').forEach(b=>b.addEventListener('click',()=>setPreset(b.dataset.preset)));
fields.forEach(k=>$(k).addEventListener('input',()=>{$(k+'Val').value=$(k).value;document.querySelectorAll('.preset').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false')});}));
$('reset').onclick=()=>setPreset('natural');
$('helpBtn').onclick=()=>$('setup').showModal();$('closeSetup').onclick=()=>$('setup').close();
let portrait=null,neutralWidth=null,lastWidth=null,lean=0;
function selectCharacter(name){
 if(name==='portrait'&&!portrait){
  const source=getPortrait();
  try{
   if(!source)throw Error('Check a portrait first.');
   portrait=preparePortrait(source.image,source.marks);
  }catch(error){
   $('portraitStatus').textContent=error.message;
   $('avatarChoice').value=state.avatar;return;
  }
 }
 state.avatar=name;$('avatarChoice').value=name;
 $('gestureOptions').hidden=name==='portrait';
 state.body.arms=[];
 $('lookPanel').hidden=name==='portrait';
 $('portraitStatus').textContent=name==='portrait'?'Portrait selected. Start the camera and center your head. Call output includes an AI label.':'For best results choose a front-facing portrait with relaxed lips.';
 refreshAvatar();
}
window.addEventListener('portraitready',()=>{
 $('animatePortrait').disabled=$('portraitOption').disabled=false;
});
window.addEventListener('portraitclear',()=>{
 $('animatePortrait').disabled=$('portraitOption').disabled=true;
 portrait?.close();portrait=null;
 if(state.avatar==='portrait'){
  avatarCtx.clearRect(0,0,avatarCanvas.width,avatarCanvas.height);
  selectCharacter('nova');
  if(state.stream)renderAvatar();
 }
});
$('animatePortrait').onclick=()=>{selectCharacter('portrait');if(portrait)setView('avatar');};
function renderAvatar(){
 if(state.avatar==='portrait'&&portrait){portrait.draw(avatarCtx,state.motion,state.body,lean);return;}
 drawAvatar(avatarCtx,avatarCanvas.width,avatarCanvas.height,state.motion,state.avatar,state.look,state.body);
}
function refreshAvatar(){if(state.stream&&state.view==='avatar')renderAvatar();}
function setView(view){
 if(state.view==='avatar'&&view!=='avatar')resetBody();
 state.view=view;preview.classList.toggle('original',view==='original');preview.classList.toggle('avatar',view==='avatar');
 const tabs={original:'originalTab',effect:'effectTab',avatar:'avatarTab'};
 for(const [name,id] of Object.entries(tabs)){
   $(id).classList.toggle('active',name===view);$(id).setAttribute('aria-pressed',String(name===view));
 }
 $('avatarBadge').textContent=view==='avatar'?'SELECTED':'DEMO';
 $('avatarBadge').classList.toggle('ready',view==='avatar');
 if(state.stream&&view==='avatar'){renderAvatar();if(state.bodyEnabled)loadBodyDetector();}
 refreshOutputStream();
}
$('originalTab').onclick=()=>setView('original');
$('effectTab').onclick=()=>setView('effect');
$('avatarTab').onclick=$('activateAvatar').onclick=()=>setView('avatar');
$('avatarChoice').onchange=()=>selectCharacter($('avatarChoice').value);

$('outfitChoice').onchange=()=>{state.look.outfit=$('outfitChoice').value;refreshAvatar();};
$('backgroundChoice').onchange=()=>{state.look.background=$('backgroundChoice').value;if(state.look.background==='photo'&&!state.look.backgroundImage)$('backgroundStatus').textContent='Choose a background photo.';refreshAvatar();};
function bindLookFile(inputId,removeId,statusId,key){
 const input=$(inputId),remove=$(removeId),status=$(statusId);
 let version=0;
 input.onchange=async()=>{
  const file=input.files?.[0];if(!file)return;
  const id=++version;status.textContent='Loading image…';
  try{
   const bitmap=await loadLookImage(file);
   if(id!==version){bitmap.close();return;}
   state.look[key]?.close();state.look[key]=bitmap;
   if(key==='backgroundImage'){state.look.background='photo';$('backgroundChoice').value='photo';}
   remove.disabled=false;status.textContent=file.name+' · local image';refreshAvatar();
  }catch(e){if(id===version){status.textContent=e.message||'Could not open image.';input.value='';}}
 };
 remove.onclick=()=>{
  ++version;state.look[key]?.close();state.look[key]=null;input.value='';remove.disabled=true;
  if(key==='backgroundImage'&&state.look.background==='photo'){state.look.background='studio';$('backgroundChoice').value='studio';}
  status.textContent='No image selected.';refreshAvatar();
 };
}
bindLookFile('fabricFile','fabricRemove','fabricStatus','fabricImage');
bindLookFile('backgroundFile','backgroundRemove','backgroundStatus','backgroundImage');
function setBodyStatus(message){if($('bodyStatus').textContent!==message)$('bodyStatus').textContent=message;}
let handDetector=null,handLoading=false,handFailed=false;
const gestureStatus=message=>{
 if($('gestureStatus').textContent!==message)$('gestureStatus').textContent=message;
};
$('fingerTracking').onchange=()=>{
 handFailed=false;state.body.arms=[];
 gestureStatus($('fingerTracking').checked?'Show both shoulders and raise a hand.':'Finger tracking off. Arm tracking follows your wrists.');
};
async function loadHands(){
 if(handLoading||handDetector||handFailed)return;
 handLoading=true;
 try{
  const root='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
  const {HandLandmarker,FilesetResolver}=await import(root+'/vision_bundle.mjs');
  const files=await FilesetResolver.forVisionTasks(root+'/wasm');
  handDetector=await HandLandmarker.createFromOptions(files,{baseOptions:{
   modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
   delegate:'CPU'},runningMode:'VIDEO',numHands:2});
 }catch(error){handFailed=true;console.warn('Hand model unavailable',error);}
 finally{handLoading=false;}
}
function detectGestures(now,marks,previous){
 if(state.avatar==='portrait')return;
 const fingers=$('fingerTracking').checked;
 let hands=[];
 if(fingers&&!handDetector&&!handFailed)loadHands();
 if(fingers&&handDetector&&state.body.tracked){
  try{hands=handDetector.detectForVideo(camera,now).landmarks;}
  catch(error){handFailed=true;handDetector.close();handDetector=null;console.warn(error);}
 }
 const arms=gestureArms(marks,hands,canvas.width/canvas.height,state.body,previous);
 state.body.arms=arms;
 const count=arms.filter(a=>a.points.length).length;
 if(fingers&&handFailed)gestureStatus('Finger tracking unavailable. Toggle it to retry. Arm tracking remains on.');
 else if(fingers&&handLoading)gestureStatus('Loading hand model…');
 else if(!arms.length)gestureStatus('Keep both shoulders in view and raise a hand.');
 else gestureStatus(arms.length+' arms tracked'+(fingers?' · '+count+' hands with finger detail':''));
}
function resetBody(){
 $('fingerTracking').disabled=!state.bodyEnabled;
 gestureStatus(state.bodyEnabled?'Show your shoulders and raise a hand.':'Enable upper-body tracking to animate arms on Nova and Sol.');
 state.body=neutralBody();state.bodyBaseline=null;state.bodyLast=null;state.lastBodyDetection=0;$('centerBody').disabled=true;
 setBodyStatus(state.bodyEnabled?'Start the camera in Avatar mode to track shoulders.':'Upper-body tracking is off.');
}
$('bodyTracking').onchange=()=>{
 state.bodyEnabled=$('bodyTracking').checked;resetBody();
 if(state.bodyEnabled&&state.stream&&state.view==='avatar')loadBodyDetector();
 refreshAvatar();
};
$('centerBody').onclick=()=>{
 if(state.bodyLast){state.bodyBaseline={...state.bodyLast};setBodyStatus('Shoulders centered. Lean or tilt gently.');}
};
async function loadBodyDetector(){
 if(!state.bodyEnabled||!state.stream||state.view!=='avatar')return;
 if(state.bodyDetector){setBodyStatus('Looking for both shoulders…');return;}
 if(state.bodyLoading)return;
 state.bodyLoading=true;setBodyStatus('Loading body tracking model…');
 try{
   const root='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
   const {PoseLandmarker,FilesetResolver}=await import(root+'/vision_bundle.mjs');
   const files=await FilesetResolver.forVisionTasks(root+'/wasm');
   const options={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:'GPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5,outputSegmentationMasks:false};
   try{state.bodyDetector=await PoseLandmarker.createFromOptions(files,options);}
   catch{options.baseOptions.delegate='CPU';state.bodyDetector=await PoseLandmarker.createFromOptions(files,options);}
   if(state.bodyEnabled&&state.stream)setBodyStatus('Looking for both shoulders…');
 }catch(e){console.warn('Body tracking unavailable',e);if(state.bodyEnabled&&state.stream)setBodyStatus('Body model unavailable. Toggle tracking off and on to retry.');}
 finally{state.bodyLoading=false;}
}
function detectBody(now){
 if(!state.bodyEnabled||!state.bodyDetector||state.view!=='avatar'||now-state.lastBodyDetection<80)return;
 state.lastBodyDetection=now;
 try {
  const result=state.bodyDetector.detectForVideo(camera,now);
  const pose=measureShoulders(result.landmarks?.[0],canvas.width/canvas.height);
  state.bodyLast=pose;$('centerBody').disabled=!pose;
  if(pose&&!state.bodyBaseline)state.bodyBaseline={...pose};
  const previous=state.body.arms;
  state.body=smoothBody(state.body,bodyFromShoulders(pose,state.bodyBaseline));
  detectGestures(now,result.landmarks?.[0],previous);
  setBodyStatus(pose?'Upper-body tracking active.':'Show both shoulders to the camera.');
 }catch(e){console.warn('Body tracking interrupted',e);state.body=neutralBody();state.bodyLast=null;$('centerBody').disabled=true;state.bodyDetector?.close();state.bodyDetector=null;setBodyStatus('Body tracking interrupted. Toggle tracking off and on to retry.');}
}
function updatePitchControl(pitch){
 state.lastPitch=pitch;
 $('centerPose').disabled=pitch===null;
}
function resetPitch(){
 neutralWidth=null;lastWidth=null;lean=0;
 state.neutralPitch=null;updatePitchControl(null);
 $('poseStatus').textContent='Look straight ahead once tracking starts, then center your head pose.';
}
$('centerPose').onclick=()=>{
 if(state.lastPitch===null)return;
 neutralWidth=lastWidth;lean=0;
 state.neutralPitch=state.lastPitch;
 state.motion.pitch=0;
 $('poseStatus').textContent='Head pose centered. Try slowly nodding up and down.';
};

const vertex=`attribute vec2 position; varying vec2 uv; void main(){uv=position*.5+.5; gl_Position=vec4(position,0.,1.);}`;
const fragment=`precision mediump float; varying vec2 uv; uniform sampler2D cam; uniform vec4 face; uniform vec4 eyes; uniform vec4 changes; uniform float found; uniform float aspect;
float ellipse(vec2 p,vec2 c,vec2 r){return length((p-c)/max(r,vec2(0.001)));}
float influence(float x){return 1.-smoothstep(0.,1.,x);}
vec2 eyeWarp(vec2 p,vec2 c,float s,vec2 r){float f=influence(ellipse(p,c,r));return c+(p-c)/(1.+s*.4*f);}
void main(){
 vec2 p=vec2(1.-uv.x,uv.y); vec2 c=face.xy; vec2 r=face.zw;
 float d=ellipse(p,c,r*1.25); float fade=influence(d);
 if(found>.5){
  float lower=(1.-smoothstep(c.y-r.y*.9,c.y+r.y*.1,p.y));
  float strength=changes.x*.25+changes.y*.27*lower;
  p.x=c.x+(p.x-c.x)/(1.+strength*fade);
  vec2 er=vec2(r.x*.53,r.y*.31);
  p=eyeWarp(p,eyes.xy,changes.z,er);
  p=eyeWarp(p,eyes.zw,changes.z,er);
 }
 vec4 color=texture2D(cam,clamp(p,vec2(0.),vec2(1.))); 
 if(found>.5){float warmth=changes.w*.095*fade;color.rgb+=vec3(warmth,warmth*.22,-warmth*.60);}
 gl_FragColor=vec4(clamp(color.rgb,0.,1.),1.);
}`;
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
function setupGL(){
 if(gl)return;
 gl=canvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true});if(!gl)throw new Error('WebGL is unavailable. Try Chrome with hardware acceleration enabled.');
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 for(const name of ['cam','face','eyes','changes','found'])uniforms[name]=gl.getUniformLocation(program,name);
 gl.uniform1i(uniforms.cam,0);
}
async function loadDetector(){
 if(state.detector||state.loading)return;
 state.loading=true;tracking('Loading AI face tracking…');
 try {
  const root='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
  const {FaceLandmarker,FilesetResolver}=await import(root+'/vision_bundle.mjs');
  const files=await FilesetResolver.forVisionTasks(root+'/wasm');
  const options={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.5,minTrackingConfidence:.5,outputFaceBlendshapes:true};
  try{state.detector=await FaceLandmarker.createFromOptions(files,options)}catch{options.baseOptions.delegate='CPU';state.detector=await FaceLandmarker.createFromOptions(files,options)}
  if(state.stream)tracking('Looking for your face…');
 }catch(e){console.warn('Face tracking unavailable',e);if(state.stream)tracking('Face model unavailable — internet access required');}
 finally{state.loading=false;}
}
function detect(now){
 if(!state.detector||now-state.lastDetection<42)return;
 state.lastDetection=now;
 try{const result=state.detector.detectForVideo(camera,now);const marks=result.faceLandmarks?.[0];
 capture.frame(marks,now);
 if(!marks){lean*=.7;state.face=null;updatePitchControl(null);state.motion=smoothMotion(state.motion,neutralMotion());tracking('Looking for your face…');return;}
 const aspect=canvas.width/canvas.height;
 const pitch=measurePitch(marks,aspect);
 lastWidth=Math.hypot(marks[454].x-marks[234].x,(marks[454].y-marks[234].y)/aspect);
 if(lastWidth>.04&&neutralWidth===null)neutralWidth=lastWidth;
 lean+=.34*(portraitLean(lastWidth,neutralWidth)-lean);
 updatePitchControl(pitch);
 // First valid reading becomes the neutral pose; the button can recenter it.
 if(state.neutralPitch===null&&pitch!==null){
  state.neutralPitch=pitch;
  $('poseStatus').textContent='Head pose initialized. Look straight ahead and center it if needed.';
 }
 state.motion=smoothMotion(state.motion,motionFromFace(marks,result.faceBlendshapes?.[0]?.categories||[],aspect,state.neutralPitch));
 // Face oval plus central eye points; landmark coordinates are normalized.
 const oval=[10,152,234,454,127,356,172,397,148,377,54,284,21,251];
 const xs=oval.map(i=>marks[i].x),ys=oval.map(i=>1-marks[i].y);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const eye=(a,b)=>[(marks[a].x+marks[b].x)/2,1-(marks[a].y+marks[b].y)/2];
 const current=[(minX+maxX)/2,(minY+maxY)/2,(maxX-minX)/2,(maxY-minY)/2,...eye(33,133),...eye(362,263)];
 state.face=state.face?current.map((x,i)=>state.face[i]*.55+x*.45):current;tracking('Face tracking active');
 }catch(e){capture.frame(null,now);console.warn(e);state.face=null;state.motion=neutralMotion();updatePitchControl(null);tracking('Face tracking interrupted');}
}
function render(now){
 if(!state.stream)return;
 if(camera.readyState>=2&&camera.currentTime!==state.lastFrame){
  state.lastFrame=camera.currentTime;
  detect(now);
  detectBody(now);
  if(state.view==='avatar'){
    renderAvatar();
  }else{
    gl.viewport(0,0,canvas.width,canvas.height);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,camera);
    const f=state.face||[.5,.5,.1,.1,.45,.55,.55,.55];
    gl.uniform4fv(uniforms.face,f.slice(0,4));gl.uniform4fv(uniforms.eyes,f.slice(4));gl.uniform4fv(uniforms.changes,values());gl.uniform1f(uniforms.found,state.face?1:0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  state.frames++;
 }
 if(now-state.lastFPS>=1000){$('fps').textContent=Math.round(state.frames*1000/Math.max(1,now-state.lastFPS))+' FPS';state.frames=0;state.lastFPS=now;}
 state.raf=requestAnimationFrame(render);
}
async function startCamera(){
 $('startBtn').disabled=true;
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Open this studio on localhost in a supported browser.');
  setupGL();
  state.stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:720},frameRate:{ideal:30,max:30}},audio:false});
  const activeStream=state.stream;
  activeStream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(state.stream===activeStream)stopCamera();},{once:true});
  camera.srcObject=state.stream;await camera.play();canvas.width=camera.videoWidth;canvas.height=camera.videoHeight;avatarCanvas.width=canvas.width;avatarCanvas.height=canvas.height;state.motion=neutralMotion();resetPitch();
  $('dimensions').textContent=canvas.width+' × '+canvas.height;
  preview.classList.add('running');preview.style.aspectRatio=canvas.width+'/'+canvas.height;
  $('previewTag').textContent='LIVE';$('startBtn').textContent='Stop camera';$('outputBtn').disabled=false;status('Camera live',true);
  state.lastFrame=-1;state.lastDetection=0;state.lastFPS=performance.now();state.frames=0;
  state.raf=requestAnimationFrame(render);
  if(state.detector)tracking('Looking for your face…');else loadDetector();
  if(state.bodyEnabled&&state.view==='avatar')loadBodyDetector();
 }catch(e){stopCamera();tracking(e.message||'Camera permission denied');status('Camera unavailable');}
 finally{$('startBtn').disabled=false;}
}
function stopCamera(){
 capture.clear();
 cancelAnimationFrame(state.raf);state.stream?.getTracks().forEach(t=>t.stop());state.stream=null;camera.srcObject=null;state.face=null;state.motion=neutralMotion();resetPitch();resetBody();
 state.outputStream?.getTracks().forEach(t=>t.stop());state.outputStream=null;state.outputCanvas=null;if(state.output&&!state.output.closed)state.output.close();state.output=null;
 preview.classList.remove('running');preview.style.aspectRatio='4/3';$('previewTag').textContent='CAMERA OFF';$('startBtn').innerHTML='Start camera <span>→</span>';$('outputBtn').disabled=true;$('fps').textContent='— FPS';$('dimensions').textContent='— × —';status('Studio offline');tracking('Camera off');
}
$('startBtn').onclick=()=>state.stream?stopCamera():startCamera();
function refreshOutputStream(){
 if(!state.stream||!state.output||state.output.closed)return;
 const mode=state.view==='avatar'?'avatar':'effect';
 const source=mode==='avatar'?avatarCanvas:canvas;
 if(state.outputCanvas===source&&state.outputStream)return;
 const previous=state.outputStream;
 state.outputStream=source.captureStream(30);state.outputCanvas=source;
 const stream=state.outputStream;
 previous?.getTracks().forEach(t=>t.stop());
 let attempts=0;
 const attach=()=>{
  if(state.outputStream!==stream||!state.output||state.output.closed)return;
  if(typeof state.output.connectOutput==='function')state.output.connectOutput(stream,mode).catch(console.warn);
  else if(attempts++<80)setTimeout(attach,60);
  else tracking('Output window did not load. Close it and reopen it.');
 };
 attach();
}
$('outputBtn').onclick=()=>{
 if(!state.stream)return;
 if(state.output&&!state.output.closed){state.output.focus();return;}
 try{
  state.output=window.open('./output.html','shiftOutput','popup,width=960,height=720');
  if(!state.output){tracking('Allow popups to open the output window.');return;}
  state.outputStream?.getTracks().forEach(t=>t.stop());state.outputStream=null;state.outputCanvas=null;
  refreshOutputStream();
 }catch(e){tracking('Output window unavailable: '+e.message);}
};
const monitor=$('audioMonitor');
async function refreshOutputs(){const list=await navigator.mediaDevices.enumerateDevices();const sel=$('audioOut'),last=sel.value;sel.innerHTML='<option value="">Default output</option>';list.filter(x=>x.kind==='audiooutput'&&x.deviceId&&x.deviceId!=='default').forEach((d,i)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||'Audio device '+(i+1);sel.append(o)});if([...sel.options].some(o=>o.value===last))sel.value=last;}
function applyVoice(){
 if(!state.voice)return;const {ctx,pitch,low,high,band}=state.voice;
 const p={natural:[1,0,0,20000],deep:[.82,5,-2,20000],bright:[1.18,-3,5,20000],radio:[1,0,1,3400]}[$('voiceStyle').value];
 pitch.parameters.get('ratio').setTargetAtTime(p[0],ctx.currentTime,.015);low.gain.setTargetAtTime(p[1],ctx.currentTime,.02);high.gain.setTargetAtTime(p[2],ctx.currentTime,.02);band.frequency.setTargetAtTime(p[3],ctx.currentTime,.02);
}
async function enableMic(){
 $('enableMic').disabled=true;state.voiceBusy=true;
 try{
  state.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1},video:false});
  const ctx=new AudioContext();state.voice={ctx};await ctx.resume();await ctx.audioWorklet.addModule('./pitch.js');const source=ctx.createMediaStreamSource(state.mic);const pitch=new AudioWorkletNode(ctx,'shift-pitch',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});const low=ctx.createBiquadFilter();low.type='lowshelf';low.frequency.value=250;const high=ctx.createBiquadFilter();high.type='highshelf';high.frequency.value=2400;const band=ctx.createBiquadFilter();band.type='lowpass';const compression=ctx.createDynamicsCompressor();const dest=ctx.createMediaStreamDestination();source.connect(pitch).connect(low).connect(high).connect(band).connect(compression).connect(dest);state.voice={ctx,pitch,low,high,band,dest};monitor.srcObject=dest.stream;monitor.muted=true;applyVoice();$('voiceStyle').disabled=false;$('monitor').disabled=false;$('micStatus').textContent='MIC ON';$('enableMic').textContent='Disable microphone';await refreshOutputs();
 }catch(e){console.warn(e);stopMic();$('micStatus').textContent='UNAVAILABLE';}
 finally{$('enableMic').disabled=false;state.voiceBusy=false;}
}
function stopMic(){state.mic?.getTracks().forEach(t=>t.stop());state.mic=null;state.voice?.ctx.close().catch(()=>{});state.voice=null;monitor.pause();monitor.srcObject=null;$('monitor').checked=false;$('monitor').disabled=true;$('micStatus').textContent='MIC OFF';$('enableMic').textContent='Enable microphone';}
$('enableMic').onclick=()=>state.mic?stopMic():enableMic();
$('voiceStyle').onchange=applyVoice;
$('audioOut').onchange=async()=>{try{if(typeof monitor.setSinkId!=='function')throw new Error('Output selection not supported');await monitor.setSinkId($('audioOut').value);$('micStatus').textContent=state.mic?'MIC ON':'MIC OFF';}catch(e){$('micStatus').textContent='OUTPUT NOT AVAILABLE';console.warn(e);}};
$('monitor').onchange=async()=>{monitor.muted=!$('monitor').checked;if($('monitor').checked){try{await monitor.play()}catch(e){$('monitor').checked=false;monitor.muted=true;$('micStatus').textContent='OUTPUT BLOCKED';}}else monitor.pause();};
navigator.mediaDevices?.addEventListener?.('devicechange',()=>refreshOutputs().catch(()=>{}));
navigator.mediaDevices?.enumerateDevices&&refreshOutputs().catch(()=>{});
window.addEventListener('beforeunload',()=>{stopCamera();stopMic();state.look.fabricImage?.close();state.look.backgroundImage?.close();state.bodyDetector?.close();handDetector?.close();});
setPreset('natural');
