// Exact polygon coordinates from fixed e7f44163 p1/map.mjs, mapped to Phase 5 catalog IDs.
// Never alters the original castle plate. Both approved front and plan crop the same asset.
const ORDER=['moat','wall_n','east','wall_s','wall_w','gate','tower_e','west','workshop','chapel','barracks','library','inner','keep','under_water','under_engine'];
export const FRONT=[
 '5,448 90,459 251,710 1068,709 1208,428 1233,452 1127,764 766,803 186,793',
 '222,202 1089,206 1103,303 240,293',
 '1062,323 1181,345 1220,392 1118,683 1048,685 1034,567 1122,442',
 '211,547 1110,549 1115,705 222,707',
 '42,367 210,306 249,426 179,437 280,594 237,673 44,426',
 '469,486 560,431 633,473 728,429 835,529 832,769 469,769',
 '1092,175 1140,104 1186,177 1182,387 1095,387',
 '94,220 181,118 242,201 248,386 98,390',
 '252,440 331,364 454,429 445,530 237,556',
 '928,415 981,243 1048,269 1081,427',
 '242,306 380,274 384,378 253,404',
 '807,393 931,390 1040,492 994,565 804,563',
 '380,258 932,262 884,384 726,421 485,385 374,343',
 '473,282 489,135 558,87 618,12 737,11 861,182 869,302 675,361',
 '212,798 475,783 450,853 237,859',
 '469,797 860,789 818,881 548,929'];
export const SKY=[
 '1269,518 1656,518 1656,908 1269,908',
 '1289,508 1642,509 1645,543 1289,544',
 '1614,524 1644,524 1644,857 1614,857',
 '1290,832 1643,832 1643,868 1290,868',
 '1283,523 1318,523 1318,850 1283,850',
 '1424,824 1499,824 1499,917 1424,917',
 '1607,507 1651,507 1651,550 1607,550',
 '1280,507 1324,507 1324,550 1280,550',
 '1324,748 1420,748 1420,827 1324,827',
 '1505,749 1601,749 1601,826 1505,826',
 '1324,553 1393,553 1393,741 1324,741',
 '1531,551 1601,551 1601,740 1531,740',
 '1393,543 1530,543 1550,661 1479,706 1376,657',
 '1416,540 1507,540 1519,637 1411,637',
 '1324,697 1391,697 1391,720 1324,720',
 '1434,682 1491,682 1491,748 1434,748'];
export const MAP_ORDER=ORDER.slice();
export function setupMap(doc,regions,enter){
 const art=doc.getElementById('castle-map'),grid=doc.getElementById('map-grid'),layer=doc.getElementById('map-zones'),toggle=doc.getElementById('map-mode'),map=new Map(regions.map(r=>[r.id,r]));let sky=false;
 if(ORDER.some(k=>!map.has(k))||map.size!==16)throw Error('城の区域一覧不一致');
 const make=type=>doc.createElement(type);const span=(type,text)=>{const e=make(type);e.textContent=text;return e};
 const cards=new Map;for(const [i,id]of ORDER.entries()){
  const r=map.get(id),b=make('button');b.className='area-card';b.type='button';b.dataset.enter=id;
  b.append(span('span','AREA '+String(i+1).padStart(2,'0')+' · '+r.code),span('strong',r.name));
  const p=span('small','');p.id=id+'-progress';b.append(p,span('em','探索する ›'));b.onclick=()=>enter(id);grid.append(b);cards.set(id,{b,p})
 }
 function render(){
  art.setAttribute('viewBox',sky?'1254 479 410 441':'0 0 1239 941');art.setAttribute('aria-label',sky?'魔王城 正式上空設計図':'魔王城 正式全景');toggle.textContent=sky?'城の全景':'上空設計図';toggle.setAttribute('aria-pressed',String(sky));layer.replaceChildren();
  for(const [i,points]of (sky?SKY:FRONT).entries()){const id=ORDER[i],r=map.get(id),p=doc.createElementNS('http://www.w3.org/2000/svg','polygon');p.setAttribute('points',points);p.setAttribute('class','map-zone');p.setAttribute('role','button');p.setAttribute('tabindex','0');p.setAttribute('aria-label',r.name);p.dataset.area=id;p.onclick=()=>enter(id);p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();enter(id)}};layer.append(p)}
 }
 toggle.onclick=()=>{sky=!sky;render()};render();return {cards,render}
}
