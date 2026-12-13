from pathlib import Path
import subprocess,re,json,hashlib
root=Path(__file__).resolve().parents[3];p=Path(__file__).resolve().parents[1];sha='4c9ca3b3ac3aece78f77184653b6684cc86f02bc';portal='b1507fefe8e4cc8dfe1f9aaea6df79350235cd6e';records=[];seen=set()
def source(name):return subprocess.check_output(['git','show',sha+':'+name],cwd=root)
def add(name):
 name=name.split('?')[0]
 if name in seen:return
 data=source(name);seen.add(name);t=p/'vendor/cube'/name;t.parent.mkdir(parents=True,exist_ok=True);t.write_bytes(data)
 records.append({'repo':'cube','sha':sha,'path':name,'vendor':str(t.relative_to(p)),'sha256':hashlib.sha256(data).hexdigest()})
 if name.endswith(('.mjs','.html')):
  for dep in re.findall(r'''['"](\./[^'"\s]+\.(?:mjs|js)(?:\?[^'"\s]*)?)['"]''',data.decode()):add(str(Path(name).parent/dep))
for entry in ['index.html','maou-recovery.html','maou-worker.mjs','practice-worker.mjs','maou-recovery-ui.mjs','maou-recovery-coordinator.mjs']:add(entry)
for path in subprocess.check_output(['git','ls-tree','-r','--name-only',sha,'assets'],cwd=root,text=True).splitlines():add(path)
for r in records:
 if r['path'].endswith('.html'):continue
 dest=p/'public/product'/r['path'];dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes((p/r['vendor']).read_bytes())
for name in ['cloud-save-sdk.js','cloud-save-core.mjs','cloud-rescue-history.mjs']:
 data=subprocess.check_output(['git','show',portal+':'+name],cwd=root.parent/'nyan-portal');t=p/'public/vendor/portal'/name;t.parent.mkdir(parents=True,exist_ok=True);t.write_bytes(data);records.append({'repo':'portal','sha':portal,'path':name,'vendor':str(t.relative_to(p)),'sha256':hashlib.sha256(data).hexdigest()})
fixture=source('tests/fixtures/mcp/generator-1.json');(p/'lib/fixture.json').write_bytes(fixture);(p/'public/fixture.json').write_bytes(fixture)
three=Path('/workspace/.mcp-tools/node_modules/three/build/three.module.js').read_bytes();t=p/'public/vendor/three.module.js';t.parent.mkdir(parents=True,exist_ok=True);t.write_bytes(three)
(p/'public/manifest.json').write_text(json.dumps({'build':'mcp-product-integration-qa-v1','cube':sha,'portal':portal,'safariQA':'2349fe47cc12d39c15d2eb9100e478a514672299','files':records,'fixtureSHA256':hashlib.sha256(fixture).hexdigest(),'three':{'version':'0.160.1','sha256':hashlib.sha256(three).hexdigest()},'qaPhysicalCodec':{'name':'lz-string','version':'1.5.0','sha256':hashlib.sha256((p/'public/vendor/lz-string.js').read_bytes()).hexdigest(),'license':'MIT','scope':'QA physical storage only; product logical saves unchanged'}},indent=2)+'\n');print(len(records),'pinned files copied')
