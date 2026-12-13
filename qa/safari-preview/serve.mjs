import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';import handler from './api/check.mjs';
const root=new URL('./public/',import.meta.url).pathname,config=JSON.parse(await readFile(new URL('./vercel.json',import.meta.url)));
export async function serve(port=0){const server=createServer(async(req,res)=>{
 for(const h of config.headers[0].headers)res.setHeader(h.key,h.value);
 try{const url=new URL(req.url,'http://localhost');if(url.pathname==='/api/check'){
  let raw='';for await(const c of req){raw+=c;if(raw.length>2048){res.statusCode=413;return res.end('QA request too large')}}req.body=raw;return await handler(req,res);
 }if(req.method!=='GET'&&req.method!=='HEAD'){res.statusCode=405;return res.end()}
 const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!path.startsWith(root)||path.slice(root.length).split('/').some(x=>x.startsWith('.')))throw Error('PATH');
 const body=await readFile(path);res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json'})[extname(path)]??'application/octet-stream');res.end(req.method==='HEAD'?undefined:body);
 }catch{res.statusCode=404;res.end('Not available in isolated QA')}
 });await new Promise(r=>server.listen(port,'127.0.0.1',r));return {server,origin:'http://127.0.0.1:'+server.address().port}}
if(process.argv[1]===new URL(import.meta.url).pathname){const {origin}=await serve(Number(process.env.PORT??3015));console.log(origin)}
