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
export SKIP_SYNC=1   # 방금 받은 데이터가 최신이므로 build_all의 가져오기 생략
cd "$SRC/db"
log "날씨"; (cd weather && python3 fetch_weather.py | tail -1)
log "환율"; (cd fx && python3 fetch_fx.py | tail -1) || echo "  환율 받기 실패 → 이전 값 유지"   # v170 서울외국환중개 매매기준율(실패해도 배포는 계속)
log "기름값"; (cd fuel && python3 fetch_fuel.py | tail -1) || echo "  기름값 받기 실패 → 이전 값 유지"   # v223 오피넷 시도별 평균(OPINET_KEY 없으면 건너뜀)
log "버스 시간표"; (cd tago && python3 fetch_bus_tt.py | tail -1) || echo "  버스 시간표 받기 실패 → 이전 값 유지"   # v225 TAGO 고속·시외 '내일' 운행표(오늘~모레만 나와서 매일)
log "비행기 시간표"; (cd air && python3 fetch_air_tt.py | tail -1) || echo "  비행기 시간표 받기 실패 → 이전 값 유지"   # v228 한국공항공사 '내일' 운항편
[ -f ship/ship_hist.json ] || cp "$WWW/.github/srcdata/ship/ship_hist.json" ship/ 2>/dev/null || true   # v228 배 통제 기록은 날마다 쌓으므로 지난 것을 가져와 이어 씀
log "배 시간표"; (cd ship && python3 fetch_ship_tt.py | tail -1) || echo "  배 시간표 받기 실패 → 이전 값 유지"   # v228 해양교통안전공단 '내일' 운항표 + 어제까지 통제 기록
[ -f toll/toll.json ] || cp "$WWW/.github/srcdata/toll/toll.json" toll/ 2>/dev/null || true   # v224 통행료는 28일마다만 받으므로 지난 값을 가져다 씀
if [ "$MODE" = weekly ]; then
  log "통행료"; (cd toll && if [ -z "${EX_KEY:-}" ]; then echo "  도로공사 키 없음, 그대로"; elif python3 -c "import json,datetime,sys;d=json.load(open('toll.json'))['date'];sys.exit(0 if (datetime.date.today()-datetime.date.fromisoformat(d)).days<28 else 1)" 2>/dev/null; then echo "  28일 안 지남, 그대로"; else python3 fetch_toll.py ../../site/index.html | tail -1; fi) || echo "  통행료 받기 실패 → 이전 값 유지"   # v224 한국도로공사(약 10분)
  log "혼잡 예측"; (cd crowd && python3 fetch_crowd.py | tail -1) || echo "  혼잡 받기 실패 → 이전 값 유지"
  log "KTX"; (cd train && cp train.json /tmp/train.bak 2>/dev/null; python3 fetch_train.py | tail -1) || { echo "  KTX 받기 실패 → 이전 값 유지"; cp /tmp/train.bak train/train.json 2>/dev/null || true; }   # 2026-12-07: 하나 실패로 주간 갱신 전체가 멈추지 않게
  Y=$(TZ=Asia/Seoul date +%Y); log "공휴일"; (cd holiday && python3 fetch_holiday.py "$Y" "$((Y+1))" | head -1) || echo "  공휴일 받기 실패 → 이전 값 유지"
fi
python3 crowd/build_qtdata.py
log "사이트 만들기"; bash build_all.sh "$WWW" | tail -1
log "점검"
cd "$SRC/tests"
R1=$(timeout 1500 node qt4.js 2>&1 | grep -v '^    at' | grep 'checked' | tail -1 || true)
R2=$(timeout 400 node csp.js 2>&1 | grep 'VIOLATIONS' || true)
echo "  $R1 / $R2"
echo "$R1" | grep -q 'bad 0' && echo "$R2" | grep -q 'VIOLATIONS 0' || { echo "실패: 점검 통과 못 함 → 배포 안 함"; exit 3; }
safe(){ # 커밋 직전: 인증키 값 자체가 섞였으면 중단
  if git diff --cached -U0 | grep -qF -- "$DATA_KEY" || git diff --cached -U0 | grep -qF -- "$TOURAPI_KEY" || { [ -n "${OPINET_KEY:-}" ] && git diff --cached -U0 | grep -qF -- "$OPINET_KEY"; } || { [ -n "${EX_KEY:-}" ] && git diff --cached -U0 | grep -qF -- "$EX_KEY"; }; then echo "실패: 인증키가 파일에 섞임 → 커밋 안 함"; git reset -q; exit 4; fi; }
[ "$DRY" = --dry ] && { echo "점검 통과(--dry라 배포 안 함)"; exit 0; }
if [ "${SKIP_SRC_PUSH:-}" = 1 ]; then   # GitHub Actions: 원본 저장소엔 못 올리므로 받은 데이터를 사이트 저장소에 같이 보관(다음 수동 빌드가 이걸 씀)
  mkdir -p "$WWW/.github/srcdata"; for f in weather/weather.json fx/fx.json fuel/fuel.json toll/toll.json tago/bus_tt.json air/air_tt.json ship/ship_tt.json ship/ship_hist.json crowd/crowd.json crowd/crowd_names.json holiday/holidays.json train/train.json; do
    mkdir -p "$WWW/.github/srcdata/$(dirname $f)"; if [ -f "$SRC/db/$f" ]; then cp "$SRC/db/$f" "$WWW/.github/srcdata/$f"; fi; done
fi
cd "$WWW"; git add -A; safe
if git diff --cached --quiet; then echo "바뀐 것 없음"; else
  git -c user.name="hoolzzeok-bot" -c user.email="hoolzzeok-bot@users.noreply.github.com" commit -q -m "자동 갱신($MODE): 공공데이터 $(TZ=Asia/Seoul date +%F)"; { git push -q origin HEAD 2>/dev/null || { git pull -q --rebase origin "$(git rev-parse --abbrev-ref HEAD)" && git push -q origin HEAD; }; } 2>&1 | grep -v 'moved\|new location' || true; log "배포함 $(git rev-parse --short HEAD)"; fi
[ "${SKIP_SRC_PUSH:-}" = 1 ] && { echo "완료"; exit 0; }
cd "$SRC"; git add -A; safe
if ! git diff --cached --quiet; then git -c user.name="hoolzzeok-bot" -c user.email="hoolzzeok-bot@users.noreply.github.com" commit -q -m "자동 갱신($MODE) 데이터 $(TZ=Asia/Seoul date +%F)"; git -c push.negotiate=true push -q origin HEAD 2>&1 | grep -v 'moved\|new location' || true; fi
echo "완료"
