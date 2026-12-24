import {drawAvatar} from './avatar-engine.js';
import {preparePortrait} from './portrait.mjs';
import {getPortrait} from './reference-image.js';
import {neutralBody} from './body-motion.mjs';
import {captions,speechMotion} from './video-timing.mjs';
const $=id=>document.getElementById(id);
const canvas=$('screen'),ctx=canvas.getContext('2d'),result=$('result');
const takes=new Map();
let portrait=null,url=null,abort=null;
const notice=s=>$('notice').textContent=s;
function resetResult(){
 result.pause();result.removeAttribute('src');result.hidden=true;
 canvas.hidden=false;$('download').hidden=true;
 if(url)URL.revokeObjectURL(url);url=null;
}
function draw(time=0,volume=0,line=''){
 const motion=speechMotion(time,volume),w=canvas.width,h=canvas.height;
 if($('presenter').value==='portrait'){
  if(portrait)portrait.draw(ctx,motion,neutralBody());
  else{
   ctx.fillStyle='#17181e';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#ddd';ctx.font='28px system-ui';ctx.textAlign='center';
   ctx.fillText('Choose a portrait and check the face',w/2,h/2,w*.92);
  }
 }else drawAvatar(ctx,w,h,motion,$('presenter').value);
 if(line&&$('subs').checked){
  ctx.save();ctx.textAlign='center';ctx.font='bold 36px system-ui';
  const width=Math.min(ctx.measureText(line).width,w*.87);
  ctx.fillStyle='#0c0d12ed';ctx.fillRect((w-width)/2-18,h*.81-42,width+36,62);
  ctx.fillStyle='white';ctx.fillText(line,w/2,h*.81,w*.87);ctx.restore();
 }
}
function update(){
 resetResult();
 const vertical=$('format').value==='vertical';
 canvas.width=vertical?720:1280;canvas.height=vertical?1280:720;
 $('photoControls').hidden=$('presenter').value!=='portrait';
 $('take').textContent=takes.get($('voice').value)?.name||'No take imported for this voice.';
 draw();
}
$('audioFile').onchange=()=>{
 const file=$('audioFile').files[0];
 if(file)takes.set($('voice').value,file);
 update();
};
$('voice').onchange=()=>{$('audioFile').value='';update();};
for(const id of ['presenter','format','subs'])$(id).onchange=update;
$('script').oninput=()=>{if(url)update();};
window.addEventListener('portraitready',()=>{
 const source=getPortrait();
 try{portrait=preparePortrait(source.image,source.marks);update();}
 catch(e){notice(e.message);}
});
window.addEventListener('portraitclear',()=>{portrait?.close();portrait=null;update();});
function busy(on){
 $('settings').disabled=on;
 $('previewBtn').disabled=$('exportBtn').disabled=on;
 $('cancel').hidden=$('progress').hidden=!on;
 $('progress').value=0;
}
async function run(exporting){
 const file=takes.get($('voice').value);
 const lines=captions($('script').value);
 if(!lines.length)return notice('Paste the script that matches this recording.');
 if(!file)return notice('Import the narration for the selected voice first.');
 if($('presenter').value==='portrait'&&!portrait)return notice('Choose an authorized portrait and check its face.');
 if(exporting&&(!window.MediaRecorder||!canvas.captureStream))return notice('Use Chrome with video recording support.');
 resetResult();busy(true);notice('Reading narration…');
 let audio,source,stream,rec,frame,cancelled=false;
 abort=()=>{cancelled=true;if(source)try{source.stop();}catch{}};
 try{
  audio=new AudioContext();await audio.resume();
  const buffer=await audio.decodeAudioData(await file.arrayBuffer());
  if(cancelled)return;
  source=audio.createBufferSource();source.buffer=buffer;
  const meter=audio.createAnalyser();meter.fftSize=2048;
  const samples=new Float32Array(meter.fftSize);
  source.connect(meter);meter.connect(audio.destination);
  const parts=[];
  let recorded;
  if(exporting){
   const dest=audio.createMediaStreamDestination();meter.connect(dest);
   stream=canvas.captureStream(30);stream.addTrack(dest.stream.getAudioTracks()[0]);
   const mimeType=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
   if(!mimeType)throw Error('No compatible video encoder. Try Chrome.');
   rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4000000});
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
   recorded=new Promise(resolve=>{rec.onstop=resolve;});
   rec.onerror=()=>{abort();notice('Video encoder stopped. Try a shorter recording.');};
   rec.start(1000);
  }
  notice(exporting?'Recording in real time. Keep this tab visible.':'Previewing narration…');
  const start=audio.currentTime;
  const done=new Promise(resolve=>{source.onended=resolve;});
  function tick(){
   const t=audio.currentTime-start,ratio=Math.min(1,t/buffer.duration);
   meter.getFloatTimeDomainData(samples);
   let sum=0;for(const s of samples)sum+=s*s;
   draw(t,Math.sqrt(sum/samples.length),(lines.find(c=>c.end>=ratio)||lines.at(-1)).line);
   $('progress').value=ratio;
   frame=requestAnimationFrame(tick);
  }
  source.start();tick();await done;cancelAnimationFrame(frame);
  if(rec){
   if(rec.state!=='inactive')rec.stop();
   await recorded;
   if(!cancelled){
    if(!parts.length)throw Error('No video data was recorded.');
    const type=rec.mimeType||parts[0].type;
    url=URL.createObjectURL(new Blob(parts,{type}));
    result.src=url;result.hidden=false;canvas.hidden=true;
    $('download').href=url;$('download').download='shift-'+$('voice').value+(type.includes('mp4')?'.mp4':'.webm');
    $('download').hidden=false;notice('Review your video before downloading.');
   }
  }else if(!cancelled)notice('Preview complete. Generate video to save a copy.');
 }catch(e){notice(e.message||'Unable to process this take. Try a WAV or MP3 file.');}
 finally{
  cancelAnimationFrame(frame);
  if(rec&&rec.state!=='inactive')rec.stop();
  stream?.getTracks().forEach(t=>t.stop());
  if(audio)await audio.close().catch(()=>{});
  if(cancelled){notice('Stopped. Keep this page visible during playback.');draw();}
  abort=null;busy(false);
 }
}
$('previewBtn').onclick=()=>run(false);
$('exportBtn').onclick=()=>run(true);
$('cancel').onclick=()=>abort?.();
document.addEventListener('visibilitychange',()=>{if(document.hidden)abort?.();});
window.addEventListener('pagehide',()=>{abort?.();takes.clear();resetResult();});
update();
