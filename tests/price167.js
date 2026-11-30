// v167 가격 표기 점검: 한국어 직접/쉽게 화면에서 보이는 금액 표기 종류를 모아 봄
const {chromium}=require('playwright');
const FILE='file:///home/claude/hoolzzeok_site/index.html';
const mode=process.argv[2]||'junior';const LG=process.argv[3]||'ko';
const collect=()=>{const RX=/(\d[\d,]*(?:\.\d+)?\s?만(?:\s?\d[\d,]*\s?천)?\s?원?|\d{1,3}(?:,\d{3})+\s?원|\d+\s?천\s?원|\d+\s?원)/g;const out=[];
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const el=n.parentElement;if(!el||el.closest('script,style,[hidden]'))continue;if(!el.checkVisibility())continue;
  const t=(el.closest('p,li,div,button,span,td,b,small,strong,a,text')||el).textContent.replace(/\s+/g,' ').trim();
  for(const m of n.nodeValue.matchAll(RX)){const s=m[1];let k='other';
   if(/\d\.\d+\s?만/.test(s))k='C:소수만';else if(/만/.test(s))k='B:만원';else if(/,/.test(s))k='A:쉼표';else if(/천/.test(s))k='D:천원';else k='E:작은원';
   const cls=(el.closest('[class]')||el).className;out.push([k,s,String(cls).slice(0,40),t.slice(0,90)]);}}
 // SVG text (지도)
 return out;};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},locale:'ko-KR'});const p=await c.newPage();
 await c.route(/fonts\.|cdn\.jsdelivr|unpkg|\/vendor\/pretendard/,r=>r.fulfill({body:''}));
 const all={};const add=(arr,tag)=>{for(const [k,s,cls,t] of arr){const key=k+' | '+cls;(all[key]=all[key]||new Map()).set(s,tag+': '+t);}};
 if(mode==='senior'){for(let seed=0;seed<12;seed++){await p.goto(FILE);await p.waitForTimeout(350);await p.click('#ui-senior');await p.waitForTimeout(120);
  for(let step=0;step<14;step++){if(await p.$('#sr-body .sr-big'))break;const bs=await p.$$('#sr-body .sr-btn');if(!bs.length)break;await bs[(seed*7+step*3)%bs.length].click();await p.waitForTimeout(100);add(await p.evaluate(collect),'s'+seed+'q');}
  await p.evaluate(()=>document.querySelectorAll('#sr-body details').forEach(d=>d.open=true));add(await p.evaluate(collect),'s'+seed);}}
 else for(const [to,n] of [['busan',1],['gyeongju',2],['jeju',2],['muju',1],['gangneung',0]]){
  await p.goto(`${FILE}?from=seoul&to=${to}&nights=${n}&people=2&ui=${mode}`);await p.waitForTimeout(400);
  await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await p.waitForTimeout(100);
  add(await p.evaluate(collect),to);
 }
 for(const [k,m] of Object.entries(all).sort()){console.log('\n##',k,'('+m.size+')');let i=0;for(const [s,t] of m){if(i++>=(process.env.ALL?60:4))break;console.log('  ',s,' ← ',t);}}
 await b.close();})();
