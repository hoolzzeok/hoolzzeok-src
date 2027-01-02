# 훌쩍 (hoolzzeok)

**어디 가지? 얼마 들지?** 출발지와 도착지만 고르면 국내 여행 경비와 일정을 보여 주는 무료 계산기예요. 가입도, 광고도, 제휴 수수료도 없어요.

→ **https://www.hoolzzeok.com**

- 쉽게: 큰 글씨, 한 번에 한 가지씩. 부모님 세대도 끝까지 쓸 수 있게
- 직접: 조건을 바꾸며 바로 비교
- 외국인: 영어·일본어·중국어(번체·간체)·스페인어·프랑스어·독일어로 3번만 고르면 일정과 경비

**Free Korea trip planner.** Three questions, then a day-by-day plan with costs in your currency. No sign-up, no ads, no commission. [English](https://www.hoolzzeok.com/en/) · [日本語](https://www.hoolzzeok.com/ja/) · [繁體中文](https://www.hoolzzeok.com/zh-tw/) · [简体中文](https://www.hoolzzeok.com/zh-cn/) · [Español](https://www.hoolzzeok.com/es/) · [Français](https://www.hoolzzeok.com/fr/) · [Deutsch](https://www.hoolzzeok.com/de/)

## 숫자는 어디서 오나
국토교통부(버스·열차 운행정보 TAGO), 한국공항공사, 한국해양교통안전공단, 한국관광공사 TourAPI, 기상청, 한국석유공사 오피넷, 한국도로공사, 한국소비자원 참가격. 공공데이터에 없는 요금(항공권, 공항버스, 입장료 등)은 공식 안내를 보고 직접 적고, 출처와 확인한 날을 함께 남겨요. 화면마다 기준일이 있어요.

## 저장소 구성
- `site/index.html`: 사이트 본문(한 파일). 공공데이터는 만들 때 이 안에 들어감
- `site/i18n/`: 스페인어·프랑스어·독일어 글(그 말을 고른 사람만 내려받음)
- `db/`: 자료 받기·정리·만들기(`db/build_all.sh`가 전체)
- `tests/`: 점검(외국인 일정 1,140가지, 화면, 금액, 접근성, 보안 헤더)
- `refresh.sh daily|weekly [--dry]`: 자동 갱신. v313: 무엇을 못 받아도 이전 값으로 이어 가고 끝에 `못 받은 자료:`로 적음. 공공데이터포털이 멈추면 건너뜀. 받기는 합쳐 44분까지. 하루 두 번 예약(10:17, 14:47)이고 두 번째는 그날 이미 올렸으면 바로 끝남

## 입장료
- 계산기 표(SPOT_FEE): db/tourapi/apply_fee.py 의 MORE·FIX. 요일·계절·사람 수로 달라지는 값은 site/index.html 의 feeAdj(매주 수요일 무료는 WED_FREE, 마지막 수요일만은 LAST_WED_FREE, null을 돌려주면 "요금 정보가 없는 곳"), 한 줄 안내는 FEE_NOTE, 이름은 둘인데 표가 하나인 곳(퍼플교·퍼플섬 등)은 FEE_SAME
- 외국어 도시별 비용 쪽의 입장료·음식값·방값: db/guide/city_fees.json + db/guide/city_extra.js. 값이 없거나 무료가 아니면 빌드가 멈춤
- 정부 자료(TAGO)에 없는 시외버스 요금: db/tago/fares_checked.json(출처·확인한 날) → tago/apply_checked.py가 BUS_REAL에 'c'로 넣음. v304: 터미널 10곳 시간표로 189개 구간(타는 곳 t·편수 n·걸리는 분 min·우등 up도 있어 한국어 구간 쪽이 읽음). v305(어림값 없이): 어림 공식을 없앰. 계산기 `busWay`가 바로 가는 실제 요금 → 갈아타는 실제 요금의 합(수도권 전철 규칙·시내버스 기본요금 포함) → 없으면 버스·기차를 못 고름. 전국 쌍은 tago/fetch_bus_all.py가 자동 갱신 때 하루 3,000번씩 TAGO에서 받아 bus_all.json에 모음(place_terminals.json·place_ll.json). 점검 tests/way305.js. TAGO에서 받아지면 그 값이 먼저. 외국어 제주·경주 가는 법 글은 db/guide/route_extra.js
- 외국어 목록 쪽(교통·하루 비용·일정)과 도시 쪽 보강: db/guide/hub_extra.js(글 6개 언어, 간체는 번체에서 바꿈). KTX 표 사는 법·취소 수수료·KORAIL PASS 값은 db/guide/transport_facts.json(기준일·출처)이고 자동으로 안 바뀌니 가끔 확인. 요금·시간은 사이트 자료에서 읽음

## 규칙
- 인증키는 파일에 쓰지 않음(환경변수로만)
- 점검을 통과해야만 배포
- 원본 공공데이터 덩어리(raw/), 받은 파일(inbox/)은 올리지 않음

## 도시 사이 도로 거리(v306)
- `db/road/road_raw.json`은 오픈스트리트맵 도로망(© OpenStreetMap 기여자, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/))에서 OSRM으로 잰 거리·시간·지나는 요금소. 이 파일과 여기서 나온 거리표(`const ROAD`)도 ODbL로 씁니다.
- `.github/workflows/roadnet.yml`이 석 달에 한 번 다시 잼(열쇠 필요 없음). `db/road/apply_road.py`가 사이트에 넣음.
- 통행료는 `db/toll/resolve.py`가 길이 실제로 지나는 요금소로 고름. `db/toll/fetch_toll.py`(28일마다)가 요금소 차례대로 공식 요금을 받아 옴.
- 명소 사이 거리·추천 코스 이동·수도권 전철 거리(v307): `.github/workflows/roadspot.yml` → `db/road/spots_raw.json`, `course_raw.json`, `rail_raw.json`(모두 ODbL). 점은 `gen_pts.js`(명소), `course_legs.py pts`(코스)로 뽑고 `apply_spots.py`, `course_legs.py apply`가 넣음. 명소가 바뀌면 점을 다시 뽑아 `db/road/run-spots`를 고쳐 올리면 다시 잼.
- 통행료(v310): `db/toll/toll_raw.json.gz`(한국도로공사 영업소간 요금표 원본) + `db/road/road_raw.json`(길이 지나는 요금소) → `chain.py`가 길 따라 더함 → `resolve.py`(못 푼 길은 가까운 요금소 값이나 계산식) → `apply_toll.py`. 인터넷 없이 다시 계산: `cd db/toll && TOLL_OFFLINE=1 python3 fetch_toll.py ../../site/index.html`.
- 체험 값·외국어 이름(v309): `db/acts/apply_acts.py`(배·단체 값과 숙박 값을 1인 합계에서 뺌, 잘못 읽은 값 고침)와 `db/acts/names.tsv`(한국어 이름 → 영·일·중). 빌드 때 `ACTS`·`ACT_NM` 줄을 고침. 비슷한 체험 가격으로 어림하지 않음.
- 쪽 주소 지킴(v309): `build_all.sh` 끝에서 배포된 판에 있던 쪽이 사라졌으면 멈춤(자동 갱신에서는 옛 판으로 되살림). 일부러 없앨 때만 `ALLOW_DROP=1`.
