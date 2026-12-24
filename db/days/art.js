// v276 공휴일·명절 소품. 200×200 캐릭터 좌표. back = 얼굴 뒤, front = 얼굴 앞. 잉크 선 굵기 7은 캐릭터와 같음
const K = '#1B2230', S = `stroke="${K}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`, s = (w) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const petals = (n, d) => Array.from({length: n}, (_, i) => `<g transform="rotate(${360 / n * i})">${d}</g>`).join('');
const flower = {   // 무궁화: 분홍 다섯 잎, 붉은 가운데, 노란 꽃술
  mugung: `<g transform="translate(152 56) scale(1.05)">${petals(5, `<path d="M0 -4C-17 -10 -17 -32 0 -34C17 -32 17 -10 0 -4Z" fill="#F7B9D3" ${s(5)}/>`)}${petals(5, `<path d="M0 -4V-17" stroke="#C42B5B" stroke-width="6" stroke-linecap="round"/>`)}<circle r="6.5" fill="#FFD75E" ${s(3)}/></g>`,
  carnation: `<g transform="translate(150 158)"><path d="M0 14V34M0 26Q12 20 16 12" fill="none" stroke="#2E7D4F" stroke-width="7" stroke-linecap="round"/><path d="M-26 -6L-20 -20L-10 -16L-4 -28L5 -18L16 -24L18 -11L28 -5L18 6Q10 18 0 18Q-10 18 -18 6Z" fill="#E5484D" ${s(6)}/><path d="M-12 -2Q-6 6 0 -2Q6 6 12 -2" fill="none" stroke="#A3242B" stroke-width="5" stroke-linecap="round"/></g>`,
  chrys: `<g transform="translate(150 158)"><path d="M0 14V34" stroke="#2E7D4F" stroke-width="7" stroke-linecap="round"/>${petals(12, `<path d="M0 -4C-7 -10 -6 -24 0 -26C6 -24 7 -10 0 -4Z" fill="#FFFFFF" ${s(4)}/>`)}<circle r="7" fill="#F2D479" ${s(3)}/></g>`
};
const ART = {
  xmas: {front: `<path d="M56 44C64 10 98 -14 134 -8C158 -4 172 16 174 40C160 26 150 22 142 24C146 32 147 38 146 44Z" fill="#E5484D" ${S}/><rect x="44" y="36" width="114" height="24" rx="12" fill="#FFFFFF" ${S}/><circle cx="174" cy="44" r="13" fill="#FFFFFF" ${S}/>`},
  newyear: {front: `<path d="M100 -26L138 46Q100 60 62 46Z" fill="#FFC83D" ${S}/><path d="M84 6L122 16M73 28L133 38" stroke="#33409F" stroke-width="9" stroke-linecap="round"/><path d="M62 46Q100 60 138 46" fill="none" ${S}/><circle cx="100" cy="-26" r="11" fill="#E5484D" ${S}/>`},
  seollal: {front: `<path d="M72 44L77 -8Q100 -18 123 -8L128 44Z" fill="#2B3350" stroke="#F3EDDC" stroke-width="5" stroke-linejoin="round"/><path d="M73 34Q100 44 127 34" fill="none" stroke="#9BA8F5" stroke-width="5"/><ellipse cx="100" cy="46" rx="74" ry="14" fill="#2B3350" stroke="#F3EDDC" stroke-width="5"/><path d="M74 38Q100 50 126 38L128 46Q100 56 72 46Z" fill="#2B3350"/>`},
  moon: {back: `<circle cx="100" cy="100" r="96" fill="#1D2659"/><circle cx="100" cy="88" r="80" fill="#FFD75E"/><circle cx="44" cy="62" r="9" fill="#F2C23C"/><circle cx="160" cy="104" r="7" fill="#F2C23C"/><circle cx="148" cy="36" r="10" fill="#F2C23C"/><circle cx="66" cy="28" r="6" fill="#F2C23C"/>`},
  mugung: {front: flower.mugung},
  labor: {front: `<path d="M66 44Q64 2 100 0Q136 2 134 44Z" fill="#F2D08A" ${S}/><path d="M65 34Q100 48 135 34L134 46Q100 58 66 46Z" fill="#E5484D" ${s(5)}/><path d="M22 52Q60 34 66 44Q100 58 134 44Q140 34 178 52Q100 82 22 52Z" fill="#F2D08A" ${S}/>`},
  children: {front: `<path d="M54 52Q56 12 100 10Q144 12 146 52Q100 66 54 52Z" fill="#33B8A6" ${S}/><path d="M84 12Q78 34 82 56M116 12Q122 34 118 56" fill="none" ${s(5)}/><path d="M85 13Q100 9 115 13Q121 34 117 56Q100 59 83 56Q79 34 85 13Z" fill="#FFC83D" ${s(5)}/><path d="M100 10V-6" ${S}/><path d="M100 -8C82 -26 62 -20 62 -10C62 0 84 2 100 -8C116 -26 138 -20 138 -10C138 0 116 2 100 -8Z" fill="#E5484D" ${S}/>`},
  carnation: {front: flower.carnation},
  chrys: {front: flower.chrys},
  buddha: {front: `<path d="M100 54C78 50 52 40 46 18C62 16 76 24 84 34C80 14 88 -6 100 -16C112 -6 120 14 116 34C124 24 138 16 154 18C148 40 122 50 100 54Z" fill="#F59AC0" ${S}/><path d="M84 34C88 44 94 50 100 54C106 50 112 44 116 34" fill="none" ${s(6)}/><path d="M100 -4V28" stroke="#FBD0E1" stroke-width="7" stroke-linecap="round"/>`},
  dano: {front: `<g transform="translate(150 180) rotate(18)"><path d="M0 0L-46 -30Q-34 -66 0 -68Q34 -66 46 -30Z" fill="#FFFFFF" ${S}/><path d="M-40 -34Q-28 -54 0 -56Q28 -54 40 -34" fill="none" stroke="#33B8A6" stroke-width="9"/><path d="M0 0L-24 -54M0 0V-62M0 0L24 -54" ${s(4)}/><circle r="6" fill="#E5484D" ${s(4)}/></g>`},
  hangul: {front: `<g class="hz-hh"><path d="M78 -46H122M52 -18H148" fill="none" stroke-width="20" stroke-linecap="round"/></g>`},
  dongji: {front: `<g transform="translate(144 164)"><path d="M-10 -34q-6 -8 0 -16M10 -34q-6 -8 0 -16" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/><path d="M-40 -14H40Q38 24 12 28H-12Q-38 24 -40 -14Z" fill="#FFFFFF" ${S}/><ellipse cx="0" cy="-14" rx="40" ry="11" fill="#8E2F3C" ${S}/><circle cx="-14" cy="-16" r="6" fill="#FFF7EA"/><circle cx="6" cy="-12" r="6" fill="#FFF7EA"/><circle cx="20" cy="-18" r="5" fill="#FFF7EA"/></g>`}
};
module.exports = ART;
