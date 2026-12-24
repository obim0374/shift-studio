import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');const requested=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));if(!['index.html','app.js','pitch.js','style.css','output.html','reference-image.js','reference-validation.mjs','avatar-engine.js','avatar-motion.mjs','body-motion.mjs','avatar-look.mjs','portrait.mjs','capture.mjs','video.html','video.js','video-timing.mjs'].includes(requested)){res.writeHead(404);return res.end('Not found');}
const contents=await readFile(path.join(root,requested));res.writeHead(200,{'Content-Type':types[path.extname(requested)],'Cache-Control':'no-store','Permissions-Policy':'camera=(self), microphone=(self), speaker-selection=(self)'});res.end(contents);}catch(e){res.writeHead(500);res.end('Unable to load file');}});
const port=Number(process.env.PORT||8765);server.listen(port,'127.0.0.1',()=>console.log('Shift Studio: http://127.0.0.1:'+port));
