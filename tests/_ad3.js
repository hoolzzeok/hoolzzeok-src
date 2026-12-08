const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:3,locale:'ko-KR',colorScheme:'light'});await c.route(/fonts\.|unpkg|jsdelivr|supabase|kakao/,r=>r.fulfill({body:''}));
const p=await c.newPage();await p.goto('http://localhost:8765/?intro=0&from=seoul&to=yeosu&nights=1&people=2');await p.waitForTimeout(1500);
await p.addStyleTag({content:'#hz-notice,#ui-tip{display:none!important}'});
await p.evaluate(()=>{setUi('junior')});await p.waitForTimeout(500);await p.evaluate(()=>document.getElementById('mode-transit').click());await p.waitForTimeout(700);
await p.evaluate(()=>{try{toResult(false)}catch(e){}});await p.waitForTimeout(900);
await p.evaluate(()=>{const f=document.getElementById('bus-tt');f.open=true;});await p.waitForTimeout(500);
const el=await p.$('#bus-tt');await el.scrollIntoViewIfNeeded();await el.screenshot({path:'/tmp/ad/tt.png'});
console.log(await el.evaluate(x=>x.querySelector('summary').innerText.replace(/\s+/g,' ')));
// 첫 화면(쉽게) 깨끗한 컷
const p2=await c.newPage();await p2.goto('http://localhost:8765/?intro=0');await p2.waitForTimeout(1500);await p2.addStyleTag({content:'#hz-notice,#ui-tip{display:none!important}'});await p2.waitForTimeout(200);await p2.screenshot({path:'/tmp/ad/s0c.jpg',type:'jpeg',quality:92});
await b.close()})();
