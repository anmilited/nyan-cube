import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';import handler from './api/operation.mjs';
const root=new URL('./public/',import.meta.url).pathname;
export async function serve(port=0){const config=JSON.parse(await readFile(new URL('./vercel.json',import.meta.url))),server=createServer(async(req,res)=>{
 for(const h of config.headers[0].headers)res.setHeader(h.key,h.value);
 try{const u=new URL(req.url,'http://localhost');if(u.pathname==='/api/operation'){const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>3500000){res.statusCode=413;return res.end('QA size limit')}chunks.push(c)}req.body=Buffer.concat(chunks).toString('utf8');return handler(req,res)}
 if(req.method!=='GET'&&req.method!=='HEAD'){res.statusCode=405;return res.end()}
 const rel=u.pathname==='/'?'/index.html':u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname,path=resolve(root,'.'+decodeURIComponent(rel));if(!path.startsWith(root)||path.slice(root.length).split('/').some(p=>p.startsWith('.')))throw Error('PATH');
 const bytes=await readFile(path);res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'})[extname(path)]??'application/octet-stream');res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.statusCode=404;res.end('Not available in isolated QA')}});await new Promise(r=>server.listen(port,'127.0.0.1',r));return {server,origin:'http://127.0.0.1:'+server.address().port}}
if(process.argv[1]===new URL(import.meta.url).pathname){const {origin}=await serve(Number(process.env.PORT??3016));console.log(origin)}
