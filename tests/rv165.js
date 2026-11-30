// 현재 후기 보기·쓰기 화면을 휴대폰 크기로 단계별 캡처 (가짜 Supabase, 로그인된 상태)
const {chromium}=require('playwright');const fs=require('fs');
const html=fs.readFileSync(process.argv[2]||'/home/claude/www.hoolzzeok.com/index.html','utf8');const out=process.argv[3]||'rv0';
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:390,height:844},locale:'ko-KR',deviceScaleFactor:1});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{const rows=[{id:'r1',title:'천안 5박 6일',origin:'jinju',dest:'cheonan',nights:5,people:2,mode:'car',tags:['k:food','k:value'],cost:{total:410000,star:5},body:'숙소도 깔끔하고 다 좋았어요.',created_at:'2026-11-24T03:00:00Z',approved_at:'2026-11-25T03:00:00Z',mood:'good'},{id:'r0',title:'포항 1박 2일',origin:'jinju',dest:'pohang',region:'경상',nights:1,mode:'car',people:2,tags:[],cost:{total:122000},body:'좋았어요. 다시 가고 싶어요.',created_at:'2026-11-19T03:00:00Z',approved_at:'2026-11-20T03:00:00Z',mood:'good'},
{id:'r2',title:'강릉 2박 3일',origin:'seoul',dest:'gangneung',region:'강원',nights:2,mode:'transit',people:3,tags:['사진'],cost:{total:210000,lodging:90000,food:70000},body:'바다 뷰 숙소 최고. 커피거리 사람 많아요.',created_at:'2026-11-10T03:00:00Z',approved_at:'2026-11-11T03:00:00Z',mood:'ok'}];
window.__ins=[];
window.supabase={createClient(){const sess={user:{id:'u1',email:'test@gmail.com'}};return{auth:{getSession:async()=>({data:{session:sess}}),signInWithOAuth:async()=>({}),onAuthStateChange(){},signOut:async()=>({})},rpc:async()=>({data:false}),
 from(t){const q={_t:t,select(){return q},eq(){return q},neq(){return q},in(){return q},order(){return q},limit(){return q},range(){return q},
  insert(v){window.__ins.push(v);return Promise.resolve({data:null,error:null})},delete(){return q},
  then(r){r({data:t==='public_reviews'?rows:[],error:null})}};return q}}}};});
await c.route('https://www.hoolzzeok.com/**',r=>{const u=new URL(r.request().url());if(u.pathname==='/')return r.fulfill({body:html,contentType:'text/html'});return r.fulfill({status:404,body:''})});
await c.route(/cdn\.jsdelivr|unpkg|fonts\./,r=>r.fulfill({body:''}));
await p.goto('https://www.hoolzzeok.com/?join=1&from=seoul&to=gangneung&nights=2&people=2');await p.waitForTimeout(1800);
console.log('early errs',errs, await p.evaluate(()=>document.getElementById('rp-top').hidden));

await p.click('#rp-top');await p.waitForTimeout(800);
await p.click('#cm-regions [data-r="all"]');await p.waitForTimeout(400);
await p.click('#cm-list [data-act="det"]');await p.waitForTimeout(400);
{const e=await p.$('#cm-list li');await e.screenshot({path:`${out}/01_det_total.png`});}
const ids=await p.evaluate(()=>[...document.querySelectorAll('#cm-list [data-act="det"]')].map(b=>b.dataset.id));console.log('ids',ids);
await p.click(`#cm-list [data-act="det"][data-id="${ids[ids.length-1]}"]`);await p.waitForTimeout(400);
{const e=await p.$(`#cm-list li[data-id="${ids[ids.length-1]}"]`);await e.screenshot({path:`${out}/02_det_parts.png`});}
console.log('det text', await p.evaluate(()=>document.querySelector('.rl-det').innerText.replace(/\n/g,' | ')));
await p.click('#cm-list [data-act="calc"]');await p.waitForTimeout(900);
console.log('after calc', JSON.stringify(await p.evaluate(()=>({rp:document.getElementById('rp').hidden,stage:document.getElementById('junior').dataset.stage,route:(document.getElementById('bar-route')||{}).textContent,toast:(document.getElementById('toast')||{}).textContent,y:scrollY}))));
await p.screenshot({path:`${out}/03_after_calc.png`});
console.log('errs',errs);await b.close()})();
