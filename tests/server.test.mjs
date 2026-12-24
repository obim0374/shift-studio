import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// Exercise the request handler without opening a network port.
test('server serves all avatar modules and rejects unknown paths',async t=>{
 let handle;
 const stub=t.mock.method(http,'createServer',fn=>{handle=fn;return{listen(){}};});
 try{
  await import('../server.mjs');
  const request=async url=>{
    let status,headers,data;
    await handle({url},{writeHead(s,h){status=s;headers=h;},end(b){data=b;}});
    return {status,headers,data};
  };
  for(const file of ['index.html','app.js','avatar-engine.js','avatar-motion.mjs','body-motion.mjs','avatar-look.mjs','portrait.mjs','capture.mjs','video.html','video.js','video-timing.mjs','style.css']){
    const r=await request('/'+file);
    assert.equal(r.status,200,file);
    assert.ok(r.data.length>0);
    if(file.endsWith('.mjs')||file.endsWith('.js'))assert.match(r.headers['Content-Type'],/javascript/);
  }
  assert.equal((await request('/package.json')).status,404);
 }finally{stub.mock.restore();}
});
