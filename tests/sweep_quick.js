// v229 딸깍 흐름 점검: 출발·도착 두 번 → 결과, 칩 두 개를 아무거나 바꿔도 결과로 돌아오는지·깨진 글자 없는지
const {chromium}=require('playwright');
const BADS='NaN|undefined|\\[object|Infinity|\\$\\{|null원|\\bnull\\b';
const scan=(BADS)=>{const BAD=new RegExp(BADS);const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const t=n.nodeValue;if(!BAD.test(t))continue;const el=n.parentElement;if(!el||el.closest('script,style,[hidden]'))continue;if(!el.checkVisibility())continue;out.push(t.trim().slice(0,80));}
 if(document.documentElement.scrollWidth>innerWidth+1)out.push('OVERFLOW');return out;};
(async()=>{const b=await chromium.launch();const LANGS=(process.argv[2]||'ko,en,ja,zh').split(',');let runs=0,ok=0;const issues=[];
for(const L of LANGS){const c=await b.newContext({viewport:{width:390,height:844},locale:{ko:'ko-KR',en:'en-US',ja:'ja-JP',zh:'zh-CN'}[L]});await c.route(/fonts\.|unpkg|jsdelivr|supabase|kakao/,r=>r.fulfill({body:''}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 for(let s=0;s<(L==='ko'?20:8);s++){runs++;
  await p.goto('http://localhost:8765/?intro=0&lang='+L);await p.waitForTimeout(500);if(L!=='ko'){await p.click('#ui-senior');await p.waitForTimeout(200);}
  for(let k=0;k<2;k++){const bs=await p.$$('#sr-body .sr-btn');await bs[(s*5+k*3)%bs.length].click();await p.waitForTimeout(250);}
  if(!(await p.$('.sr-qc'))){issues.push(L+' s'+s+' 두 번 뒤 결과 아님');continue;}
  for(let k=0;k<2;k++){const ch=await p.$$('.sr-qc-b:not([data-route]):not([data-pgto])');if(!ch.length)break;await ch[(s+k*2)%ch.length].click();await p.waitForTimeout(250);
   const bs=await p.$$('#sr-body .sr-btn');if(bs.length){await bs[(s+k)%bs.length].click();await p.waitForTimeout(300);}
   if(!(await p.$('.sr-qc'))){issues.push(L+' s'+s+' 칩 바꾼 뒤 결과로 안 돌아옴');break;}}
  const r=await p.evaluate(scan,BADS);if(r.length)issues.push(L+' s'+s+' '+r.join('|'));else ok++;}
 for(const e of errs)issues.push(L+' PAGEERROR '+e);await c.close();}
console.log('runs',runs,'ok',ok);for(const x of issues.slice(0,15))console.log(x);await b.close()})();
