// v167 별점+후기 수: 후기 3개 이상인 곳만 "★4.3 (3)" 표시, 2개 이하면 안 보임
const {chromium}=require('playwright');const fs=require('fs');
const html=fs.readFileSync('/home/claude/hoolzzeok_site/index.html','utf8').replace('const cm = {db:null','const cm = window.__cm = {db:null').replace('  function renderInfo(){','  window.__ri = () => { renderRecs(); renderInfo(); };\n  function renderInfo(){');
(async()=>{const b=await chromium.launch();let bad=0;
for(const ui of ['junior','senior']){const c=await b.newContext({viewport:{width:390,height:844},locale:'ko-KR'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route(/fonts\.|cdn\.jsdelivr|unpkg|vendor/,r=>r.fulfill({body:''}));
 await c.route('http://t.local/**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
 await p.goto('http://t.local/?from=seoul&to=busan&nights=1&people=2');await p.waitForTimeout(500);if(!await p.evaluate(()=>!!window.__cm)){console.log('no cm',errs.slice(0,3));process.exit(1);}
 await p.evaluate(()=>{const mk=(d,s,i)=>({id:'r'+d+i,dest:d,cost:{star:s}});window.__cm.reviews=[mk('busan',5,1),mk('busan',4,2),mk('busan',4,3),mk('gyeongju',5,1),mk('gyeongju',5,2)];});
 if(ui==='junior'){await p.evaluate(()=>window.__ri());await p.waitForTimeout(250);await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await p.evaluate(()=>{const s=document.querySelector('.one-card-toggle,[aria-controls="dest-info"]');if(s)s.click();});await p.waitForTimeout(200);
  console.log('all rate',await p.evaluate(()=>[...document.querySelectorAll('.rate')].map(e=>e.parentElement.className+':'+e.checkVisibility()).join(' ')),await p.evaluate(()=>document.getElementById('recs').innerHTML.includes('rate')));const r=await p.evaluate(()=>[...document.querySelectorAll('.rate')].map(e=>e.closest('.h3-row,.rec')?.className+': '+e.textContent+' / '+e.getAttribute('aria-label')));
  console.log('junior',r);if(!r.some(x=>/4\.3\(3\)/.test(x)))bad++;if(r.some(x=>/\(2\)/.test(x)))bad++;}
 else{await p.click('#ui-senior');await p.waitForTimeout(200);
  for(let i=0;i<6;i++){const r=await p.$$eval('#sr-body .sr-btn-d .rate',a=>a.map(e=>e.textContent));if(r.length){console.log('senior',r);break;}const bs=await p.$$('#sr-body .sr-btn');if(!bs.length)break;await bs[0].click();await p.waitForTimeout(200);}
 }
 await p.screenshot({path:`/tmp/s167/rate_${ui}.png`});if(errs.length){console.log(errs);bad++;}await c.close();}
console.log(bad?'FAIL '+bad:'ok');await b.close();})();
