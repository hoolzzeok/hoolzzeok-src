#!/bin/bash
# 훌쩍 자동 갱신: 공공데이터 다시 받기 → 사이트 만들기 → 점검 → (통과하면) 배포
# 쓰는 법: bash refresh.sh daily|weekly [--dry]   (DATA_KEY·TOURAPI_KEY 환경변수 필요. 키는 화면·파일에 쓰지 않음)
#   daily : 기상청 날씨 + 환율(서울외국환중개)
#   weekly: 날씨 + 관광지 혼잡 예측 + KTX 시간표 + 공휴일
# 점검(딸깍 950개, 보안 헤더 위반 0)에서 하나라도 실패하면 배포하지 않고 멈춤.
set -euo pipefail
MODE=${1:-daily}; DRY=${2:-}
SRC=$(cd "$(dirname "$0")" && pwd)
WWW=${WWW:-/home/claude/www.hoolzzeok.com}
log(){ echo "[$(TZ=Asia/Seoul date +%H:%M)] $*"; }
TOURAPI_KEY=${TOURAPI_KEY:-${DATA_KEY:-}}; export TOURAPI_KEY   # 두 키는 같은 data.go.kr 일반 인증키
[ -n "${DATA_KEY:-}" ] && [ -n "${TOURAPI_KEY:-}" ] || { echo "실패: 환경변수 DATA_KEY·TOURAPI_KEY 없음"; exit 2; }
[ -d "$WWW/.git" ] || { echo "실패: 사이트 저장소($WWW) 없음"; exit 2; }
# 스크립트들이 쓰는 고정 경로
for p in hoolzzeok_db:db hoolzzeok_site:site tests:tests; do
  t=/home/claude/${p%%:*}; s=$SRC/${p##*:}
  if [ -L "$t" ] || [ ! -e "$t" ]; then ln -sfn "$s" "$t"; elif [ "$(readlink -f "$t")" != "$s" ]; then echo "실패: $t 가 이미 있음(다른 폴더)"; exit 2; fi
done
npm ls -g opencc-js >/dev/null 2>&1 || npm i -g opencc-js@1.0.5 >/dev/null 2>&1
npm ls -g esbuild >/dev/null 2>&1 || npm i -g esbuild@0.28.2 >/dev/null 2>&1 || true   # v278 첫 화면 파일 줄이기(없어도 만들어짐)
export SKIP_SYNC=1   # 방금 받은 데이터가 최신이므로 build_all의 가져오기 생략
# v265: GitHub Actions에선 원본 저장소의 데이터가 오래됨(사람이 올릴 때만 바뀜). 지난 갱신이 사이트 저장소에 보관한 데이터를 먼저 깔고 시작
#  → 주간에만 받는 혼잡·KTX·공휴일이 다음 날 매일 갱신에서 옛 값(12/07)으로 되돌아가던 것(12/14 주간 값이 같은 날 낮에 사라짐),
#    이번에 못 받은 매일 데이터도 '두 주 전 값'이 아니라 '직전 값'을 씀
if [ "${SKIP_SRC_PUSH:-}" = 1 ] && [ -d "$WWW/.github/srcdata" ]; then cp -r "$WWW/.github/srcdata/." "$SRC/db/"; fi
cd "$SRC/db"
# v313: 날씨 서버 하나가 응답하지 않아 하루치 갱신이 통째로 멈췄음(2027-01-02). 이제 무엇을 못 받아도 이전 값으로 이어 가고, 못 받은 것은 끝에 적음.
#  공공데이터포털이 통째로 멈추면 하나씩 매달리지 않고 건너뜀. 자료마다 시간 제한(timeout)을 둬 작업 제한 75분을 넘지 않게 함
MISS=/tmp/hz_miss.txt; : > "$MISS"
miss(){ echo "  $1 받기 실패 → 이전 값 유지"; echo "$1" >> "$MISS"; }
portal(){ local i; for i in 1 2 3; do curl -s -m 25 -o /dev/null "${PORTAL:-https://apis.data.go.kr/}" && return 0; if [ "$i" -lt 3 ]; then sleep "${PORTAL_WAIT:-40}"; fi; done; return 1; }
DATA_END=$((SECONDS + 2640))   # 자료 받기는 다 합쳐 44분까지(만들기·점검 약 25분을 더해 75분 안)
T(){ local m=$1 r=$((DATA_END - SECONDS)); shift; [ "$r" -ge 15 ] || r=15; [ "$r" -ge "$m" ] || m=$r; timeout "$m" "$@"; }
UP=1; portal || { UP=0; echo "공공데이터포털" >> "$MISS"; echo "  공공데이터포털이 응답하지 않음 → 거기서 받는 자료는 모두 이전 값 유지"; }
if [ "$UP" = 1 ]; then log "날씨"; (cd weather && T 420 python3 fetch_weather.py 2>&1 | tail -1) || miss "날씨"; fi
log "환율"; (cd fx && python3 fetch_fx.py | tail -1) || miss "환율"   # v170 서울외국환중개 매매기준율(실패해도 배포는 계속)
log "기름값"; (cd fuel && python3 fetch_fuel.py | tail -1) || miss "기름값"   # v223 오피넷 시도별 평균(OPINET_KEY 없으면 건너뜀)
# v311: 같은 서버(공공데이터포털)에는 차례로 물음. v310에서 한꺼번에 물었더니 버스 시간표가 더 느려지고(13→20분) 김포→제주 107편과 배 시간표가 빠졌음(2027-01-01 저녁). 통행료(도로공사 서버)만 같이 받음. 기록은 끝난 뒤 차례대로 보여 줌
PAR=$(mktemp -d)
[ -f tago/bus_all.json ] || cp "$WWW/.github/srcdata/tago/bus_all.json" tago/ 2>/dev/null || true
[ -f ship/ship_hist.json ] || cp "$WWW/.github/srcdata/ship/ship_hist.json" ship/ 2>/dev/null || true   # v228 배 통제 기록은 날마다 쌓으므로 지난 것을 가져와 이어 씀
[ -f toll/toll.json ] || cp "$WWW/.github/srcdata/toll/toll.json" toll/ 2>/dev/null || true   # v224 통행료는 28일마다만 받으므로 지난 값을 가져다 씀
get_bus(){ log "버스 시간표"; (cd tago && T 1500 python3 fetch_bus_tt.py | tail -1) || miss "버스 시간표"; }   # v225 TAGO 고속·시외 '내일' 운행표(오늘~모레만 나와서 매일)
get_busall(){ log "전국 버스 요금"; (cd tago && BUS_ALL_SEC=360 T 600 python3 fetch_bus_all.py | tail -1) || miss "전국 버스 요금"; }   # v305 하루 3,000번씩 이어서 받아 며칠에 한 바퀴(v311: 하루 최대 6분)
get_airship(){ log "비행기 시간표"; (cd air && T 600 python3 fetch_air_tt.py | tail -1) || miss "비행기 시간표"   # v228 한국공항공사 '내일' 운항편
  log "배 시간표"; (cd ship && T 600 python3 fetch_ship_tt.py | tail -1) || miss "배 시간표"   # v228 해양교통안전공단 '내일' 운항표 + 어제까지 통제 기록
}
get_toll(){ log "통행료"; (cd toll && if [ -z "${EX_KEY:-}" ]; then echo "  도로공사 키 없음, 그대로"; elif python3 -c "import json,datetime,sys;j=json.load(open('toll.json'));d=j['date'];sys.exit(0 if j.get('v')==3 and (datetime.date.today()-datetime.date.fromisoformat(d)).days<28 else 1)" 2>/dev/null; then echo "  28일 안 지남, 그대로"; else python3 fetch_toll.py ../../site/index.html | tail -1; fi) || miss "통행료"   # v224 한국도로공사(약 10분)
}
get_week(){ log "혼잡 예측"; (cd crowd && T 900 python3 fetch_crowd.py | tail -1) || miss "혼잡"
  log "KTX"; (cd train && cp train.json /tmp/train.bak 2>/dev/null; T 900 python3 fetch_train.py | tail -1) || { miss "KTX"; cp /tmp/train.bak train/train.json 2>/dev/null || true; }   # 2026-12-07: 하나 실패로 주간 갱신 전체가 멈추지 않게
  Y=$(TZ=Asia/Seoul date +%Y); log "공휴일"; (cd holiday && T 300 python3 fetch_holiday.py "$Y" "$((Y+1))" | head -1) || miss "공휴일"
}
get_data(){ [ "$UP" = 1 ] || return 0; get_airship; get_bus; get_busall; if [ "$MODE" = weekly ]; then get_week; fi; }
JOBS="get_data"; [ "$MODE" = weekly ] && JOBS="$JOBS get_toll"
for j in $JOBS; do ( $j ) > "$PAR/$j" 2>&1 & done
wait || true
for j in $JOBS; do cat "$PAR/$j"; done; rm -rf "$PAR"
# v273: 쓰는 사람이 적으면 데이터베이스(Supabase 무료)가 잠들고, 7일쯤 안 쓰면 멈춤 → 갱신 때마다 한 번 깨움(저장되는 값 없음). 실패해도 배포는 계속
DB=$(timeout 420 python3 supabase/wake.py 2>/dev/null | tail -1 || true)
python3 crowd/build_qtdata.py
log "사이트 만들기"; bash build_all.sh "$WWW" | tail -1
log "점검"
cd "$SRC/tests"
QL=""; if [ "$MODE" = daily ]; then if [ $(( 10#$(TZ=Asia/Seoul date +%j) % 2 )) = 0 ]; then QL=en; else QL=ja,zh,zt; fi; fi   # v311: 날마다 언어를 번갈아(짝숫날 영어, 홀숫날 일본어·중국어), 월요일엔 모두
(timeout 1500 node qt4.js $QL 2>&1 | grep -v '^    at' | grep 'checked' | tail -1 || true) > /tmp/r1.txt & QT=$!   # v310: 가장 오래 걸리는 점검은 나머지와 같이 돌림
R2=$(timeout 400 node csp.js 2>&1 | grep 'VIOLATIONS' || true)
R3=$(timeout 900 node prerender.js 2>&1 | tail -4 | cut -c1-300 || true)   # v278: 구글 2MB 한도, 미리 그린 첫 화면
R4=$(python3 "$SRC/db/seo_check.py" "$WWW" 2>&1 | grep -A2 -E '## (list price|table rows|cost tables|sitemap URL has no file)' || true)   # v277·v278: 숫자가 맞는지
R5=$(timeout 600 node guide_eq.js "$WWW" 40 2>&1 | tail -4 | cut -c1-300 || true)   # v280: 안내 쪽 금액 = 버튼을 누르면 나오는 금액
wait "$QT" || true; R1=$(cat /tmp/r1.txt)
echo "  $R1 / $R2 / $R3 / $R5 / ${DB:-DB 깨우기 결과 없음}"; [ -z "$R4" ] || echo "  $R4"
echo "$R1" | grep -q 'bad 0' && echo "$R2" | grep -q 'VIOLATIONS 0' && echo "$R3" | grep -q '틀림 0' && echo "$R5" | grep -q '틀림 0' && [ -z "$R4" ] || { echo "실패: 점검 통과 못 함 → 배포 안 함"; exit 3; }
safe(){ # 커밋 직전: 인증키 값 자체가 섞였으면 중단
  if git diff --cached -U0 | grep -qF -- "$DATA_KEY" || git diff --cached -U0 | grep -qF -- "$TOURAPI_KEY" || { [ -n "${OPINET_KEY:-}" ] && git diff --cached -U0 | grep -qF -- "$OPINET_KEY"; } || { [ -n "${EX_KEY:-}" ] && git diff --cached -U0 | grep -qF -- "$EX_KEY"; }; then echo "실패: 인증키가 파일에 섞임 → 커밋 안 함"; git reset -q; exit 4; fi; }
[ "$DRY" = --dry ] && { echo "점검 통과(--dry라 배포 안 함)"; exit 0; }
DATA_FILES="weather/weather.json fx/fx.json fuel/fuel.json toll/toll.json tago/bus_tt.json tago/bus_all.json tago/bus_days.json air/air_tt.json ship/ship_tt.json ship/ship_hist.json crowd/crowd.json crowd/crowd_names.json holiday/holidays.json train/train.json"
keep_data(){ [ "${SKIP_SRC_PUSH:-}" = 1 ] || return 0   # GitHub Actions: 원본 저장소엔 못 올리므로 받은 데이터를 사이트 저장소에 같이 보관(다음 수동 빌드가 이걸 씀)
  for f in $DATA_FILES; do if [ -f "$SRC/db/$f" ]; then mkdir -p "$WWW/.github/srcdata/$(dirname $f)"; cp "$SRC/db/$f" "$WWW/.github/srcdata/$f"; fi; done; }
bot_commit(){ git -c user.name="hoolzzeok-bot" -c user.email="hoolzzeok-bot@users.noreply.github.com" commit -q -m "자동 갱신($MODE): 공공데이터 $(TZ=Asia/Seoul date +%F)"; }
push_site(){   # v230: 갱신이 도는 사이에 사람이 사이트를 먼저 올리면 겹침(2026-12-08 실제로 겹쳐 하루치 데이터가 빠짐)
  # → 받은 데이터는 그대로 두고, 최신 원본·최신 사이트로 다시 만들어 올림(최대 3번). 예전처럼 rebase 하면 index.html이 늘 부딪힘
  local br i; br=$(git rev-parse --abbrev-ref HEAD)
  for i in 1 2 3; do
    if git push -q origin HEAD 2>/tmp/push.err; then return 0; fi
    grep -v 'moved\|new location' /tmp/push.err || true
    log "겹침 → 최신 원본으로 다시 만들기 ($i)"
    rm -rf /tmp/hzdata; for f in $DATA_FILES; do if [ -f "$SRC/db/$f" ]; then mkdir -p "/tmp/hzdata/$(dirname $f)"; cp "$SRC/db/$f" "/tmp/hzdata/$f"; fi; done
    (cd "$SRC" && git fetch -q --depth 1 origin HEAD 2>/dev/null && git reset -q --hard FETCH_HEAD) || echo "  원본 새로 받기 실패 → 있던 원본으로"
    for f in $DATA_FILES; do if [ -f "/tmp/hzdata/$f" ]; then cp "/tmp/hzdata/$f" "$SRC/db/$f"; fi; done
    git fetch -q --depth 1 origin "$br" 2>/dev/null || true; git reset -q --hard FETCH_HEAD
    (cd "$SRC/db" && python3 crowd/build_qtdata.py && bash build_all.sh "$WWW" | tail -1)
    (cd "$SRC/tests" && timeout 400 node csp.js 2>&1 | grep -q 'VIOLATIONS 0') || { echo "실패: 다시 만든 사이트가 보안 점검을 못 넘음 → 배포 안 함"; return 1; }
    keep_data; git add -A; safe
    if git diff --cached --quiet; then echo "바뀐 것 없음"; return 0; fi
    bot_commit
  done
  return 1
}
keep_data
[ ! -s "$MISS" ] || echo "  못 받은 자료: $(sort -u "$MISS" | paste -sd, -)"
cd "$WWW"; git add -A; safe
if git diff --cached --quiet; then echo "바뀐 것 없음"; else
  bot_commit; push_site || { echo "실패: 사이트에 올리지 못함"; exit 5; }; log "배포함 $(git rev-parse --short HEAD)"; fi
[ "${SKIP_SRC_PUSH:-}" = 1 ] && { echo "완료"; exit 0; }
cd "$SRC"; git add -A; safe
if ! git diff --cached --quiet; then git -c user.name="hoolzzeok-bot" -c user.email="hoolzzeok-bot@users.noreply.github.com" commit -q -m "자동 갱신($MODE) 데이터 $(TZ=Asia/Seoul date +%F)"; git -c push.negotiate=true push -q origin HEAD 2>&1 | grep -v 'moved\|new location' || true; fi
echo "완료"
