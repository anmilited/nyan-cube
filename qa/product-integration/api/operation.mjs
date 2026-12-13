import {operate,validateInput} from '../lib/operation.mjs';
export default async function handler(req,res){
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.statusCode=405;return res.end(JSON.stringify({error:'POST_REQUIRED'}))}
 let body;try{if(typeof req.body==='string'&&Buffer.byteLength(req.body)>3500000)throw Error('QA_SIZE_LIMIT');body=typeof req.body==='string'?JSON.parse(req.body):req.body;validateInput(body)}catch(e){res.statusCode=400;return res.end(JSON.stringify({status:'FAIL',error:e.message}))}
 try{res.end(JSON.stringify(await operate(body)))}catch(e){res.statusCode=409;res.end(JSON.stringify({status:'FAIL',error:e.message,scope:'isolated synthetic only'}))}
}
