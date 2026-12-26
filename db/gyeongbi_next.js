/* v281 구간별 경비 쪽: 지금 시각(한국) 기준 다음 버스. 시각은 같은 쪽의 시간표(details.tt)에서 읽음. 스크립트가 안 돌면 첫차·막차가 그대로 보임 */
(() => {
  const box = document.querySelector('.nx'); if (!box) return;
  const T = [...document.querySelectorAll('details.tt dl')].map(dl => { const out = []; let h = 0;
    for (const e of dl.children) { if (e.tagName === 'DT') h = parseInt(e.textContent, 10); else (e.textContent.match(/\d+/g) || []).forEach(m => out.push(h * 60 + +m)); } return out.sort((a, b) => a - b); });
  const f = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const show = () => { const p = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date()), v = k => +p.find(x => x.type === k).value, now = v('hour') * 60 + v('minute');
    box.querySelector('b').textContent = `다음 버스 (지금 ${f(now)})`;
    box.querySelectorAll('dd').forEach((dd, i) => { const t = T[i]; if (!t || !t.length) return; const a = t.filter(x => x >= now).slice(0, 3), left = a.length ? a[0] - now : 0;
      dd.textContent = a.length ? a.map(f).join(' · ') : `오늘은 끝났어요. 내일 ${f(t[0])}`;
      if (a.length && left < 60) { const s = document.createElement('small'); s.textContent = left ? `${left}분 뒤` : '지금 출발'; dd.prepend(s, ' '); } }); };
  show(); setInterval(show, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); });
})();
