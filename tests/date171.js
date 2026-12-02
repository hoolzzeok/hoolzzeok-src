// v171: 가는 날~오는 날 → 박 수·주말·공휴일 숙박비 자동, 축제 알림
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;const c=await b.newContext({viewport:{width:390,height:844},locale:'ko-KR',deviceScaleFactor:2});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await c.route(/fonts\.|cdn\.jsdelivr|unpkg/,r=>r.fulfill({body:''}));
await p.goto('http://localhost:8765/?from=seoul&to=busan&nights=1&people=2');await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=document.getElementById('ts-edit');if(b&&b.checkVisibility())b.click();});await p.waitForTimeout(300);
const tot=()=>p.evaluate(()=>document.getElementById('t-total').textContent);
const base=await tot();
const pick=async(a,b)=>{await p.click('#d-go');await p.waitForTimeout(150);await p.click(`[data-d="${a}"]`);if(b){await p.click(`[data-d="${b}"]`);await p.waitForTimeout(700);}else{await p.click('#cal-ok');await p.waitForTimeout(300);}};
const setGo=async v=>{await pick(v,null);};
await pick('2026-12-05','2026-12-06');  // 토요일 1박
const r1={tot:await tot(),back:await p.textContent('#d-back-v'),note:await p.textContent('#d-note'),sat:await p.evaluate(()=>document.getElementById('sat-field').hidden),fest:await p.evaluate(()=>document.getElementById('d-fest').innerText)};
await pick('2026-12-08','2026-12-09');  // 화요일 1박
const r2={tot:await tot(),note:await p.textContent('#d-note')};
await p.click('#d-back');await p.waitForTimeout(150);await p.click('[data-d="2026-12-12"]');await p.waitForTimeout(700);  // 화~토 4박: 금 1
const r3={tot:await tot(),note:await p.textContent('#d-note'),nights:await p.evaluate(()=>document.getElementById('dd-n').textContent)};
await pick('2026-12-24','2026-12-25'); // 성탄절 전날
const r4={note:await p.textContent('#d-note')};
await p.evaluate(()=>document.getElementById('date-field').scrollIntoView());await p.screenshot({path:'/tmp/s167/date.png'});
console.log(JSON.stringify({base,r1,r2,r3,r4},null,1));
const n=s=>+s.replace(/[^0-9]/g,'');
if(!(n(r1.tot)>n(r2.tot)))bad++; if(!/토요일 밤 1번/.test(r1.note))bad++; if(!r1.sat)bad++; if(!/평일/.test(r2.note))bad++; if(!/4박/.test(r3.nights)||!/금요일 밤 1번/.test(r3.note))bad++; if(!/공휴일/.test(r4.note))bad++; if(!/해운대 빛축제|크리스마스/.test(r1.fest))bad++;
if(errs.length){console.log(errs);bad++;}
console.log(bad?'FAIL '+bad:'ok');await b.close()})();
