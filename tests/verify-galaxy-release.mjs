// Verify deployed assets by reproducing the exact approved artifact from two clean checkouts.
// node tests/verify-galaxy-release.mjs /path/to/galaxy/debug-build/world.cjs /path/to/original/cube/index.html
// Generate world.cjs beforehand using the pinned source's node scripts/build-world.mjs --debug-web.
// Verifier is read-only; it never publishes the debug build or reads any credentials.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
function build(raw,legacy){
 const out={};let s=raw;
 function rep(a,b){const p=s;if(typeof a==='string'&&s.split(a).length!==2)throw Error('anchor '+a);s=s.replace(a,()=>b);if(s===p)throw Error('failed '+a)}
 const start=s.indexOf('const packs=['),end=s.indexOf(';\nfunction getGeneratedSample',start);
 if(start===-1||end===-1)throw Error('missing pack');
 const [pack]=JSON.parse(s.slice(start+12,end));
 let tags='',pieces=[];for(let i=0;i<pack.length;i+=180000){
  const n=pieces.length,basename='sky-3a7fb76-'+n+'.js',id='galaxySky'+n;
  out['galaxy/'+basename]='const '+id+'='+JSON.stringify(pack.slice(i,i+180000))+';\n';pieces.push(id);
  tags+='<script src="./'+basename+'"></script>\n';
 }
 s=s.slice(0,start)+'const packs=['+pieces.join('+')+']'+s.slice(end);
 rep('<script>const engine=',tags+'<script>const engine=');
 rep(/<title>[^<]+<\/title>/,'<title>にゃんキューブ！ 銀河の旅</title><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'; connect-src \'none\'">');
 rep(/<aside class="debug-banner".*?<\/aside>/,'<span id="world-version" hidden></span>');
 s=s.replace(/<nav class="debug-links">.*?<\/nav>/g,'').replace(/<details class="panel generated-picker">.*?<\/details>/,'');
 rep(/<p class="hint">3銀河・12天体.*?<\/p>/,'');
 rep('<div id="world-map">','<div id="world-map"><nav class="galaxy-home" aria-label="ゲームを切り替える"><a href="../">にゃんキューブ！へ</a><a href="/nyan-portal/">ポータルへ</a><span>このブラウザーにのみ自動保存</span></nav>');
 rep('</style>',`.galaxy-home{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:6px 0 12px;font-size:12px;color:#f3dfc8}.galaxy-home a{padding:9px 11px;color:#fff2d0;border-radius:12px;text-decoration:none;background:#493f63;border:1px solid #83739e;font-weight:700}.galaxy-home a:focus-visible{outline:3px solid #ffda75}.galaxy-home span{margin-left:auto}#link-menu,#cosmic-lab,#link-assist,#reset,#route,#route25,#cosmic-next,.system-menu,#generate,#link-export,#link-reset{display:none!important}#link-notice:not(:empty){display:block!important;color:#ffe3d7;background:#502638;padding:10px} </style>`);
 rep(/ \{const q=new URLSearchParams\(location.search\);\s*if\(\['generated'.*?\{/,' {{');
 rep(/const evolution=typeof location.*?\nconst playerView=.*?;/,`const evolution=true,layered=true,worldChoice='generated',isLink=true,isCosmic=true,integration=false,linkFixture=false,playerView=true;`);
 rep(/if\(playerView\)initNoteUI\(\);else if\(isLink\).*$/m,`initNoteUI();startLink();`);
 rep(/\$\('note-dev'\)\.onclick=\(\)=>\{if\(activeBody.*?\};/,'');
 rep('<button id="note-dev">開発者表示へ</button>','');
 rep(/  \$\('link-reset'\)\.onclick=.*$/m,'');
 rep(/  \$\('link-export'\)\.onclick=.*$/m,'');
 rep(/function debugSteps\(count=1\)\{.*$/m,'function debugSteps(){}');
 rep(/\$\('generate'\)\.onclick=start;.*?;\$\('smooth'\)\.onclick=/,"$('smooth').onclick=");
 rep(/\$\('route'\)\.onclick=.*?;\$\('close'\)\.onclick=/,"$('close').onclick=");
 s=s.replace(/^\s*\$\('(?:keyword-test|slide-test|cosmic-next|link-fixture-start|link-finish-piece)'\)\.onclick=.*$/gm,'');
 rep("generatedDefinition=engine.readGeneratedWorld(localStorage,sample.seed,sample.parameters)||sample","generatedDefinition=sample");
 rep("const stored=readGeneratedWorld(storage,def.seed,def.parameters);if(!stored||!same(stored,def))fail('saved immutable question mismatch');definitionStored=true;","/* The immutable definition is bundled and checked by seed, generatorVersion, hash and definitionRef. */");
 rep(/if\(!definitionStored\)\{const definitionKey=.*?definitionStored=true\}const raw=/,"const raw=");
 s=s.replaceAll("nyan-galaxy-generated/v1/","nyan-cube-galaxy-release/v1/");
 if(s.includes("location.search")||s.includes("href=\"?world")||s.includes("localStorage.removeItem("))throw Error('release isolation');
 const marker='<section id="maou-panel"';if(legacy.split(marker).length!==2)throw Error('cube marker');
 out['index.html']=legacy.replace(marker,`<a class="galaxy-gate" href="./galaxy/"><svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="11" fill="#ffbd83"/><ellipse cx="20" cy="20" rx="19" ry="6" transform="rotate(-30 20 20)" stroke="#fff2cc" stroke-width="2"/><path d="M32 1l1.5 4.5L38 7l-4.5 1.5L32 13l-1.5-4.5L26 7l4.5-1.5Z" fill="#fff2cc"/></svg><span>ギャラクシーモード<small>3つの銀河と12の星を探索・端末保存のみ</small></span><b aria-hidden="true">›</b></a>`+marker).replace('</style>',`.galaxy-gate{display:flex;align-items:center;gap:10px;margin:0 0 9px;padding:7px 13px;border-radius:14px;color:#fff1d0;background:linear-gradient(120deg,#433558,#695483);border:1px solid #756088;text-decoration:none;font-weight:800}.galaxy-gate small{display:block;font-size:11px;font-weight:500;color:#ffe3c9}.galaxy-gate b{margin-left:auto;font-size:24px}.galaxy-gate svg{flex:none}</style>`);
 const inert=(...ids)=>'<div hidden inert>'+ids.map(id=>'<span id="'+id+'"></span>').join('')+'</div>';
 s=s.replace(/<details id="note-debug-details".*?<\/details>/,inert('route','route25','cosmic-next','route-note','link-route-log','link-assist'))
   .replace(/<section id="link-menu".*?<\/section>/,inert('link-menu','link-fixture-start'))
   .replace(/<section id="cosmic-lab".*?<\/section>/,inert('cosmic-lab'))
   .replace(/<p class="hint">天体別.*?<\/p>/,'')
   .replace(/<button id="reset">.*?<\/button>/,inert('reset'))
   .replace(/<div class="toolbar" hidden><label>外形.*?<\/div>/,inert('shape','size','seed','generate'))
   .replace(/^\s*\$\('link-(?:prepare|move-test)'\)\.onclick=.*$/gm,'')
   .replace(/<div class="hud">CELESTIAL SHAPE TEST<\/div>/,'<div class="hud" hidden></div>')
   .replace('<p id="generated-error"','<p id="generated-error"')
   .replace('class="system-menu"','class="system-menu" hidden inert');
 rep(/toggle\.onclick=e=>\{[\s\S]*?\n \};/,"// Touch compatibility clicks can be suppressed just after a canvas swipe.\n let axisTap=null,lastTouch=-Infinity;\n function chooseAxis(i){\n  if(i>=0){align(i);return}\n  options.hidden=!options.hidden;toggle.setAttribute('aria-expanded',String(!options.hidden));\n }\n const hitAxis=e=>keys.indexOf(e.target.closest('[data-axis]')?.dataset.axis);\n toggle.addEventListener('pointerdown',e=>{\n  if(e.pointerType==='touch')lastTouch=performance.now();\n  axisTap=e.pointerType==='touch'&&e.isPrimary&&!pointers.size?\n   {id:e.pointerId,x:e.clientX,y:e.clientY,axis:hitAxis(e)}:null;\n });\n toggle.addEventListener('pointercancel',e=>{if(e.pointerType==='touch')lastTouch=performance.now();axisTap=null});\n toggle.addEventListener('pointermove',e=>{\n  if(axisTap&&e.pointerId===axisTap.id&&Math.hypot(axisTap.x-e.clientX,axisTap.y-e.clientY)>12)axisTap=null;\n });\n toggle.addEventListener('pointerup',e=>{\n  if(e.pointerType==='touch')lastTouch=performance.now();\n  const t=axisTap;axisTap=null;\n  if(!t||t.id!==e.pointerId||pointers.size||Math.hypot(t.x-e.clientX,t.y-e.clientY)>12)return;\n  chooseAxis(t.axis);\n });\n toggle.onclick=e=>{\n  if(e.detail>0&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||(!e.pointerType&&performance.now()-lastTouch<650)))return;\n  chooseAxis(hitAxis(e));\n };");
 out["galaxy/index.html"]=s;
 return out;
}
const [rawPath, originalIndex] = process.argv.slice(2);
if (!rawPath || !originalIndex) throw Error('Supply the generated world.cjs and the original Cube index.html.');
const data=readFileSync(rawPath,'utf8').trim();
assert(data.startsWith('module.exports=') && data.endsWith(';'));
const html=JSON.parse(data.slice('module.exports='.length,-1));
const files=build(html,readFileSync(originalIndex,'utf8'));
for(const [name,expected] of Object.entries(files)){
 const actual=readFileSync(new URL('../'+name,import.meta.url),'utf8');
 assert(actual===expected,'Release mismatch: '+name);
 console.log(createHash('sha256').update(actual).digest('hex'),name);
}
