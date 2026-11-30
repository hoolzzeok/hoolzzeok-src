// v163: 도움 됐어요 + 후기 사진 (가짜 Supabase, 설정 켠 사본)
const {chromium}=require('playwright');const fs=require('fs');
let html=fs.readFileSync('/home/claude/www.hoolzzeok.com/index.html','utf8').replace('"hp": false, "ph": false','"hp": true, "ph": true');
const out='rv163';
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:390,height:844},locale:'ko-KR'});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{const U='11111111-1111-1111-1111-111111111111';
 const rows=[{id:'r1',title:'강릉 1박 2일',origin:'seoul',dest:'gangneung',region:'gangwon',nights:1,mode:'transit',people:2,tags:['k:view'],cost:{total:122000,star:5},body:'바다 좋아요.',created_at:'2026-11-19T03:00:00Z',approved_at:'2026-11-20T03:00:00Z',mood:'good',photo:'22222222-2222-2222-2222-222222222222/r1abcdef.jpg'},
 {id:'r2',title:'강릉 2박 3일',origin:'seoul',dest:'gangneung',region:'gangwon',nights:2,mode:'transit',people:3,tags:[],cost:{total:210000,star:4},body:'커피거리 사람 많아요.',created_at:'2026-11-10T03:00:00Z',approved_at:'2026-11-11T03:00:00Z',mood:'ok',photo:null}];
 window.__ins=[];window.__up=[];window.__rm=[];window.__help=new Set();
 const svg='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#7cc"/><text x="20" y="160" font-size="40">photo</text></svg>');
 window.supabase={createClient(){const sess={user:{id:U,email:'t@gmail.com'}};return{auth:{getSession:async()=>({data:{session:sess}}),signInWithOAuth:async()=>({}),onAuthStateChange(){},signOut:async()=>({})},rpc:async()=>({data:false}),
  storage:{from(){return{upload:async(path,blob,o)=>{window.__up.push([path,blob.size,blob.type,o.contentType]);return{data:{path},error:null}},createSignedUrls:async(paths)=>({data:paths.map(x=>({path:x,signedUrl:svg}))}),remove:async(ps)=>{window.__rm.push(...ps);return{data:[],error:null}},list:async()=>({data:[]})}}},
  from(t){let mode='select',val=null,conds={};const q={select(){return q},eq(k,v){conds[k]=v;return q},neq(){return q},in(){return q},order(){return q},limit(){return q},range(){return q},gte(){return q},
   insert(v){mode='insert';val=v;if(t==='reviews')window.__ins.push(v);if(t==='review_helpful')window.__help.add(v.review_id);return q},delete(){mode='delete';return q},upsert(){return q},
   then(r){if(t==='review_helpful'&&mode==='delete'){window.__help.delete(conds.review_id);}
     const data=t==='public_reviews'?rows:t==='review_helpful_counts'?[{review_id:'r1',n:3}]:t==='review_helpful'?[...window.__help].map(x=>({review_id:x})):[];
     r({data,error:null})}};return q}}}};});
await c.route('https://www.hoolzzeok.com/**',r=>{const u=new URL(r.request().url());if(u.pathname==='/')return r.fulfill({body:html,contentType:'text/html'});return r.fulfill({status:404,body:''})});
await c.route(/cdn\.jsdelivr|unpkg|fonts\./,r=>r.fulfill({body:''}));
await p.goto('https://www.hoolzzeok.com/?join=1&from=seoul&to=gangneung&nights=1&people=2');await p.waitForTimeout(1800);
await p.click('#rp-top');await p.waitForTimeout(900);
const info=await p.evaluate(()=>({imgs:document.querySelectorAll('#cm-list .rl-ph img').length,help:[...document.querySelectorAll('#cm-list .rl-help')].map(b=>b.innerText+'|'+b.getAttribute('aria-pressed')),rules:[...document.querySelectorAll('#rl-rules li b')].map(x=>x.textContent).join(',')}));
console.log('list',JSON.stringify(info));
{const e=await p.$('#cm-list li');await e.screenshot({path:`${out}/01_card.png`});}
await p.click('#cm-list .rl-help');await p.waitForTimeout(400);
console.log('after help',await p.evaluate(()=>[...document.querySelectorAll('#cm-list .rl-help')].map(b=>b.innerText+'|'+b.getAttribute('aria-pressed')).join(' / ')));
await p.click('#cm-list .rl-help');await p.waitForTimeout(400);
console.log('after undo',await p.evaluate(()=>[...document.querySelectorAll('#cm-list .rl-help')].map(b=>b.innerText+'|'+b.getAttribute('aria-pressed')).join(' / ')));
await p.click('#cm-list .rl-ph');await p.waitForTimeout(300);console.log('ph big',await p.evaluate(()=>!!document.querySelector('#cm-list .rl-ph.big')));
// 쓰기 + 사진
await p.click('#rp [data-rv-open]');await p.waitForTimeout(700);
console.log('photo box',await p.evaluate(()=>!document.getElementById('rw-photo').hidden));
// 큰 PNG 만들기(EXIF 없음이지만 크기 줄이기 확인)
const png=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=3000;c.height=2000;const g=c.getContext('2d');for(let i=0;i<300;i++){g.fillStyle=`hsl(${i},70%,50%)`;g.fillRect(Math.random()*3000,Math.random()*2000,200,200);}return c.toDataURL('image/png')});
fs.writeFileSync('/tmp/big.png',Buffer.from(png.split(',')[1],'base64'));
await p.setInputFiles('#cm-photo-in','/tmp/big.png');await p.waitForTimeout(1200);
console.log('preview',await p.evaluate(()=>!document.getElementById('rw-ph-prev').hidden),await p.evaluate(()=>document.getElementById('rw-ph-pick-t').textContent));
{const e=await p.$('#rw-photo');await e.scrollIntoViewIfNeeded();await e.screenshot({path:`${out}/03_photo.png`});}
await p.click('#cm-stars button:nth-child(5)');await p.waitForTimeout(300);
await p.check('#cm-agree');await p.click('#cm-send');await p.waitForTimeout(1200);
console.log('uploaded',JSON.stringify(await p.evaluate(()=>window.__up)));
console.log('inserted photo',await p.evaluate(()=>window.__ins.map(x=>x.photo).join(',')));
console.log('msg',await p.evaluate(()=>document.getElementById('cm-msg').textContent),'after cleared',await p.evaluate(()=>document.getElementById('rw-ph-prev').hidden));
const el=await p.$('#rw-photo');
console.log('errs',errs);await b.close()})();
