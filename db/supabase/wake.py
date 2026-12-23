#!/usr/bin/env python3
"""훌쩍 데이터베이스(Supabase) 깨우기·상태 확인 (v273)
   쓰는 사람이 적으면 프로젝트가 잠들어(hibernated) 첫 요청이 실패함 → 사이트가 쓰는 것과 같은 공개 주소·공개 키로 부름.
   hz_count에 정해지지 않은 이름('wake')을 보내면 함수가 아무것도 저장하지 않고 끝남(숫자 안 늘어남). 비밀 키는 쓰지 않음."""
import os, re, sys, json, time, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__))
WWW = os.environ.get('WWW', '/home/claude/www.hoolzzeok.com')
OUT = os.environ.get('OUT_DIR')
def conf():
    s = open(os.path.join(WWW, 'index.html'), encoding='utf-8').read(400000)
    return json.loads(re.search(r'window\.HZ_SUPA=(\{.*?\});?</script>', s).group(1))
def call(c, timeout=60):
    rq = urllib.request.Request(c['url'].rstrip('/') + '/rest/v1/rpc/hz_count', data=json.dumps({'ev': 'wake'}).encode(),
                                headers={'apikey': c['key'], 'Content-Type': 'application/json'}, method='POST')
    t = time.time()
    try:
        with urllib.request.urlopen(rq, timeout=timeout) as r: return r.status, round(time.time() - t, 1), ''
    except urllib.error.HTTPError as e: return e.code, round(time.time() - t, 1), e.read(200).decode('utf-8', 'replace')
    except Exception as e: return 0, round(time.time() - t, 1), type(e).__name__
def main(tries=8, gap=30):
    c, log = conf(), []
    for i in range(tries):
        st, sec, msg = call(c); log.append(f'{i+1}번째: {st} {sec}초 {msg}'.strip()); print('DB 깨우기', log[-1], flush=True)
        if st in (200, 204): break
        time.sleep(gap)
    ok = st in (200, 204)
    if OUT:
        os.makedirs(OUT, exist_ok=True); open(os.path.join(OUT, 'supabase_wake.txt'), 'w', encoding='utf-8').write(time.strftime('%F %T') + '\n' + '\n'.join(log) + '\n')
    return ok
if __name__ == '__main__':
    main(); sys.exit(0)   # 실패해도 다른 자동 갱신은 멈추지 않음
