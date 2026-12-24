// v276 공휴일·명절: 2027년 날짜마다 맞는 날이 뜨는지, 19가지 × 5개 언어 화면이 깨지지 않는지(폭 360). node days276.js [port]
const {chromium}=require('playwright');const port=process.argv[2]||8765;
const D={'2026-12-19':'','2026-12-20':'xmas','2026-12-24':'xmas','2026-12-25':'xmas','2026-12-26':'','2026-12-31':'yearend','2027-01-01':'newyear','2027-01-03':'newyear','2027-01-04':'','2027-02-03':'','2027-02-04':'seollal0','2027-02-07':'seollal','2027-02-08':'seollal0','2027-02-09':'','2027-02-21':'daeboreum','2027-03-01':'samil','2027-05-01':'labor','2027-05-05':'children','2027-05-08':'parents','2027-05-13':'buddha','2027-05-15':'teacher','2027-06-06':'memorial','2027-06-09':'dano','2027-07-17':'jeheon','2027-08-15':'gwangbok','2027-09-12':'chuseok0','2027-09-15':'chuseok','2027-09-16':'chuseok0','2027-10-03':'gaecheon','2027-10-09':'hangul','2027-12-22':'dongji','2028-10-03':'chuseok','2028-01-27':'seollal','2027-06-25':'','2027-12-21':'xmas'};
(async()=>{const b=await chromium.launch();const bad=[];let n=0;
{const c=await b.newContext({viewport:{width:360,height:780},locale:'ko-KR'});await c.route(/supabase|kakao|cloudflareinsights/,r=>r.fulfill({body:''}));const p=await c.newPage();
for(const [d,k] of Object.entries(D)){n++;await p.goto(`http://localhost:${port}/?intro=0&day=${d}`);await p.waitForTimeout(150);const g=await p.evaluate(()=>HZ_DAY?HZ_DAY.k+(HZ_DAY.main?'':'0'):'');const want=k.replace(/0$/,'');if(g.replace(/0$/,'')!==want||(/^(seollal|chuseok)/.test(k)&&g!==k))bad.push(`${d}: ${g} (맞는 값 ${k})`);}
await c.close();}
const keys=['xmas','yearend','newyear','seollal0','seollal','daeboreum','samil','labor','children','parents','teacher','buddha','memorial','dano','jeheon','gwangbok','chuseok0','chuseok','gaecheon','hangul','dongji'];
for(const L of ['ko','en','ja','zh','zh-tw']){const c=await b.newContext({viewport:{width:360,height:780}});await c.route(/supabase|kakao|cloudflareinsights/,r=>r.fulfill({body:''}));const p=await c.newPage();p.on('pageerror',e=>bad.push(L+' '+e.message));
 for(const k of keys)for(const ui of ['senior','junior']){n++;await p.goto(`http://localhost:${port}/?intro=0&lang=${L}&day=${k}`);await p.waitForTimeout(120);await p.click('#ui-'+ui);await p.waitForTimeout(150);
  const r=await p.evaluate(ui=>{const e=document.getElementById(ui==='senior'?'sr-say':'hz-day');return {t:e.innerText.trim(),h:e.hidden,ov:document.documentElement.scrollWidth>innerWidth+1,art:document.querySelectorAll('.logo-mark[data-day]').length,all:document.querySelector('.hz2-a').dataset.day};},ui);
  if(!r.t||r.h||r.ov||!r.art||/undefined|null/.test(r.t))bad.push(`${L} ${k} ${ui} ${JSON.stringify(r)}`);
  if(L==='zh-tw'&&/[节乐庆汉韩国圣诞从发纪礼订车师红灯寺庙莲开门爱亲]/.test(r.t.replace(/[寺庙開門]/g,''))&&/[节乐庆韩国圣诞从发车师红灯莲开门]/.test(r.t))bad.push('간체 남음 '+k+' '+r.t.slice(0,40));}
 await c.close();}
console.log('확인',n,'문제',bad.length);bad.slice(0,20).forEach(x=>console.log(' ',x));await b.close();process.exit(bad.length?1:0);})();
