// v206 테마 코스 지역별 점검: 모든 도착지 × 테마로 acBuild, 2일 채우기(rtFromTheme)까지
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({locale:'ko-KR'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/');await p.waitForTimeout(1500);
const res=await p.evaluate(()=>{
  const out=[];const ODD=/스케이팅|수영장|체육|운동장|주차장|터미널|휴게소|아파트|학교|센터$|모텔|호텔|병원|청사|시청|군청|구청|공단|산업|물류|교회$|성당$|골프|사우나|찜질|PC방|노래|당구|볼링|낚시터|캠핑장$|야영장$|오토캠핑/;
  for(const d of PLACES){ if(d.id==='dokdo') continue; let ths=[]; try{ths=acThemes(d.id);}catch(e){out.push({id:d.id,err:String(e)});continue;}
    if(!ths.length){out.push({id:d.id,nm:d.ko,none:1});continue;}
    for(const th of ths){ let c; try{c=acBuild(d.id,th);}catch(e){out.push({id:d.id,th,err:String(e)});continue;}
      const sp=c.stops.filter(x=>x.k==='spot'&&x.slot!=='night'), legs=c.stops.filter(x=>x.leg!=null).map(x=>x.leg);
      const meals=c.stops.filter(x=>x.k==='meal'), cafes=c.stops.filter(x=>x.k==='cafe');
      const iss=[];
      const na=c.stops.filter(x=>x.k==='act').length; if(sp.length+na<2) iss.push('명소'+sp.length+'곳');
      if(meals.some(m=>!(GOOD[d.id]||[]).some(g=>g[0]===m.nm))) iss.push('밥집없음');
      if(cafes.some(x=>!x.sub)) iss.push('카페없음');
      const mx=legs.length?Math.max(...legs):0; if(mx>25) iss.push('먼구간'+Math.round(mx)+'km');
      if(c.km>60) iss.push('총'+c.km+'km');
      const noGeo=sp.filter(x=>!(x.o&&x.o.c)); if(noGeo.length) iss.push('좌표없음:'+noGeo.map(x=>x.ko).join('|'));
      const odd=sp.filter(x=>ODD.test(x.ko)); if(odd.length) iss.push('이상한곳:'+odd.map(x=>x.ko).join('|'));
      if(th!=='best'&&th!=='cafe'){const mis=sp.filter(x=>!x.o.th.has(th)); if(mis.length) iss.push('테마밖:'+mis.map(x=>x.ko).join('|'));}
      const names=sp.map(x=>x.ko); if(new Set(names).size<names.length) iss.push('중복');
      out.push({id:d.id,nm:d.ko,th,km:c.km,stops:c.stops.map(x=>(x.k==='spot'?'📍':x.k==='meal'?'🍽':x.k==='cafe'?'☕':x.k==='act'?'🎟':'·')+(x.ko||x.nm)).join(' / '),iss});
    }
    // 2일 채우기
    try{ state.dest=d.id; state.origin=d.id==='seoul'?'busan':'seoul'; state.nights=1; for(const th of ths.slice(0,2)){ const days=rtFromTheme(th); const all=days.flat().filter(x=>x.k==='s'||x.k==='u').map(x=>x.t); const dup=all.filter((x,i)=>all.indexOf(x)!==i);
      const d2=(days[1]||[]).filter(x=>x.k==='s'||x.k==='u').length; out.push({id:d.id,nm:d.ko,fill:th,d1:days[0].map(x=>x.t).join(' / '),d2:(days[1]||[]).map(x=>x.t).join(' / '),iss:[...(dup.length?['날간중복:'+dup.join('|')]:[]),...(d2===0?['2일째명소0']:[])]}); } }catch(e){out.push({id:d.id,fillErr:String(e)});}
  }
  return out;});
require('fs').writeFileSync('/tmp/audit/ac206.json',JSON.stringify(res,null,1));
const bad=res.filter(r=>r.err||r.fillErr||r.none||(r.iss&&r.iss.length));console.log('rows',res.length,'withIssues',bad.length,'errs',errs.length);
const cnt={};res.forEach(r=>(r.iss||[]).forEach(i=>{const k=i.split(/[:0-9]/)[0];cnt[k]=(cnt[k]||0)+1}));console.log(cnt);
console.log('none',res.filter(r=>r.none).map(r=>r.nm).join(','));console.log('errs',res.filter(r=>r.err||r.fillErr).slice(0,5));
await b.close()})();
