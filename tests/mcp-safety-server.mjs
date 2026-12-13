// Loopback-only development server. Real SDK auth and every external connection are disabled.
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';
export const cubeRoot=resolve(new URL('..',import.meta.url).pathname);
export async function safetyServer({port=0,inject=false}={}){
 const portal=process.env.MCP_PORTAL_ROOT??resolve(cubeRoot,'../nyan-portal');
 const fixture=JSON.parse(await readFile(resolve(cubeRoot,'tests/fixtures/mcp/generator-1.json'),'utf8'));
 const profile=`export async function getPortalSession(){if(!globalThis.__mcpSession)throw Error('SYNTHETIC_SESSION_REQUIRED');return globalThis.__mcpSession}export async function getPortalPlayer(){return {uid:globalThis.__mcpSession?.auth.currentUser?.uid??globalThis.__NYAN_MCP_MOCK__?.uid??'mcp-synthetic-owner',nickname:'模擬プレイヤー'}}export function assertPortalOwner(uid){if((globalThis.__mcpSession?.auth.currentUser?.uid??globalThis.__NYAN_MCP_MOCK__?.uid??'mcp-synthetic-owner')!==uid)throw Error('AUTH_CHANGED')}export const newResultId=()=>crypto.randomUUID();export const submitResult=async()=>{throw Error('SYNTHETIC_NO_RANKING')};`;
 const server=createServer(async(req,res)=>{try{
  const url=new URL(req.url,'http://localhost'),path=url.pathname;
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'");
  res.setHeader('Cache-Control','no-store');let body,type;
  if(path==='/__safety.html'){body='<meta charset="utf-8"><title>MCP synthetic safety harness</title><p>隔離された模擬通信試験</p>';type='text/html'}
  else if(path==='/__portal/portal-sdk.js'){body=profile;type='text/javascript'}
  else if(path==='/__three.js'){body=await readFile(process.env.MCP_THREE??'/workspace/.mcp-tools/node_modules/three/build/three.module.js');type='text/javascript'}
  else{const base=path.startsWith('/__portal/')?portal:cubeRoot,rel=path.startsWith('/__portal/')?path.slice('/__portal'.length):path==='/'?'/maou-recovery.html':path,file=resolve(base,'.'+rel);
   if(!file.startsWith(base+'/')||rel.split('/').some(p=>p.startsWith('.'))||!['.mjs','.js','.json','.html','.css','.svg'].includes(extname(file)))throw Error('PATH');
   body=await readFile(file);type=({'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'})[extname(file)];
   if(file.endsWith('/index.html'))body=body.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js','./__three.js').replaceAll('https://anmilited.github.io/nyan-portal/portal-sdk.js','./__portal/portal-sdk.js');
   if(inject&&file.endsWith('/maou-recovery.html')){const payload=JSON.stringify(fixture).replaceAll('<','\\u003c');body=body.toString().replace('<main>',`<script>const fixture=${payload};const uid='mcp-synthetic-owner',key='nyan-cube-v01-maou';const old=localStorage.getItem(key);if(old&&JSON.parse(old)?.uid!==uid)throw Error('この保存は模擬データではありません。試験を停止してください。');if(!localStorage.getItem('nyan-mcp-safari-fixture')){localStorage.setItem(key,JSON.stringify(fixture.mid));localStorage.setItem('nyan-advanced-v1:cube:'+uid+':maou',JSON.stringify({data:{[key]:JSON.stringify(fixture.mid)},dirty:true,token:'[1,"mcp-safari-base",null]',stamp:'mcp-safari-before',barriers:[]}));localStorage.setItem('nyan-mcp-safari-fixture','1')}globalThis.__NYAN_MCP_MOCK__={uid,remote:{status:'checked',pending:false,record:{revision:1,operationId:'mcp-safari-base',schemaVersion:1,status:'active',payload:JSON.stringify({[key]:JSON.stringify(fixture.clear)})}}};</script><main><p>ANN隔離試験：模擬データ専用・外部通信禁止</p>`)}
  }res.setHeader('Content-Type',type);res.end(body);
 }catch{res.writeHead(404);res.end('Not available in the isolated harness')}});
 await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));return {server,origin:'http://127.0.0.1:'+server.address().port};
}
