#!/usr/bin/env python3
"""v168: 찜질방·온천 코스 6개 — 외국인(서울 용산·부산 센텀) + 국내(부산 동래·아산 온양·충주 수안보·대전 유성).
좌표·주소·소개·이용시간·쉬는날: 관광공사 TourAPI(2026-11-30 diag, ../../www/.github/diag/v168.json).
드래곤힐스파는 TourAPI 국문에 없음 → 주소·24시간·연중무휴는 관광공사 영문 소개(ontrip 수록)·Time Out·hotels.com 3곳 일치, 좌표는 용산역 1번 출구 옆 근사값(approx).
멱등: 같은 키는 덮어씀."""
import json, re
V = json.load(open('/home/claude/www.hoolzzeok.com/.github/diag/v168.json', encoding='utf-8'))['spots']
EC = json.load(open('/home/claude/www.hoolzzeok.com/.github/diag/eat_coords_v168.json', encoding='utf-8'))
cdef = json.load(open('course_def.json', encoding='utf-8')); spots = json.load(open('spots.json', encoding='utf-8'))
i18n = json.load(open('names_i18n_ok.json', encoding='utf-8'))
eats = json.load(open('eat_cand.json', encoding='utf-8')); coords = json.load(open('eat_coords.json', encoding='utf-8'))

def put(pid, key, src, en, ja='', zh='', zt='', fact=None):
    s = dict(V[f'{pid}|{src}']); s['want'] = key
    spots[f'{pid}|{key}'] = {k: s[k] for k in ('place', 'want', 'cid', 'ct', 'title', 'addr', 'lat', 'lon', 'img', 'cpy', 'overview')}
    cdef['names'][key] = [en]
    t = s.get('i18n', {})
    i18n[key] = [ja if ja is not None and ja != '' else t.get('ja', ''), zh or t.get('zh', ''), zt or t.get('zt', '')]
    if fact: cdef['facts'][key] = fact

# ── 서울 용산 (외국인·국내 공통) ──
put('seoul', '전쟁기념관', '전쟁기념관', 'The War Memorial of Korea', fact={'h': '09:30~18:00 (입장 17:00)', 'close': '17:00', 'off': [1]})
put('seoul', '용산가족공원', '용산가족공원', 'Yongsan Family Park')
spots['seoul|드래곤힐스파'] = {'place': 'seoul', 'want': '드래곤힐스파', 'cid': 'approx-dragonhill', 'ct': '28', 'title': '드래곤힐스파', 'addr': '서울특별시 용산구 한강대로21나길 40',
                              'lat': 37.5283, 'lon': 126.9662, 'img': '', 'cpy': '', 'overview': ''}
