import {runServerCase,serverCases} from '../lib/scenarios.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.statusCode=405;return res.end(JSON.stringify({error:'POST_REQUIRED'}))}
 // No caller-supplied save/UID/path is accepted; API can only execute built-in fixtures.
 let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{}
 if(!body||Object.keys(body).length!==1||!serverCases.includes(body.id)){res.statusCode=400;return res.end(JSON.stringify({error:'QA_CASE_NOT_ALLOWED'}))}
 try{res.end(JSON.stringify(await runServerCase(body.id)))}catch(e){res.statusCode=500;res.end(JSON.stringify({id:body.id,status:'FAIL',error:e.message,scope:'fixed-product / isolated Node'}))}
}
