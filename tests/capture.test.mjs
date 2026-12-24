import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guidance,setupCapture} from '../capture.mjs';
function face(x){
 const marks=[];
 for(const [i,u,v] of [[1,x,.5],[10,.5,.2],[152,.5,.8],[234,.3,.5],[454,.7,.5]])marks[i]={x:u,y:v};
 return marks;
}
test('mirrored view directions and framing',()=>{
 assert.equal(guidance(face(.5),0),'');
 assert.equal(guidance(face(.58),1),'');
 assert.equal(guidance(face(.42),2),'');
 assert.ok(guidance(face(.42),1));
 assert.ok(guidance(null,0));
 assert.ok(guidance(face(.98),0));
});
test('manual capture, tracking loss, stale frames, retake and clearing',()=>{
 const canvas=()=>({getContext:()=>({drawImage(){},setTransform(){}})});
 const slots=Array.from({length:3},()=>{const c=canvas();return {querySelector:s=>s==='canvas'?c:{},setAttribute(){}}});
 const elements={captureLive:canvas(),takeView:{},captureHint:{},viewCount:{},clearViews:{}};
 const root={open:true,querySelector:s=>elements[s.slice(1)],querySelectorAll:()=>slots};
 const capture=setupCapture({videoWidth:800,videoHeight:600,readyState:4},root);
 const {takeView,viewCount}=elements;
 function settle(x,t=performance.now()){
  for(const delta of [-400,-200,0])capture.frame(face(x),t+delta);
 }
 settle(.5,performance.now()-600);takeView.onclick();assert.equal(viewCount.textContent,'0 / 3');
 capture.frame(null,performance.now());assert.ok(takeView.disabled);
 for(const x of [.5,.58,.42]){settle(x);assert.equal(takeView.disabled,false);takeView.onclick();}
 assert.equal(viewCount.textContent,'3 / 3');assert.ok(takeView.hidden);
 slots[1].onclick();assert.equal(takeView.textContent,'Capture left');assert.ok(takeView.disabled);
 settle(.58);takeView.onclick();assert.equal(viewCount.textContent,'3 / 3');
 assert.ok(slots.every(s=>s.querySelector('canvas').width===800));
 capture.clear();assert.ok(slots.every(s=>s.querySelector('canvas').width===1));
 assert.equal(viewCount.textContent,'0 / 3');
});
