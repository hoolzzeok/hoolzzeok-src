const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [L,o,d] of [['ko','서울','여수'],['ko','부산','제주'],['en','Seoul','Gangneung']]){
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:L==='ko'?'ko-KR':'en-US'});await c.route(/fonts\.|unpkg|jsdelivr|supabase|kakao/,r=>r.fulfill({body:''}));
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto(`http://localhost:8765/?intro=0&lang=${L}`);await p.waitForTimeout(1200);if(L!=='ko'){await p.click('#ui-senior');await p.waitForTimeout(300);}
let taps=0;for(const want of [o,d]){const bs=await p.$$('#sr-body .sr-btn');let hit=null;for(const x of bs){if((await x.innerText()).split('\n')[0].trim()===want){hit=x;break;}}if(!hit){const q=await p.$('#sr-q');await q.fill(want);await p.waitForTimeout(300);const h=await p.$('#sr-body .sr-more .sr-btn');hit=h;}await hit.click();taps++;await p.waitForTimeout(500);}
await p.waitForTimeout(1000);
const r=await p.evaluate(()=>({big:(document.querySelector('.sr-big')||{}).innerText,chips:[...document.querySelectorAll('.sr-qc-b')].map(x=>x.innerText.trim())}));
console.log(L,o,'→',d,'taps',taps,JSON.stringify(r));
if(L==='ko'&&d==='여수'){await p.screenshot({path:'/tmp/q1.png'});
 // 인원 칩 눌러 셋이서로 → 바로 결과로 돌아오는지
 const ch=(await p.$$('.sr-qc-b'))[2];await ch.click();await p.waitForTimeout(500);
 const bs=await p.$$('#sr-body .sr-btn');for(const x of bs){if((await x.innerText()).startsWith('셋이서')){await x.click();break;}}await p.waitForTimeout(800);
 console.log('after change',JSON.stringify(await p.evaluate(()=>({big:(document.querySelector('.sr-big')||{}).innerText,chips:[...document.querySelectorAll('.sr-qc-b')].map(x=>x.innerText.trim())}))));}
console.log('errs',e);await c.close();}
await b.close()})();
