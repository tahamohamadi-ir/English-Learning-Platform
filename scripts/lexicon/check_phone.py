"""Exercise the actual TLS endpoint without installing a root certificate."""
import socket, ssl, sys, subprocess, re, time
from pathlib import Path
import httpx
ip=socket.gethostbyname(socket.gethostname())
with socket.socket() as sock:
    if sock.connect_ex((ip,8391))==0:
        raise SystemExit('A phone session is already active. Leave it intact.')
proc=subprocess.Popen([sys.executable,'-u','backend/server.py','--lan'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW,text=True)
try:
    line=proc.stdout.readline()
    match=re.search(r'(https://[^ ]+) Pair within 10 minutes: ([0-9a-f]+)',line)
    assert match, 'no connection info'
    url,code=match.groups()
    time.sleep(2)
    ctx=ssl.create_default_context(cafile='private/phone-ca.pem')
    with httpx.Client(base_url=url,verify=ctx,trust_env=False,timeout=6) as c:
        assert 'Pairing code' in c.get('/').text
        assert c.post('/pair',data={'code':code},headers={'Origin':url}).status_code==303
        assert c.post('/pair',data={'code':code}).status_code==403
        assert len(c.get('/api/course').json())==75
        assert 'rev' in c.get('/api/state').json()
        assert c.get('/papers/15.mp3',headers={'Range':'bytes=0-2047'}).status_code==206
        print('PASS: HTTPS, one-time pairing, shared state and partial audio')
finally:
    proc.terminate()
    proc.wait(timeout=10)

