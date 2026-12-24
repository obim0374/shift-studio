import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motionFromFace, neutralMotion, smoothMotion } from '../avatar-motion.mjs';
import { drawAvatar, AVATARS } from '../avatar-engine.js';

// Minimal fabricated landmark geometry for testing (not someone's face).
const sample=()=>{const m=Array.from({length:478},()=>({x:.5,y:.5}));
  Object.assign(m,{
    1:{x:.5,y:.50},10:{x:.5,y:.27},152:{x:.5,y:.75},234:{x:.31,y:.5},454:{x:.69,y:.5},
    33:{x:.36,y:.4},133:{x:.45,y:.4},362:{x:.55,y:.4},263:{x:.64,y:.4},
    159:{x:.405,y:.39},145:{x:.405,y:.42},386:{x:.595,y:.39},374:{x:.595,y:.42},
    13:{x:.5,y:.58},14:{x:.5,y:.62},61:{x:.43,y:.60},291:{x:.57,y:.60}
  });
  return m;
};
test('missing landmarks yield a neutral untracked avatar',()=>{
 assert.deepEqual(motionFromFace(null),neutralMotion());
 assert.deepEqual(motionFromFace([]),neutralMotion());
});
test('geometry is normalized and expression scores drive motion',()=>{
 const m=motionFromFace(sample(),[
   {categoryName:'jawOpen',score:.8},{categoryName:'eyeBlinkLeft',score:.9},
   {categoryName:'mouthSmileLeft',score:.5},{categoryName:'mouthSmileRight',score:.7},
 ]);
 assert.equal(m.tracked,true);
 assert.ok(Math.abs(m.x)<.001);assert.ok(Math.abs(m.roll)<.001);
 assert.equal(m.mouth,.8);assert.equal(m.blinkL,.9);
 assert.ok(Math.abs(m.smile-.6)<1e-9);
});
test('head translation, roll and mouth motion are bounded',()=>{
 const marks=sample();marks.forEach(p=>p.x+=.1);marks[263].y+=.08;marks[362].y+=.08;
 const m=motionFromFace(marks,[{categoryName:'jawOpen',score:2}]);
 assert.ok(m.x<0);assert.ok(m.roll<0);
 assert.equal(m.mouth,1);
 assert.ok(Object.entries(m).every(([key,val])=>key==='tracked'||Number.isFinite(val)&&Math.abs(val)<=1));
});
test('motion smoothing moves steadily toward the new expression',()=>{
 const next={...neutralMotion(),tracked:true,mouth:1};
 let a=smoothMotion(neutralMotion(),next,.5);
 assert.equal(a.mouth,.5);assert.equal(a.tracked,true);
 a=smoothMotion(a,next,.5);
 assert.equal(a.mouth,.75);
});
test('both synthetic characters render an embedded disclosure',()=>{
 const text=[];
 const methods=['save','restore','setTransform','fillRect','translate','scale','rotate','beginPath','ellipse','arc','fill','stroke','moveTo','bezierCurveTo','closePath','clip'];
 const ctx=Object.fromEntries(methods.map(k=>[k,()=>{}]));
 ctx.createLinearGradient=ctx.createRadialGradient=()=>({addColorStop(){}});
 ctx.measureText=t=>({width:t.length*8});
 ctx.fillText=t=>text.push(t);
 for (const key of Object.keys(AVATARS)) drawAvatar(ctx,960,720,{...neutralMotion(),tracked:true,mouth:.8,smile:.5,blinkL:.9},key);
 assert.deepEqual(text,['SYNTHETIC AVATAR','SYNTHETIC AVATAR']);
});
