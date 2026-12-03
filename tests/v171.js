// v171: 체험 접힘, 밥집 통합 검색, 먹고 사 갈 것 통합, 카페 칸, 테마 하루 코스, 하루 흐름
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const fails=[];const ok=(c,m)=>{if(!c)fails.push(m)};
for(const lg of ['ko','en','ja','zh']){
const c=await b.newContext({viewport:{width:390,height:844},locale:lg==='zh'?'zh-CN':lg==='ko'?'ko-KR':lg,deviceScaleFactor:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await c.route(/fonts\.g/,r=>r.fulfill({body:''}));
for(const to of ['gangneung','muju','tongyeong','andong']){
 await p.goto(`http://localhost:8765/?from=seoul&to=${to}&nights=2&people=2&lang=${lg}`);await p.waitForTimeout(900);
 await p.evaluate(()=>{const m=document.querySelector('.tiles-more');if(m)m.click();});await p.evaluate(()=>{const g=document.getElementById('go-plan');if(g&&g.offsetParent)g.click()});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>({acts:!!document.querySelector('#acts-box'),actsOpen:document.querySelector('#acts-box')?.open,good:!!document.querySelector('#dest-info .good'),cen:!!document.querySelector('#dest-info .century'),special:!!document.querySelector('#dest-info .special'),season:[...document.querySelectorAll('#dest-info .tiles>details')].filter(x=>x.className.includes('t-season')).length,c:!!document.querySelector('#dest-info .c-tile'),cafe:!!document.querySelector('#dest-info .t-cafe'),
   flow:srPlanDays()[0].map(x=>x.slot).join(','),wide:document.documentElement.scrollWidth>innerWidth+1,hasCafe:cafeItems(new URLSearchParams(location.search).get('to')).length>0}));
 ok(!r.actsOpen,`${lg} ${to} acts closed`);ok(!r.cen&&!r.special&&!r.season,`${lg} ${to} merged tiles gone ${JSON.stringify(r)}`);ok(r.c,`${lg} ${to} course tile`);ok(!r.wide,`${lg} ${to} no h-scroll`);
 ok(/lunch,pm,cafe/.test(r.flow),`${lg} ${to} flow ${r.flow}`); if(lg==='ko'&&r.hasCafe) ok(r.cafe,`${lg} ${to} cafe tile`);
 if(lg==='ko'&&to==='gangneung'){ // 메뉴 검색
   await p.evaluate(()=>{const g=document.getElementById('go-plan');if(g&&g.offsetParent)g.click()});await p.waitForTimeout(500);await p.click('#dest-info .dtab[data-dtab="eat"]');await p.evaluate(()=>{document.querySelector('#dest-info .good').open=true});await p.fill('#dest-info .eat-in','순두부');await p.waitForTimeout(400);
   const n=await p.evaluate(()=>[...document.querySelectorAll('#dest-info .good-list>li')].length);ok(n>0,'menu search 순두부 '+n);}
 if(to==='muju'){const cs=await p.$$('#dest-info [data-ac]');ok(cs.length>=1,`${lg} muju theme chips ${cs.length}`);if(cs.length>1){await p.evaluate(()=>document.querySelector('#dest-info .c-tile').open=true);await cs[1].click();await p.waitForTimeout(200);ok(await p.evaluate(()=>document.querySelector('[data-ac-box] [aria-pressed="true"]')?.dataset.ac.endsWith('|fun')),'muju chip switch');}}
}
ok(!errs.length,lg+' errs '+errs.join('|'));await c.close();}
console.log(fails.length?'FAIL\n'+fails.join('\n'):'ok');await b.close()})();
