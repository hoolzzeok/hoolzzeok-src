/* v281 구간별 경비 쪽: 지금 시각(한국) 기준 다음 버스. 시각은 같은 쪽의 시간표(details.tt)에서 읽음. 스크립트가 안 돌면 첫차·막차가 그대로 보임 */
(() => {
  const box = document.querySelector('.nx'); if (!box) return;
  /* v293: 외국어 구간 쪽도 같이 씀. 거기 시간표는 .tm 안의 '06:00' 꼴이고, 말은 .nx의 data-*에서 읽음 */
  const S = {n: '다음 버스 (지금 {t})', l: '{m}분 뒤', w: '지금 출발', z: '오늘은 끝났어요. 내일 {t}', ...box.dataset};
  const T = [...document.querySelectorAll('details.tt dl, details.tt .tm')].map(dl => { const out = []; let h = 0;
    if (dl.tagName !== 'DL') for (const m of dl.textContent.matchAll(/(\d\d):(\d\d)/g)) out.push(m[1] * 60 + +m[2]);
    else for (const e of dl.children) { if (e.tagName === 'DT') h = parseInt(e.textContent, 10); else (e.textContent.match(/\d+/g) || []).forEach(m => out.push(h * 60 + +m)); } return out.sort((a, b) => a - b); });
  const f = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const show = () => { const p = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date()), v = k => +p.find(x => x.type === k).value, now = v('hour') * 60 + v('minute');
    box.querySelector('b').textContent = S.n.replace('{t}', f(now));
    box.querySelectorAll('dd').forEach((dd, i) => { const t = T[i]; if (!t || !t.length) return; const a = t.filter(x => x >= now).slice(0, 3), left = a.length ? a[0] - now : 0;
      dd.textContent = a.length ? a.map(f).join(' · ') : S.z.replace('{t}', f(t[0]));
      if (a.length && left < 60) { const s = document.createElement('small'); s.textContent = left ? S.l.replace('{m}', left) : S.w; dd.prepend(s, ' '); } }); };
  show(); setInterval(show, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); });
})();
