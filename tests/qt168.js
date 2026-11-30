// v168: 느긋하게(rest) 테마 → 서울·부산 찜질방 코스 + 처음 가는 사람 안내, 국내 온천 코스
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
const LG={en:'en-US',ja:'ja-JP',zh:'zh-CN','zh-tw':'zh-TW',ko:'ko-KR'};
for(const [lg,q] of [['en','5.rest.standard.busan.icn'],['ja','6.rest+food.standard.busan.icn'],['zh','4.rest.budget..pus'],['zh-tw','5.rest.comfort.busan.icn']]){
 const c=await b.newContext({viewport:{width:390,height:844},locale:LG[lg]});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route(/fonts\.|cdn\.jsdelivr|unpkg|vendor/,r=>r.fulfill({body:''}));
 await p.goto(`file:///home/claude/www.hoolzzeok.com/index.html?lang=${lg}&qt=${q}`);await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const t=document.getElementById('qt-body')?.innerText||'';return {spa:(t.match(/Dragon Hill|Spa Land|ドラゴンヒル|スパランド|汗蒸|温泉乐园|Spaland|虚心|虛心|Hurshim/g)||[]).slice(0,4),tip:document.querySelectorAll('#qt .c-spa').length,len:t.length,ow:document.documentElement.scrollWidth>innerWidth+1}});
 console.log(lg,q,JSON.stringify(r),errs.slice(0,2));if((q.indexOf('pus')<0&&!r.tip)||errs.length||r.ow)bad++;   // 김해 4일은 부산 하루라 '바다 따라'가 먼저(정상)
 if(lg==='en'){await p.evaluate(()=>{const d=document.querySelector('#qt .c-spa');if(d)d.open=true;d&&d.scrollIntoView();});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/s167/qt_spa_en.png'});}
 await c.close();}
for(const [to,tag] of [['asan','온양'],['chungju','수안보'],['daejeon','유성'],['busan','동래']]){
 const c=await b.newContext({viewport:{width:390,height:844},locale:'ko-KR'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route(/fonts\.|cdn\.jsdelivr|unpkg|vendor/,r=>r.fulfill({body:''}));
 await p.goto(`file:///home/claude/www.hoolzzeok.com/index.html?from=seoul&to=${to}&nights=1&people=2`);await p.waitForTimeout(900);
 const r=await p.evaluate(tag=>{const btn=[...document.querySelectorAll('.c-chip')].find(x=>x.textContent.includes(tag)||/온천|찜질/.test(x.textContent));if(btn)btn.click();return [...document.querySelectorAll('.c-chip')].map(x=>x.textContent).join('|')},tag);
 await p.waitForTimeout(150);
 const t=await p.evaluate(()=>({tip:document.querySelectorAll('#dest-info .c-spa').length,stops:[...document.querySelectorAll('#dest-info .c-list .c-nm')].map(x=>x.textContent).join(' → ')}));
 console.log(to,r,JSON.stringify(t),errs.slice(0,2));if(!t.tip||errs.length)bad++;
 if(to==='asan'){await p.evaluate(()=>{document.querySelectorAll('#dest-info details').forEach(d=>d.open=true);const d=document.querySelector('#dest-info .c-spa');d&&d.scrollIntoView();});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/s167/asan_course.png'});}
 await c.close();}
console.log(bad?'FAIL '+bad:'ok');await b.close();})();