cdef['names']['드래곤힐스파'] = ['Dragon Hill Spa']; i18n['드래곤힐스파'] = ['ドラゴンヒルスパ', '龙山汗蒸幕', '龍山汗蒸幕']
cdef['facts']['드래곤힐스파'] = {'h': '24시간, 연중무휴', 'spa': 1}
# ── 부산 ──
put('busan', '동백섬', '동백섬', 'Dongbaekseom Island', zh='海云台冬柏岛')
put('busan', '해운대해수욕장', '해운대해수욕장', 'Haeundae Beach')
put('busan', 'APEC나루공원', 'APEC나루공원', 'APEC Naru Park', ja='APECナル公園', zh='APEC渡口公园', zt='APEC渡口公園')
put('busan', '센텀 스파랜드', '스파랜드', 'Spa Land Centum City (hot-spring spa)', fact={'h': '09:00~22:00 (입장 21:00)', 'close': '21:00', 'open': '09:00', 'spa': 1})
put('busan', '복천박물관', '복천박물관', 'Bokcheon Museum', ja='福泉博物館', zh='福泉博物馆', zt='福泉博物館', fact={'h': '09:00~18:00 (입장 17:00)', 'close': '17:00', 'off': [1]})
put('busan', '동래읍성 역사관', '동래읍성', 'Dongnaeeupseong Fortress History Hall', ja='東莱邑城 歴史館', zh='东莱邑城历史馆', zt='東萊邑城歷史館', fact={'h': '10:00~18:00', 'open': '10:00', 'close': '17:30', 'off': [1]})
put('busan', '금강공원', '금강공원', 'Geumgang Park')
put('busan', '동래온천 노천족욕탕', '동래온천노천족욕탕', 'Dongnae Hot Spring Outdoor Footbath', ja='東莱温泉 足湯', zh='东莱温泉露天足浴', zt='東萊溫泉露天足浴', fact={'h': '10:00~17:00', 'open': '10:00', 'close': '17:00', 'off': [1, 2]})
put('busan', '허심청', '허심청', 'Hurshimchung (Dongnae hot spring)', fact={'h': '온천 05:30~22:00 (입장 21:30), 찜질 06:30~21:00', 'close': '21:30', 'spa': 1})
# ── 아산 ──
put('asan', '현충사', '현충사', 'Hyeonchungsa Shrine', zh='显忠祠', zt='顯忠祠', fact={'h': '11~2월 09:00~17:00 (입장 16:00), 3~10월 09:00~18:00', 'close': '16:00', 'off': [1]})
put('asan', '곡교천 은행나무길', '곡교천 은행나무길', 'Gokgyocheon Ginkgo Tree Road', ja='曲橋川イチョウ並木', zh='曲桥川银杏路', zt='曲橋川銀杏路')
put('asan', '외암마을', '외암마을', 'Oeam Folk Village', ja='外岩民俗村', zh='外岩民俗村', zt='外岩民俗村', fact={'h': '11~2월 09:00~17:00, 3~10월 09:00~18:00', 'close': '17:00'})
put('asan', '온양민속박물관', '온양민속박물관', 'Onyang Folk Museum', zh='温阳民俗博物馆', fact={'h': '10:00~17:30 (매표 16:30)', 'open': '10:00', 'close': '16:30', 'off': [1]})
put('asan', '온양온천', '온양온천', 'Onyang Hot Springs', fact={'h': '온천마다 달라요', 'spa': 1})
# ── 충주 ──
put('chungju', '탄금대', '탄금대', 'Tangeumdae Park', zh='忠州弹琴台', zt='忠州彈琴臺')
put('chungju', '중앙탑공원', '중앙탑사적공원', 'Jungangtap Park', ja='中央塔公園', zh='中央塔公园', zt='中央塔公園')
put('chungju', '충주호', '충주호', 'Chungjuho Lake', zh='忠州湖', zt='忠州湖')
put('chungju', '수안보온천', '수안보온천', 'Suanbo Hot Springs', ja='水安堡温泉', zh='水安堡温泉', zt='水安堡溫泉', fact={'h': '온천마다 달라요', 'spa': 1})
# ── 대전 ──
put('daejeon', '국립중앙과학관', '국립중앙과학관', 'National Science Museum', zh='国立中央科学馆', zt='國立中央科學館', fact={'h': '09:30~17:30', 'open': '09:30', 'close': '17:00', 'off': [1]})
put('daejeon', '엑스포과학공원', '엑스포과학공원', 'Daejeon Expo Park')
put('daejeon', '한밭수목원', '한밭수목원', 'Hanbat Arboretum', fact={'h': '동원 월요일·서원 화요일 쉼', 'off': []})
put('daejeon', '유림공원', '유림공원', 'Yurim Park')
put('daejeon', '유성온천 족욕체험장', '유성온천 족욕체험장', 'Yuseong Hot Spring Park Footbath', ja='儒城温泉公園 足湯', zh='儒城温泉公园足浴', zt='儒城溫泉公園足浴', fact={'h': '07:00~22:00', 'open': '07:00', 'close': '22:00'})
put('daejeon', '유성온천', '유성온천', 'Yuseong Hot Springs', zh='儒城温泉', zt='儒城溫泉', fact={'h': '온천마다 달라요', 'spa': 1})

