# 이달의 한국 (This month in Korea) — 외국인 월간 (v233, 2026-12-08 CEO 결정)

## 흐름
1. 매달 20일 예약 작업: `node monthly/candidates.js YYYY-MM`로 축제·제철·기후 후보 → '지금 뜨는 것'은 뉴스·공식 발표 2~3곳 확인 → `YYYY-MM.json`(approved:false) 작성·커밋 → CEO에게 예/아니오
2. CEO 승인 → `approved: true`로 커밋
3. 공개일(pub, 보통 전달 26일) 아침 자동 갱신이 빌드: 외국어 첫 화면 카드 + `/{en,ja,zh-cn,zh-tw}/korea-this-month/YYYY-MM/` + 사이트맵
4. 인스타 카드: `MONTH_INCLUDE_DRAFT=1 MONTH_CALC_OUT=/tmp/c.json node monthly/build_month.js /tmp/preview` 뒤 `python3 monthly/make_cards.py monthly/YYYY-MM.json /tmp/cards en /tmp/c.json`

## 파일 형식 `YYYY-MM.json`
```json
{
  "ym": "2027-01",
  "pub": "2026-12-26",
  "approved": false,
  "title": {"en": "January 2027", "ja": "2027年1月", "zh": "2027年1月"},
  "lede": {"en": "…", "ja": "…", "zh": "…"},
  "items": [
    {"k": "fest", "dest": "hwacheon", "when": "2027-01-09~2027-01-31",
     "t": {"en": "…", "ja": "…", "zh": "…"},
     "d": {"en": "…", "ja": "…", "zh": "…"},
     "src": [["주최 누리집", "https://…"], ["기사", "https://…"]]}
  ]
}
```
- k: fest(축제) · food(제철) · trend(지금 뜨는 것) · weather(날씨·옷차림) · data(숫자로 보기) · tip(알아 둘 것: 교통·면세·입국 제도)
- dest: 사이트 시·군 id(없으면 경비·Plan it 없이). 경비는 계산기에서 자동(서울 출발 1박 2일 보통, 2인 1실 1인)
- zh는 간체로 씀 → 번체(zh-tw)는 opencc로 자동
- 칸 6~8개. 항목마다 src 2개 이상(축제는 주최 공식 + 1곳)

## 지킬 것
- 사람 얼굴·연예인 이름을 광고처럼 쓰지 않음(부정경쟁방지법 제2조 제1호 타목). 공연·행사는 사실 안내만
- 남의 로고·사진 안 씀. 기사 문장 옮기지 않고 우리 말로 + 출처 링크
- 확인 못 한 소문·논란·정치·사건사고 넣지 않음
- 제휴 링크를 넣으면 칸 위에 그 나라 말로 표시(표시광고법)

## 시험
- 시험용 호: `db/monthly/test/2026-12.json`(승인됨·공개일 지남, 'TEST' 표시). 실제 빌드에는 안 들어감(하위 폴더라)
- 임시 폴더로 시험: `cp -r www /tmp/wtest && MONTH_DIR=db/monthly/test SKIP_SYNC=1 bash build_all.sh /tmp/wtest` → **끝나면 `python3 monthly/apply_month.py site/index.html`(환경변수 없이)로 KTM 줄을 원래대로** 돌릴 것
