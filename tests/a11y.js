const {chromium,devices}=require('playwright');
const fs=require('fs');const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const scheme=process.argv[2]||"light"; /* v262 접근성 점검: node a11y.js [light|dark] — 심각(critical·serious) 문제가 있으면 종료 코드 1 */
(async()=>{const b=await chromium.launch();
const c=await b.newContext({...devices['iPhone 13'],locale:'ko-KR',colorScheme:scheme});await c.route(/fonts\.goog|supabase|kakao/,r=>r.fulfill({body:''}));const p=await c.newPage();
const all={};
const run=async(name)=>{await p.addScriptTag({content:AXE});const r=await p.evaluate(async()=>{const res=await axe.run(document,{resultTypes:['violations'],runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}});return res.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,n:v.nodes.length,ex:v.nodes.slice(0,4).map(x=>x.target.join(' ')+' :: '+(x.failureSummary||'').split('\n').slice(1,2).join('').slice(0,140))}))});
 for(const v of r){const k=v.id;if(!all[k])all[k]={impact:v.impact,help:v.help,screens:{},ex:new Set()};all[k].screens[name]=v.n;v.ex.forEach(e=>all[k].ex.add(name+' | '+e));}};
await p.goto('http://localhost:8765/');await p.waitForTimeout(1500);await p.click('#ui-senior');await p.waitForTimeout(600);await run('easy_start');
const pick=async i=>{await (await p.$$('#sr-body .sr-btn'))[i].click();await p.waitForTimeout(700);};
await pick(0);await run('easy_dest');await pick(0);await p.waitForTimeout(2500);await run('result_glance');
for(const t of ['예약','아끼기','일정','가기 전']){for(const x of await p.$$('#sr-body button')){const tx=(await x.innerText().catch(()=>'')).trim();if(tx.startsWith(t)&&await x.isVisible()){await x.click();break}}await p.waitForTimeout(800);await run('result_'+t);}
await p.goto('http://localhost:8765/');await p.waitForTimeout(1500);await p.click('#ui-junior');await p.waitForTimeout(1200);await run('custom_form');
for(const x of await p.$$('button')){const t=(await x.innerText().catch(()=>'')).trim();if(t.startsWith('경비 계산하기')&&await x.isVisible()){await x.click();break}}await p.waitForTimeout(2500);await run('custom_result');
await p.goto('http://localhost:8765/?lang=en');await p.waitForTimeout(1800);await run('en_home');
const out=Object.entries(all).sort((a,b)=>({critical:0,serious:1,moderate:2,minor:3}[a[1].impact]-({critical:0,serious:1,moderate:2,minor:3}[b[1].impact])));
for(const [k,v] of out){console.log(`## ${k} [${v.impact}] ${v.help}`);console.log('   screens:',JSON.stringify(v.screens));[...v.ex].slice(0,6).forEach(e=>console.log('   -',e));}
const bad=out.filter(([k,v])=>v.impact==='critical'||v.impact==='serious').length;console.log('SERIOUS',bad);await b.close();process.exit(bad?1:0)})();