T = lambda ko, en, ja, zh: {'ko': ko, 'en': en, 'ja': ja, 'zh': zh}
NEW = {
 'seoul': [{'id': 'spa', 'emoji': '♨️', 't': T('박물관과 찜질방', 'Museum & jjimjilbang', '博物館とチムジルバン', '博物馆+汗蒸幕'),
            'd': T('용산에서 박물관을 보고 저녁엔 24시간 찜질방에서 쉬어요', 'Museums in Yongsan, then unwind at a 24-hour Korean spa', '龍山で博物館を見て、夜は24時間チムジルバンでのんびり', '在龙山逛博物馆，晚上去24小时汗蒸幕放松'),
            'walk': 1, 'start': '10:00', 'stops': [['spot', '국립중앙박물관', 120], ['meal', 'lunch', 60, '이촌|한강로|용산'], ['spot', '용산가족공원', 40], ['spot', '전쟁기념관', 70], ['spot', '드래곤힐스파', 180], ['meal', 'dinner', 60, '한강로|용산']],
            'tags': ['rest', 'history'], 'go': {'en': 'Subway Line 4 or Gyeongui-Jungang Line to Ichon Station', 'ja': '地下鉄4号線か京義中央線 二村駅', 'zh': '地铁4号线或京义中央线 二村站', 'ko': '지하철 4호선·경의중앙선 이촌역'}}],
 'busan': [{'id': 'spa', 'emoji': '♨️', 't': T('바다 산책과 온천 찜질방', 'Beach walk & hot-spring spa', '海辺散歩と温泉スパ', '海边散步+温泉汗蒸'),
            'd': T('해운대 바닷길을 걷고 오후엔 백화점 안 천연온천 찜질방에서 쉬어요', 'Walk the Haeundae shore, then soak at a hot-spring spa inside a department store', '海雲台の海辺を歩き、午後はデパートの天然温泉スパへ', '沿海云台海边散步，下午去百货店里的天然温泉汗蒸'),
            'walk': 1, 'start': '10:00', 'stops': [['spot', '동백섬', 60], ['spot', '해운대해수욕장', 50], ['meal', 'lunch', 60, '우동|중동'], ['spot', 'APEC나루공원', 30], ['spot', '센텀 스파랜드', 180], ['meal', 'dinner', 60, '우동|재송동|센텀']],
            'tags': ['rest', 'nature'], 'go': {'en': 'Subway Line 2 to Dongbaek Station', 'ja': '地下鉄2号線 冬柏駅', 'zh': '地铁2号线 冬柏站', 'ko': '부산 지하철 2호선 동백역'}},
           {'id': 'dongnae', 'emoji': '♨️', 't': T('동래 온천과 옛 성', 'Dongnae hot spring & old town', '東莱温泉と古い城跡', '东莱温泉与古城'),
            'd': T('오래된 온천 마을 동래에서 박물관·족욕·온천까지', 'Museum, footbath and a soak in Busan\'s old hot-spring town', '釜山の古い温泉町・東莱で博物館、足湯、温泉', '在釜山老温泉区东莱逛博物馆、泡脚、泡温泉'),
            'walk': 2, 'start': '10:00', 'stops': [['spot', '복천박물관', 60], ['spot', '동래읍성 역사관', 40], ['meal', 'lunch', 60, '복천동|명륜동|수안동|칠산동|낙민동'], ['spot', '금강공원', 60], ['spot', '동래온천 노천족욕탕', 20], ['spot', '허심청', 120], ['meal', 'dinner', 60, '온천동|명륜동']],
            'tags': ['rest', 'history'], 'go': {'en': 'Busan subway to Dongnae Station, then taxi 5 min', 'ja': '釜山地下鉄 東莱駅からタクシー5分', 'zh': '釜山地铁东莱站，再打车5分钟', 'ko': '부산 지하철 동래역에서 택시 5분'}}],
 'asan': [{'id': 'onyang', 'emoji': '♨️', 't': T('온양 온천 나들이', 'Onyang hot spring day', '温陽温泉めぐり', '温阳温泉一日游'),
           'd': T('이순신 장군 사당과 민속마을을 보고 온천으로 마무리', 'Admiral Yi\'s shrine and a folk village, then a hot-spring soak', '李舜臣の祠と民俗村、最後は温泉', '参观李舜臣祠堂和民俗村，最后泡温泉'),
           'walk': 1, 'start': '10:00', 'stops': [['spot', '현충사', 70], ['spot', '곡교천 은행나무길', 30], ['meal', 'lunch', 60, '염치읍|온천동|실옥동|권곡동'], ['spot', '외암마을', 70], ['spot', '온양민속박물관', 60], ['spot', '온양온천', 90], ['meal', 'dinner', 60, '온천동|용화동']],
           'tags': ['rest', 'history'], 'go': {'en': 'Subway Line 1 or KTX to Onyangoncheon / Cheonan-Asan Station, then taxi', 'ja': '地下鉄1号線かKTXで温陽温泉・天安牙山駅、タクシー', 'zh': '地铁1号线或KTX到温阳温泉站/天安牙山站，再打车', 'ko': '지하철 1호선 온양온천역(또는 KTX 천안아산역)에서 택시'}}],
 'chungju': [{'id': 'suanbo', 'emoji': '♨️', 't': T('수안보 온천과 충주호', 'Suanbo hot spring & Chungju Lake', '水安堡温泉と忠州湖', '水安堡温泉与忠州湖'),
              'd': T('남한강 공원을 걷고 호수를 본 뒤 수안보 온천에서 쉬어요', 'River parks and the lake, then rest at Suanbo hot springs', '南漢江の公園と湖、そして水安堡温泉', '南汉江公园和湖景，然后去水安堡泡温泉'),
              'walk': 1, 'start': '10:00', 'stops': [['spot', '탄금대', 60], ['spot', '중앙탑공원', 60], ['meal', 'lunch', 60, '가금면|중앙탑면|칠금동|문화동|연수동'], ['spot', '충주호', 40], ['spot', '수안보온천', 120], ['meal', 'dinner', 60, '수안보']],
              'tags': ['rest', 'nature'], 'go': {'en': 'Express bus or KTX-Eum to Chungju, then taxi', 'ja': '高速バスかKTX-イウムで忠州、タクシー', 'zh': '坐高速巴士或KTX-EUM到忠州，再打车', 'ko': '고속버스·KTX-이음으로 충주, 택시'}}],
 'daejeon': [{'id': 'yuseong', 'emoji': '♨️', 't': T('과학 도시와 유성 온천', 'Science city & Yuseong hot springs', '科学の街と儒城温泉', '科学城与儒城温泉'),
              'd': T('과학관과 수목원을 보고 족욕과 온천으로 마무리', 'Science museum and arboretum, then a footbath and hot spring', '科学館と樹木園、最後は足湯と温泉', '科学馆和树木园，最后泡脚和泡温泉'),
              'walk': 2, 'start': '09:30', 'stops': [['spot', '국립중앙과학관', 120], ['spot', '엑스포과학공원', 40], ['meal', 'lunch', 60, '도룡동|만년동|둔산동'], ['spot', '한밭수목원', 60], ['spot', '유림공원', 30], ['spot', '유성온천 족욕체험장', 30], ['spot', '유성온천', 90], ['meal', 'dinner', 60, '봉명동|구암동|유성']],
              'tags': ['rest', 'nature'], 'go': {'en': 'KTX to Daejeon Station, then subway to Yuseong Spa Station', 'ja': 'KTXで大田駅、地下鉄で儒城温泉駅', 'zh': '坐KTX到大田站，再坐地铁到儒城温泉站', 'ko': 'KTX 대전역, 지하철 유성온천역'}}],
}
for pid, lst in NEW.items():
    cur = cdef['courses'].setdefault(pid, [])
    for c in lst:
        cur[:] = [x for x in cur if x['id'] != c['id']]
        k = next((i for i, x in enumerate(cur) if x['id'] == 'easy'), len(cur)) if c['id'] == 'spa' else len(cur)   # 느긋하게 테마에서 찜질방 코스가 '부모님과 편하게'보다 먼저
        cur.insert(k, c)
# 밥집 후보 + 좌표
have = {r['id'] for r in eats}
eats += [r for r in json.load(open('eat_cand_v168.json', encoding='utf-8')) if r['id'] not in have]
for k, v in EC.items():
    if v: coords[k] = v
json.dump(cdef, open('course_def.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(spots, open('spots.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
json.dump(i18n, open('names_i18n_ok.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(eats, open('eat_cand.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
json.dump(coords, open('eat_coords.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('ok', {p: [c['id'] for c in v] for p, v in cdef['courses'].items()})
