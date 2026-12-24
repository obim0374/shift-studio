const views=['Front','Left','Right'];
export function guidance(marks,index){
 const points=[1,10,152,234,454].map(i=>marks?.[i]);
 if(!points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return 'Keep your face in view.';
 if(points.some(p=>p.x<.04||p.x>.96||p.y<.08||p.y>.94))return 'Move back and center your face.';
 const [nose,,,a,b]=points,width=Math.abs(a.x-b.x);
 if(width<.17)return 'Move closer to the camera.';
 const turn=((a.x+b.x)/2-nose.x)/width;
 if(Math.abs(turn)>.37)return 'Turn slightly back toward the camera.';
 if(index===0)return Math.abs(turn)<=.065?'':'Look straight ahead.';
 if(index===1)return turn<-.105?'':'Turn toward the left edge of the preview.';
 return turn>.105?'':'Turn toward the right edge of the preview.';
}

export function setupCapture(camera,root){
 const get=id=>root.querySelector('#'+id);
 const slots=[...root.querySelectorAll('[data-shot]')];
 const live=get('captureLive'),button=get('takeView'),message=get('captureHint');
 const saved=new Set();
 let index=0,stable=null,last=-Infinity;
 function hint(s){if(message.textContent!==s)message.textContent=s;}
 function invalidate(s){
  stable=null;last=-Infinity;button.disabled=true;hint(s);
 }
 function wipe(canvas){canvas.width=1;canvas.height=1;}
 function select(i){
  index=i;invalidate(i<0?'Review all three views. Select any photo to retake it.':'Start the camera and wait for tracking.');
  slots.forEach((slot,j)=>{
   slot.disabled=!saved.has(j);
   slot.setAttribute('aria-pressed',String(i===j));
   slot.querySelector('span').textContent=(saved.has(j)?'Retake ':'')+views[j];
  });
  button.hidden=live.hidden=i<0;
  button.textContent=i<0?'Done':'Capture '+views[i].toLowerCase();
  get('viewCount').textContent=saved.size+' / 3';
  get('clearViews').disabled=!saved.size;
 }
 function clear(){
  saved.clear();slots.forEach(slot=>wipe(slot.querySelector('canvas')));wipe(live);select(0);
 }
 function frame(marks,now){
  if(!root.open||index<0)return;
  if(!marks||camera.readyState<2){wipe(live);invalidate('Waiting for a face in the camera.');return;}
  if(live.width!==camera.videoWidth||live.height!==camera.videoHeight){
   live.width=camera.videoWidth;live.height=camera.videoHeight;
  }
  const ctx=live.getContext('2d');
  ctx.setTransform(-1,0,0,1,live.width,0);ctx.drawImage(camera,0,0);
  const issue=guidance(marks,index);
  if(issue){invalidate(issue);return;}
  if(now-last>250||stable===null)stable=now;
  last=now;button.disabled=now-stable<350;
  hint(button.disabled?'Hold still for a moment.':'Ready. Click to capture the '+views[index].toLowerCase()+' view.');
 }
 button.onclick=()=>{
  if(!root.open||index<0||button.disabled||performance.now()-last>250||camera.readyState<2)return;
  const target=slots[index].querySelector('canvas');
  target.width=live.width;target.height=live.height;target.getContext('2d').drawImage(live,0,0);
  saved.add(index);select(views.findIndex((_,i)=>!saved.has(i)));
 };
 slots.forEach((slot,i)=>slot.onclick=()=>{if(saved.has(i))select(i);});
 get('clearViews').onclick=clear;
 root.ontoggle=()=>{if(!root.open){wipe(live);invalidate(index<0?'Select a photo to retake it.':'Start the camera and wait for tracking.');}};
 clear();
 return {frame,clear};
}
