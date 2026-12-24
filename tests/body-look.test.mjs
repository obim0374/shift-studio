import {test} from 'node:test';
import assert from 'node:assert/strict';
import {measureShoulders,bodyFromShoulders,neutralBody,smoothBody} from '../body-motion.mjs';
import {coverRect,drawCover,OUTFITS,loadLookImage} from '../avatar-look.mjs';
import {drawAvatar} from '../avatar-engine.js';
import {neutralMotion} from '../avatar-motion.mjs';
const marks=(x=.5,y=.7,tilt=0,width=.4)=>{
 const m=Array(33);m[11]={x:x+width/2,y:y+tilt/2,visibility:.95};m[12]={x:x-width/2,y:y-tilt/2,visibility:.95};return m;
};
test('shoulder translation, tilt and spread follow a separate tracked body',()=>{
 const baseline=measureShoulders(marks());
 const next=bodyFromShoulders(measureShoulders(marks(.6,.78,.1,.5)),baseline);
 assert.equal(next.tracked,true);assert.ok(next.x<0&&next.y>0&&next.roll<0&&next.spread>1);
 const smooth=smoothBody(neutralBody(),next);
 assert.ok(Math.abs(smooth.x)<Math.abs(next.x));assert.ok(smooth.spread>1);
});
test('missing or low-confidence shoulders do not create phantom motion',()=>{
 const m=marks();m[11].visibility=.2;
 assert.equal(measureShoulders(m),null);
 assert.deepEqual(bodyFromShoulders(null,null),neutralBody());
});
test('cover crop respects aspect ratio and rejects invalid dimensions',()=>{
 assert.deepEqual(coverRect(200,100,0,0,100,100),[-50,0,200,100]);
 assert.equal(coverRect(0,100,0,0,100,100),null);
 const calls=[];drawCover({drawImage:(...a)=>calls.push(a)},{width:100,height:200},0,0,100,100);
 assert.deepEqual(calls[0].slice(1),[0,-50,100,200]);
});
test('invalid uploads fail before decoding',async()=>{
 await assert.rejects(loadLookImage({type:'image/svg+xml',size:100}),/Choose a JPG/);
 await assert.rejects(loadLookImage({type:'image/jpeg',size:9*1024*1024}),/up to 8 MB/);
});
test('avatar renders each outfit and uploaded scenery with permanent disclosure',()=>{
 const pictures=[],labels=[],moves=[];
 const methods=['save','restore','setTransform','fillRect','scale','rotate','beginPath','ellipse','arc','fill','stroke','moveTo','bezierCurveTo','closePath','clip'];
 const ctx=Object.fromEntries(methods.map(k=>[k,()=>{}]));
 ctx.translate=(...a)=>moves.push(a);ctx.drawImage=(...a)=>pictures.push(a);
 ctx.createLinearGradient=ctx.createRadialGradient=()=>({addColorStop(){}});
 ctx.measureText=t=>({width:t.length*8});ctx.fillText=t=>labels.push(t);
 const image={width:640,height:480},fabric={width:400,height:200};
 const body={tracked:true,x:.4,y:.2,roll:.1,spread:1.1};
 for(const outfit of Object.keys(OUTFITS))drawAvatar(ctx,800,600,{...neutralMotion(),tracked:true,jaw:.8,mouth:.8,pucker:.4},'nova',{outfit,background:'photo',backgroundImage:image,fabricImage:fabric},body);
 assert.equal(pictures.length,6);
 assert.deepEqual(labels,['SYNTHETIC AVATAR','SYNTHETIC AVATAR','SYNTHETIC AVATAR']);
 assert.ok(moves.some(([x,y])=>Math.abs(x-425.6)<.001&&Math.abs(y-503)<.001));
});
