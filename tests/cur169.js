// v169: 영어 화면 유로 — 유로존 브라우저는 자동 €, 버튼으로 $↔€, 일정(QT)·쉽게 화면까지 같은 통화
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
const run=async(locale,url,fn)=>{const c=await b.newContext({viewport:{width:390,height:844},locale});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route(/fonts\.|cdn\.jsdelivr|unpkg|vendor/,r=>r.fulfill({body:''}));await p.goto('file:///home/claude/www.hoolzzeok.com/index.html'+url);await p.waitForTimeout(1000);const r=await fn(p);if(errs.length){console.log('ERR',errs);bad++;}await c.close();return r;};
const money=p=>p.evaluate(()=>{const t=document.body.innerText;return {usd:(t.match(/\$\d/g)||[]).length,eur:(t.match(/€\d/g)||[]).length,ex:(t.match(/[$€][\d,.]+/g)||[]).slice(0,5),note:(document.getElementById('fx-note')||{}).innerText}});
let r=await run('de-DE','?lang=en&from=seoul&to=busan&nights=1&people=2',money);console.log('de-DE',JSON.stringify(r));if(!r.eur||r.usd>2)bad++;
r=await run('en-US','?lang=en&from=seoul&to=busan&nights=1&people=2',money);console.log('en-US',JSON.stringify(r));if(r.eur||!r.usd)bad++;
r=await run('en-IE','?lang=en&from=seoul&to=busan&nights=1&people=2',p=>money(p));console.log('en-IE eur?',r.eur>0);if(!r.eur)bad++;
r=await run('en-US','?lang=en&from=seoul&to=busan&nights=1&people=2',async p=>{await p.evaluate(()=>document.querySelector('#fx-note [data-cur="eur"]').click());await p.waitForTimeout(1200);return money(p);});console.log('click €',JSON.stringify(r));if(!r.eur||r.usd>2)bad++;
r=await run('fr-FR','?lang=en&qt=5.rest.standard.busan.icn',async p=>{const t=await p.evaluate(()=>({sum:document.querySelector('.qt-sum b').textContent,sw:[...document.querySelectorAll('#qt [data-cur]')].map(x=>x.textContent+':'+x.getAttribute('aria-pressed')).join(' ')}));await p.evaluate(()=>document.querySelector('#qt [data-cur="usd"]').click());await p.waitForTimeout(1200);const t2=await p.evaluate(()=>({sum:document.querySelector('.qt-sum b')?.textContent,open:!document.getElementById('qt').hidden}));await p.screenshot({path:'/tmp/s167/qt_cur.png'});return [t,t2];});
console.log('qt',JSON.stringify(r));if(!/^€/.test(r[0].sum)||!/^\$/.test(r[1].sum)||!r[1].open)bad++;
r=await run('ja-JP','?lang=ja&from=seoul&to=busan&nights=1&people=2',p=>p.evaluate(()=>document.querySelectorAll('[data-cur]').length));console.log('ja switch',r);if(r)bad++;
console.log(bad?'FAIL '+bad:'ok');await b.close();})();
