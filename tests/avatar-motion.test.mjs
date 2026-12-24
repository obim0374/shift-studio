import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measurePitch, motionFromFace, neutralMotion, smoothMotion } from '../avatar-motion.mjs';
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
test('pitch is centered against the current neutral pose and distinguishes nods',()=>{
 const marks=sample();
 marks[10].z=.02; marks[152].z=.08;
 const neutral=measurePitch(marks,4/3);
 assert.ok(Number.isFinite(neutral));
 assert.equal(motionFromFace(marks,[],4/3,neutral).pitch,0);
 marks[10].z=-.12; marks[152].z=.20;
 assert.ok(motionFromFace(marks,[],4/3,neutral).pitch>.35);
 marks[10].z=.20; marks[152].z=-.12;
 assert.ok(motionFromFace(marks,[],4/3,neutral).pitch<-.35);
 marks[10].z=-20; marks[152].z=20;
 assert.equal(motionFromFace(marks,[],4/3,neutral).pitch,.85);
});
test('pitch handles unavailable depth and degenerate geometry without jumping',()=>{
 const marks=sample();
 assert.equal(measurePitch(marks),null);
 assert.equal(motionFromFace(marks).pitch,0);
 marks[10].z=0; marks[152].z=.1; marks[152].y=marks[10].y;
 assert.equal(measurePitch(marks),null);
});
test('pitch smoothing is responsive while still honoring zero and full blends',()=>{
 const next={...neutralMotion(),tracked:true,pitch:.6};
 assert.equal(smoothMotion(neutralMotion(),next,0).pitch,0);
 assert.equal(smoothMotion(neutralMotion(),next,1).pitch,.6);
 const mid=smoothMotion(neutralMotion(),next,.45).pitch;
 assert.ok(mid>.6*.45&&mid<.6);
});
test('motion smoothing moves steadily toward the new expression',()=>{
 const next={...neutralMotion(),tracked:true,mouth:1};
 let a=smoothMotion(neutralMotion(),next,.5);
 assert.equal(a.mouth,.75);assert.equal(a.tracked,true);
 a=smoothMotion(a,next,.5);
 assert.equal(a.mouth,.9375);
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

test('a nod lowers the drawn head and shifts face features compared with looking up',()=>{
 const renderTransforms=pitch=>{
   const translates=[], scales=[];
   const methods=['save','restore','setTransform','fillRect','rotate','beginPath','ellipse','arc','fill','stroke','moveTo','bezierCurveTo','closePath','clip','fillText'];
   const ctx=Object.fromEntries(methods.map(k=>[k,()=>{}]));
   ctx.translate=(...args)=>translates.push(args);
   ctx.scale=(...args)=>scales.push(args);
   ctx.createLinearGradient=ctx.createRadialGradient=()=>({addColorStop(){}});
   ctx.measureText=t=>({width:t.length*8});
   drawAvatar(ctx,960,720,{...neutralMotion(),tracked:true,pitch},'sol');
   return {translates,scales};
 };
 const down=renderTransforms(.5), up=renderTransforms(-.5), straight=renderTransforms(0);
 // After positioning the canvas and torso, translate the head, then face.
 assert.ok(down.translates.at(-3)[1]>straight.translates.at(-3)[1]);
 assert.ok(up.translates.at(-3)[1]<straight.translates.at(-3)[1]);
 assert.ok(down.translates.at(-1)[1]>up.translates.at(-1)[1]);
 assert.ok(down.scales.at(-1)[1]<straight.scales.at(-1)[1]);
});

test('jaw motion, lip closure, rounding and independent smile corners are distinct',()=>{
 const m=motionFromFace(sample(),[
   {categoryName:'jawOpen',score:.9},
   {categoryName:'mouthClose',score:.95},
   {categoryName:'mouthFunnel',score:.8},
   {categoryName:'mouthStretchLeft',score:.4},
   {categoryName:'mouthSmileRight',score:.7},
   {categoryName:'mouthSmileLeft',score:.1},
   {categoryName:'jawLeft',score:.5}
 ]);
 assert.equal(m.jaw,.9);
 assert.ok(m.mouth<.15);
 assert.equal(m.pucker,.8);
 assert.equal(m.stretch,.4);
 assert.equal(m.smileL,.7);assert.equal(m.smileR,.1);
 assert.equal(m.jawX,.5);
});
