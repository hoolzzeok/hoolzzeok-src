# v276 음력 명절·동지 날짜표(2026~2036)를 만들어 site/index.html의 DAY_L 줄에 넣음. 정부 공휴일 자료(db/holiday/holidays.json)와 다르면 멈춤
# 필요: pip install korean_lunar_calendar ephem (한 번 만들면 다시 돌릴 일은 2036년 뒤)
import json, re, os, datetime, ephem
from korean_lunar_calendar import KoreanLunarCalendar as K
D = os.path.dirname(os.path.abspath(__file__)); Y = range(2026, 2037)
def lun(m, d):
    out = []
    for y in Y:
        k = K(); k.setLunarDate(y, m, d, False); out.append(k.SolarIsoFormat())
    return out
T = {'seollal': lun(1, 1), 'daeboreum': lun(1, 15), 'buddha': lun(4, 8), 'dano': lun(5, 5), 'chuseok': lun(8, 15),
     'dongji': [(ephem.next_winter_solstice(str(y)).datetime() + datetime.timedelta(hours=9)).strftime('%Y-%m-%d') for y in Y]}
H = {}
for d, n in json.load(open(os.path.join(D, '../holiday/holidays.json'), encoding='utf-8')): H.setdefault(n, []).append(f'{d[:4]}-{d[4:6]}-{d[6:]}')
for k, n in (('seollal', '설날'), ('chuseok', '추석'), ('buddha', '부처님오신날')):
    for y in sorted({x[:4] for x in H.get(n, [])}):
        days = [x for x in H[n] if x[:4] == y]; me = [x for x in T[k] if x[:4] == y][0]
        assert me == (days[1] if len(days) == 3 else days[0]), (k, y, days, me)
line = 'const DAY_L = ' + json.dumps(T, separators=(',', ':')) + ';'
p = os.path.join(D, '../../site/index.html'); s = open(p, encoding='utf-8').read()
if re.search(r'^const DAY_L = .*$', s, re.M): s = re.sub(r'^const DAY_L = .*$', lambda m: line, s, flags=re.M); open(p, 'w', encoding='utf-8').write(s)
print('명절 날짜 정부 자료와 맞음', line[:90])
