// v207: 지역마다 모든 테마 × (1박·2박) 채우기 점검 — 날마다 명소 수, 같은 테마 비율, 겹침, 하루 블록 수
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({locale:'ko-KR'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/');await p.waitForTimeout(1200);const ids=await p.evaluate(()=>PLACES.filter(d=>d.id!=='dokdo'&&acThemes(d.id).length).map(d=>d.id));
const bad=[];let tot=0,themeHit=0,themeAll=0,cnt={};
for(const n of [1,2])for(const id of ids){const from=id==='seoul'?'busan':'seoul';await p.goto(`http://localhost:8765/?from=${from}&to=${id}&nights=${n}`);await p.waitForTimeout(350);
 const res=await p.evaluate(({id,n})=>{const out=[];const pool=acPool(id);const th0=o=>pool.find(x=>x.ko===o||x.t===o);
  for(const th of acThemes(id)){let days;try{days=rtFromTheme(th);}catch(e){out.push({th,iss:['ERR '+e.message]});continue;}
   const sp=days.map(l=>l.filter(x=>x.k==='s'||x.k==='u'));const all=sp.flat().map(x=>x.ko||x.t);const dup=all.filter((x,i)=>all.indexOf(x)!==i);
   const iss=[];sp.forEach((l,i)=>{if(!l.length&&!days[i].some(x=>x.k==='a'))iss.push(`${i+1}일째명소0`)});if(dup.length)iss.push('겹침:'+[...new Set(dup)].join('|'));
   days.forEach((l,i)=>{if(l.length>11)iss.push(`${i+1}일째블록${l.length}`)});
   let hit=0,allc=0;if(th!=='best'&&th!=='cafe')sp.flat().forEach(x=>{const o=th0(x.ko)||th0(x.t);if(o&&!o.night){allc++;if(o.th.has(th))hit++;}});
   out.push({th,iss,hit,allc,txt:days.map(l=>l.map(x=>x.t).join('/')).join(' || ')});}
  return out;},{id,n});
 res.forEach(r=>{tot++;themeHit+=r.hit||0;themeAll+=r.allc||0;r.iss.forEach(i=>{const k=i.replace(/[:\d].*$/,'').replace(/일째/,'');cnt[k]=(cnt[k]||0)+1});if(r.iss.length)bad.push(`${n}박 ${id} ${r.th} ${r.iss.join(',')} :: ${r.txt}`)});}
console.log('courses',tot,'bad',bad.length,'theme-match',themeAll?Math.round(themeHit/themeAll*100)+'%':'-',cnt);console.log(bad.slice(0,30).join('\n'));console.log('errs',errs.slice(0,5));await b.close()})();
