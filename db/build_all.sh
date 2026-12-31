#!/bin/bash
# 사이트 전체 빌드: 본문 + 검색용 경비 페이지. 결과는 /home/claude/www.hoolzzeok.com
set -e
OUT=${1:-/home/claude/www.hoolzzeok.com}
cd /home/claude/hoolzzeok_db
# 자동 갱신(GitHub Actions)이 받아 둔 최신 공공데이터가 있으면 먼저 가져옴 → 수동 빌드가 옛 날씨로 덮어쓰지 않게
if [ -z "${SKIP_SYNC:-}" ] && [ -d "$OUT/.github/srcdata" ]; then cp -r "$OUT/.github/srcdata/." /home/claude/hoolzzeok_db/ && python3 crowd/build_qtdata.py >/dev/null; fi
python3 fx/apply_fx.py /home/claude/hoolzzeok_site/index.html   # v170 환율(fx.json → FX 줄, 멱등)
python3 fuel/apply_fuel.py /home/claude/hoolzzeok_site/index.html   # v223 시도별 기름값(fuel.json → FUEL 줄, 멱등)
python3 toll/apply_toll.py /home/claude/hoolzzeok_site/index.html   # v224 지역끼리 통행료(toll.json → TOLL 줄, 멱등)
python3 road/apply_road.py /home/claude/hoolzzeok_site/index.html   # v306 지역끼리 실제 도로 거리(road_raw.json → ROAD 줄, 멱등)
python3 road/apply_spots.py /home/claude/hoolzzeok_site/index.html   # v307 명소 사이 실제 거리·전철 요금표(spots_raw.json·rail_raw.json → SPOTKM·METRO 줄, 멱등)
python3 road/course_legs.py apply /home/claude/hoolzzeok_site/index.html   # v307 추천 코스의 이동·도착 시각·택시비를 실제 길로(course_raw.json, 멱등)
python3 tago/apply_bus_tt.py /home/claude/hoolzzeok_site/index.html   # v225 버스 시간표·실제 요금(bus_tt.json → BUS_TT·BUS_REAL 줄, 멱등)
python3 tago/apply_checked.py /home/claude/hoolzzeok_site/index.html   # v303 정부 자료에 없는 시외버스 구간의 확인한 요금(fares_checked.json → BUS_REAL, 멱등)
python3 air/apply_air_ship.py /home/claude/hoolzzeok_site/index.html   # v228 비행기·배 시간표·배 통제 기록(air_tt·ship_tt·ship_hist → AIR_TT·SHIP_TT 줄, 멱등)
python3 acts/apply_acts.py /home/claude/hoolzzeok_site/index.html   # v309 체험 값 바로잡기·외국어 이름(names.tsv → ACTS·ACT_NM 줄, 멱등)
python3 monthly/apply_month.py /home/claude/hoolzzeok_site/index.html   # v233 외국인 '이달의 한국' 최신 호(승인·공개일 지난 것) → KTM 줄(멱등)
python3 tidy_data.py /home/claude/hoolzzeok_site/index.html   # v132 공공데이터 글 다듬기(멱등)
NODE_PATH=$(npm root -g) node gen_zhtw.cjs /home/claude/hoolzzeok_site/index.html   # v133 번체 사전(멱등)
python3 build_www.py "$OUT"
NODE_PATH=$(npm root -g) node build_seo.js "$OUT"
NODE_PATH=$(npm root -g) node build_og.js "$OUT"   # v264 경비 페이지마다 공유 미리보기 그림(출발→도착·1인 경비). 실패해도 계속
NODE_PATH=$(npm root -g) node build_trip.js "$OUT"
NODE_PATH=$(npm root -g) node monthly/build_month.js "$OUT"   # v233 이달의 한국 월간 페이지(영·일·간체·번체), 사이트맵에 덧붙임 · v279: 나라별 홈(build_guide)이 이달의 한국 링크를 넣을 수 있게 먼저
NODE_PATH=$(npm root -g) node build_guide.js "$OUT"   # v249 외국인 교통(A to B)·하루 경비 페이지(영·일·번체), 사이트맵에 덧붙임
NODE_PATH=$(npm root -g) node build_essentials.js "$OUT"   # v253 외국인 첫 여행 필수 안내(영·일·번체·간체), 사실은 guide/essentials_facts.json
NODE_PATH=$(npm root -g) node build_airport.js "$OUT"   # v281 외국인 공항에서 시내 가는 법(7개 언어), 사실은 guide/airport_facts.json
NODE_PATH=$(npm root -g) node build_daytrips.js "$OUT"   # v285 외국인 서울·부산 근교 당일치기(영·일·번체·간체), 사실은 guide/daytrip_facts.json
NODE_PATH=$(npm root -g) node build_seollal.js "$OUT"   # v286 설 연휴(한국어 /seollal/, 외국어 korea-lunar-new-year), 사실은 guide/seollal_facts.json. 연휴가 끝나면 저절로 '끝났어요'로 바뀜
NODE_PATH=$(npm root -g) node build_blossom.js "$OUT"   # v287 벚꽃(한국어 /beotkkot/, 외국어 korea-cherry-blossom), 사실은 guide/blossom_facts.json. 예보가 나오면 forecast를 채움
NODE_PATH=$(npm root -g) node build_when.js "$OUT"   # v288 언제 가면 좋나(외국어 best-time-to-visit-korea), 황금연휴(한국어 /yeonhyu/). 날씨·연휴·금액은 사이트 자료에서
NODE_PATH=$(npm root -g) node build_og_trip.js "$OUT" || true   # v283 일정 쪽마다 공유 그림(사진+제목). 글·사진이 같으면 다시 안 그림. v285: 당일치기 쪽도 그려서 그 뒤로 옮김
python3 build_nav.py "$OUT"   # v279 안내 쪽 위치 표시(홈 › 구분)·첫 한국 여행 안내 링크, 구조화 데이터 BreadcrumbList
python3 build_legal.py "$OUT"
python3 sitemap_dates.py "$OUT"   # v277 사이트맵·구조화 데이터 수정일 = 내용이 정말 바뀐 날(.github/seo/lastmod.json에 기록)
python3 build_headers.py "$OUT"   # v142 보안 헤더(CSP 해시)·라이브러리 사본. 반드시 마지막
# v309: 배포된 판(HEAD)에 있던 쪽 주소가 이번 빌드에서 사라졌으면 멈춤(구글이 아는 주소를 잃지 않게). 일부러 없앨 때는 ALLOW_DROP=1
if [ -z "${ALLOW_DROP:-}" ] && git -C "$OUT" rev-parse HEAD >/dev/null 2>&1; then
  LOST=$(git -C "$OUT" ls-tree -r --name-only HEAD | grep 'index\.html$' | while read -r f; do [ -f "$OUT/$f" ] || echo "$f"; done)
  if [ -n "$LOST" ]; then
    if [ -n "${GITHUB_ACTIONS:-}" ]; then echo "주의: 사라진 쪽을 옛 판으로 되살림 $LOST"; for f in $LOST; do git -C "$OUT" checkout HEAD -- "$f"; done   # 자동 갱신은 멈추지 않음
    else echo "실패: 사라진 쪽 $LOST"; exit 1; fi
  fi
fi
