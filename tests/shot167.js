const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const out=process.argv[2]||'/tmp/s167';require('fs').mkdirSync(out,{recursive:true});
const shots=[['home','/?from=seoul&to=busan&nights=1&people=2','ko',0],['result','/?from=seoul&to=gyeongju&nights=2&people=2','ko',900],['en','/?lang=en&from=seoul&to=busan&nights=2','en',0],['ja','/?lang=ja','ja',0],['dark','/?from=seoul&to=jeju&nights=2','ko',700]];
for(const [n,u,l,y] of shots){const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:l==='ko'?'ko-KR':l,colorScheme:n==='dark'?'dark':'light'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765'+u);await p.waitForTimeout(1200);await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(400);
 const f=await p.evaluate(()=>[document.fonts.check('16px "Pretendard Variable"','가'),getComputedStyle(document.body).fontFamily.slice(0,40),[...document.fonts].filter(x=>x.status==='loaded').length]);
 await p.screenshot({path:`${out}/${n}.png`});console.log(n,f,errs.slice(0,2));await c.close();}
// senior
{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ko-KR'});const p=await c.newPage();await p.goto('http://localhost:8765/');await p.waitForTimeout(900);await p.click('#ui-senior');await p.waitForTimeout(300);
 for(let i=0;i<3;i++){const bs=await p.$$('#sr-body .sr-btn');if(!bs.length)break;await bs[0].click();await p.waitForTimeout(250);}
 await p.screenshot({path:`${out}/senior.png`});await c.close();}
await b.close();})();
