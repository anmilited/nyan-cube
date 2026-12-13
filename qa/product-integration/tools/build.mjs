// Generate a separate QA host from immutable product documents. Script bodies
// and module dependencies stay byte-identical; import maps replace services.
import {readFile,writeFile,mkdir} from 'node:fs/promises';import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8'),write=(p,s)=>writeFile(new URL(p,root),s),pending=[];
const map=JSON.stringify({imports:{'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js':'/vendor/three.module.js','https://anmilited.github.io/nyan-portal/portal-sdk.js':'/adapters/profile.mjs','https://anmilited.github.io/nyan-portal/cloud-save-sdk.js':'/vendor/portal/cloud-save-sdk.js','https://anmilited.github.io/nyan-portal/spectate-sdk.js':'/adapters/spectate.mjs'}});
const hash=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'",scripts=[hash(map)],edits=[];
for(const name of ['index.html','maou-recovery.html']){
 let source=await read('vendor/cube/'+name),n=0;
 source=source.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g,(tag,attrs,body)=>{if(attrs.includes('src='))return tag;const file='qa-extracted-'+name.replace('.html','')+'-'+n+++'.mjs';edits.push({document:name,extracted:file,sha256:createHash('sha256').update(body).digest('hex')});pending.push(write('public/product/'+file,body));return `<script${attrs} src="./${file}"></script>`});
 const header='<link rel="icon" href="/product/assets/nyan-cat.svg"><script src="/vendor/lz-string.js"></script><script src="/adapters/codec.js"></script><script src="/adapters/capabilities.js"></script><script type="importmap">'+map+'</script>';
 source=source.replace('<head>','<head>'+header);
 if(!source.includes(header))source=source.replace(/(<html[^>]*>)/,'$1<head>'+header+'</head>');
 source=source.replaceAll('href="https://anmilited.github.io/nyan-portal/"','href="/"');
 await write('public/product/'+name,source);
}
await Promise.all(pending);
await mkdir(new URL('public/product/assets/assets/',root),{recursive:true});
for(const file of ['nyan-cat.svg','workshop.svg'])await write('public/product/assets/assets/'+file,await read('vendor/cube/assets/'+file));
const csp="default-src 'none'; script-src 'self' "+scripts.join(' ')+"; style-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'self'; frame-ancestors 'self'";
const config={version:2,framework:null,buildCommand:'node tools/build.mjs',outputDirectory:'public',functions:{'api/operation.mjs':{maxDuration:60,includeFiles:'{lib,vendor}/**'}},headers:[{source:'/(.*)',headers:[{key:'Content-Security-Policy',value:csp},{key:'Cache-Control',value:'no-store'},{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}]}]};
await write('vercel.json',JSON.stringify(config,null,2)+'\n');await write('public/host-build.json',JSON.stringify({importMap:JSON.parse(map),extractedScripts:edits,changes:['QA capabilities injected before product scripts','Inline script bodies extracted unchanged','Product portal anchor points to QA host','Import map binds Three and service adapters locally','Local favicon link','Byte-identical aliases for existing CSS assets/assets paths','QA physical storage compression uses pinned lz-string; logical saves unchanged'],productGuardChanged:false},null,2)+'\n');
