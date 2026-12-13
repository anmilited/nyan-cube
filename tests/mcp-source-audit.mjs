import {execFileSync} from 'node:child_process';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const base='b94913772f364b9002e137f23a4293bf20ff6ee5';
const files=['maou.mjs','maou-worker.mjs','miracle-paw.mjs','generation-version.mjs','puzzle.mjs','practice.mjs','practice-worker.mjs','picross-generation-v2.mjs','picross-view.mjs','maou-watch.html','assets/maou.css'];
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();const results=[];
for(const file of files){const original=git('rev-parse',base+':'+file),now=git('hash-object',file);assert.equal(now,original,file);results.push({file,blob:original,unchanged:true})}
const fixtures=[1,2].map(g=>JSON.parse(readFileSync(new URL('./fixtures/mcp/generator-'+g+'.json',import.meta.url))));for(const f of fixtures)for(const k of ['fresh','mid','clear','clearWithPaw']){assert.equal(f[k].uid,'mcp-synthetic-owner');assert.equal(f[k].resultId,'mcp-synthetic-run-'+f.generator);assert.equal(f[k].seed,'MCPTEST'+f.generator)}
assert.equal(git('branch','--show-current'),'development/maou-clear-protection');
const report={test:'T22',base,engineFiles:results,syntheticFixturesOnly:true,fixtureHashes:[1,2].map(g=>({generator:g,sha256:createHash('sha256').update(readFileSync(new URL('./fixtures/mcp/generator-'+g+'.json',import.meta.url))).digest('hex')}))};
writeFileSync(new URL('./results/mcp-source-audit.json',import.meta.url),JSON.stringify(report,null,2));console.log('PASS T22: '+files.length+' original engine/worker/view blobs and synthetic fixture provenance');
