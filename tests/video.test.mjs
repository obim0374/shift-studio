import {test} from 'node:test';
import assert from 'node:assert/strict';
import {captions,speechMotion} from '../video-timing.mjs';
test('caption chunks preserve text and finish at the end of the take',()=>{
 const script='This is the opening sentence. Then the presenter starts a longer line with a natural pause.';
 const chunks=captions(script);
 assert.equal(chunks.map(c=>c.line).join(' '),script);
 assert.equal(chunks.at(-1).end,1);
 assert.ok(chunks.every((c,i)=>!i||c.end>chunks[i-1].end));
 assert.deepEqual(captions('   '),[]);
});
test('silence closes the jaw and loud speech remains bounded',()=>{
 assert.equal(speechMotion(1,0).mouth,0);
 assert.ok(speechMotion(1,.12).jaw>0);
 assert.equal(speechMotion(1,1).mouth,.85);
 assert.equal(speechMotion(3.45,0).blinkR,1);
});
