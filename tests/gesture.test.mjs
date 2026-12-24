import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gestureArms,neutralBody,drawGestures} from '../body-motion.mjs';
import {portraitLean} from '../portrait.mjs';
const body={...neutralBody(),tracked:true};
const point=(x,y)=>({x,y,visibility:.98});
function fixture(){
 const m=Array(33);
 m[11]=point(.7,.7);m[12]=point(.3,.7);
 m[15]=point(.75,.45);m[16]=point(.25,.52);
 return m;
}
const hand=p=>Array.from({length:21},(_,i)=>point(p.x,p.y-i*.005));
test('mirrored wrists match hands regardless of detector order',()=>{
 const m=fixture(),arms=gestureArms(m,[hand(m[16]),hand(m[15])],4/3,body);
 assert.equal(arms.length,2);assert.ok(arms[0].wrist[0]<400);
 for(const a of arms){assert.equal(a.points.length,21);assert.deepEqual(a.wrist,a.points[0]);}
 const calls=[];
 const ctx=new Proxy({},{get:(t,k)=>t[k]??((...args)=>calls.push(args))});
 drawGestures(ctx,arms,{skin:'red',shade:'blue',light:'white'},'green',true);
 assert.ok(calls.length>60);assert.ok(calls.flat().every(Number.isFinite));
});
test('tracking releases missing hands and skips low confidence wrists',()=>{
 const m=fixture(),prev=gestureArms(m,[hand(m[15])],4/3,body);
 m[15].visibility=.1;
 const arms=gestureArms(m,[],4/3,body,prev);
 assert.equal(arms.length,1);assert.equal(arms[0].points.length,0);
 assert.deepEqual(gestureArms(undefined,[],4/3,neutralBody(),arms),[]);
});
test('one detected hand cannot be assigned to both crossed wrists',()=>{
 const m=fixture();m[15].x=.52;m[16]=point(.48,.45);
 const arms=gestureArms(m,[hand(m[15])],4/3,body);
 assert.equal(arms.filter(a=>a.points.length).length,1);
});
test('lean ignores jitter and limits extreme movement',()=>{
 assert.equal(portraitLean(.303,.3),0);assert.equal(portraitLean(.4,null),0);
 assert.equal(portraitLean(.6,.3),.14);assert.ok(portraitLean(.24,.3)<0);
});
