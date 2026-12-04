// v206: 지역마다 '테마 코스로' 2일 채우기 점검 (1박 2일, 서울 출발)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({locale:'ko-KR'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/');await p.waitForTimeout(1200);const ids=await p.evaluate(()=>PLACES.filter(d=>d.id!=='dokdo'&&acThemes(d.id).length).map(d=>d.id));
const bad=[];let n=0;
for(const id of ids){const from=id==='seoul'?'busan':'seoul';await p.goto(`http://localhost:8765/?from=${from}&to=${id}&nights=1`);await p.waitForTimeout(500);
 const r=await p.evaluate(()=>{const out=[];for(const th of acThemes(state_dest())) {}return null}).catch(()=>null);
 const res=await p.evaluate((id)=>{const out=[];const ths=acThemes(id);for(const th of ths){let days;try{days=rtFromTheme(th);}catch(e){out.push(th+' ERR '+e.message);continue;}
   const sp=days.map(l=>l.filter(x=>x.k==='s'||x.k==='u').map(x=>x.t));const all=sp.flat();const dup=all.filter((x,i)=>all.indexOf(x)!==i);
   const iss=[];if(!sp[0]||sp[0].length<1)iss.push('1일째명소0');if(days.length>1&&sp[1].length<1)iss.push('2일째명소0');if(dup.length)iss.push('중복:'+dup.join('|'));
   if(days[0].length>12)iss.push('1일째'+days[0].length+'개');
   if(iss.length)out.push(th+' '+iss.join(',')+' :: '+days.map(l=>l.map(x=>x.t).join('/')).join(' || '));}
   return out;},id);
 n++;res.forEach(x=>bad.push(id+' '+x));}
console.log('places',n,'bad',bad.length);console.log(bad.slice(0,40).join('\n'));console.log('errs',errs.slice(0,5));await b.close()})();
