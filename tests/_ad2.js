const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:3,locale:'ko-KR',colorScheme:'light'});await c.route(/fonts\.|unpkg|jsdelivr|supabase|kakao/,r=>r.fulfill({body:''}));
const p=await c.newPage();await p.goto('http://localhost:8765/?intro=0');await p.waitForTimeout(1500);await p.addStyleTag({content:'#hz-notice{display:none!important}'});
await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(b=>/닫기|close/i.test(b.getAttribute('aria-label')||'')&&b.closest('[class*=notice],[class*=banner],[id*=notice],[id*=banner]'));if(x)x.click();});await p.waitForTimeout(300);
const pick=['서울','여수','이번 달 (12월)','1박 2일','둘이서','상관없어요','버스·기차','보통으로','좋아요, 이제 뭐 할지 정해요','많이 찾는 곳'];const meta=[];
for(let s=0;s<pick.length;s++){
 const bs=await p.$$('#sr-body .sr-btn');let tgt=null;for(const x of bs){const t=(await x.innerText()).split('\n')[0].trim();if(t===pick[s]){tgt=x;break;}}
 if(!tgt){console.log('no',pick[s],JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#sr-body .sr-btn')].map(x=>x.innerText.split('\n')[0]))));break;}
 await tgt.scrollIntoViewIfNeeded();await p.waitForTimeout(250);
 const bb=await tgt.boundingBox();await p.screenshot({path:`/tmp/ad/s${s}.jpg`,type:'jpeg',quality:92});
 meta.push({s,label:pick[s],x:(bb.x+bb.width/2)*3,y:(bb.y+bb.height/2)*3,w:bb.width*3,h:bb.height*3});
 await tgt.click();await p.waitForTimeout(700);}
await p.waitForTimeout(800);await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/ad/r0.jpg',type:'jpeg',quality:92});
const H=await p.evaluate(()=>document.documentElement.scrollHeight);console.log('H',H);
for(let i=1;i<=6;i++){await p.evaluate(y=>window.scrollTo(0,y),i*560);await p.waitForTimeout(250);await p.screenshot({path:`/tmp/ad/r${i}.jpg`,type:'jpeg',quality:92});}
fs.writeFileSync('/tmp/ad/meta.json',JSON.stringify(meta));
console.log(await p.evaluate(()=>[...document.querySelectorAll('.sr-big, .sr-ln')].slice(0,6).map(x=>x.innerText.replace(/\s+/g,' ')).join(' | ')));
await b.close()})();
