import {test} from 'node:test';
import assert from 'node:assert/strict';
import {portraitRig} from '../portrait.mjs';
const image={naturalWidth:1000,naturalHeight:2000};
test('portrait landmarks use pixel distances even on vertical images',()=>{
 const m=Array.from({length:478},()=>({x:.5,y:.5}));
 for(const [a,b,center,width] of [[234,454,.5,.5],[33,133,.4,.1],[362,263,.6,.1],[61,291,.5,.18]]){
  m[a].x=center-width/2;m[b].x=center+width/2;
 }
 const rig=portraitRig(image,m);
 assert.deepEqual(rig.frame,[.5,.5,.5,.25]);
 assert.ok(Math.abs(rig.lips[2]-.18)<1e-6);
 assert.ok(rig.left[0]<0&&rig.right[0]>0);
});
test('invalid portrait geometry fails before rendering',()=>{
 assert.throws(()=>portraitRig(image,[]),/portrait/);
});
