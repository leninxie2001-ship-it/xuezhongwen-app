// words not in list / later than stage: node check.mjs level
import { readFileSync } from 'node:fs';
const L=+process.argv[2], DIR=process.argv[3]??'teach'; const lv=new Map(),un=new Map(); 
for(let n=1;n<=7;n++){let u=-1,k=0;const ls=readFileSync(`content/hsk${n}.txt`,'utf8').split('\n').map(x=>x.trim()).filter(Boolean);const named=ls[0][0]==='#';
 ls.forEach((l,i)=>{if(l[0]==='#'){u++;return;}const w=l.split('|')[0];if(!named&&(u<0||(k===10&&ls.length-i>=4))){u++;k=0;}k++;lv.set(w,n);un.set(w,u);});globalThis['u'+n]=u+1;}
const T=readFileSync('src/lib/teach.ts','utf8');const NAMES=new Set([...T.matchAll(/(?:NAMES|EXTRA): Record[^{]*\{([^}]*)\}/g)].flatMap(m=>m[1].match(/[\u4e00-\u9fff]+/g)));
const M='。，？！、：…“”；《》'; let end=0; const bad={},late=[];let st=0;const seen=new Map();
for(const l of readFileSync(`content/${DIR}/hsk${L}.txt`,'utf8').split('\n')){
 const k=l[0]; if(k==='='){const n=+l.split(' ')[1].split('|')[0];end+=n;st++;}
 if(!'eoABf-'.includes(k)||!k)continue; const p=l.slice(2).split('|'); let s=p[0]; if(k==='f')s=s+' '+p[1].split(';').join(' ');
 for(const w of s.split(/[ /]+/)){ if(!w||w==='____'||[...w].every(c=>M.includes(c))||NAMES.has(w))continue;
  if(!lv.has(w))(bad['NEW '+w]??=[]).push(l.slice(0,40)); else if(lv.get(w)>L)(bad[`L${lv.get(w)} ${w}`]??=[]).push(l.slice(0,40));
  else if(lv.get(w)===L&&un.get(w)>=end)late.push(`s${st} ${w}`);}
 if(k!=='f'&&p.length!==3)console.log('FIELDS',l); 
 if('eoAB-'.includes(k)){const t=p[0];if(/[^ ][，。？！、：；]|[，。？！、：；][^ ]/.test(t))console.log('SPACING',t); if(seen.has(t)&&k==='e')console.log('DUP',t);seen.set(t,1);}
 if(k==='f'){const o=p[1].split(';');if(o.length!==3||new Set(o).size!==3)console.log('OPTS',l);}
}
console.log('lessons',end,'of',globalThis['u'+L]);for(const[k,v]of Object.entries(bad))console.log(k,'::',v.join(' ## '));console.log('LATE',[...new Set(late)].join(', '));
