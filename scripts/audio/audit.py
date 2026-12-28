from pathlib import Path
import json,re,subprocess
from hashlib import sha256
root=Path("public/papers")
scripts=Path("data/listening.txt").read_text("utf8").strip().lstrip('@').split('\n@')
assert len(scripts)==16
stamps=[]
for i,section in enumerate(scripts):
    row=json.loads((root/f"{i}.json").read_text())
    context=Path("data/contexts.txt").read_text("utf8").splitlines()[2*i:2*i+2]
    assert row['hash']==sha256((section+str(context)+"v3").encode()).hexdigest()
    starts=row['starts']
    assert len(starts)==10 and starts==sorted(starts)
    audio=root/f'{i}.mp3'
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',audio]))
    assert 404<duration<406
    buf=subprocess.check_output(['ffmpeg','-loglevel','error','-i',audio,'-ac','1','-ar','8000','-f','s16le','pipe:'])
    import numpy as np
    y=np.frombuffer(buf,np.int16)
    for j,t in enumerate(starts):
        assert np.max(np.abs(y[int(t*8000):int((t+4)*8000)]))>500,(i,j)
        prompt,key,quote=section.splitlines()[1+j].split('|')
        if '~' in prompt:assert key in ('A','B','C')
        else:
            aliases = key.lower().replace('-', ' ').split('/')
            if '6:30' in aliases:
                aliases.append('six thirty')
            spoken = quote.lower().replace('-', ' ')
            assert any(word in spoken for word in aliases), (i, j, key)
    stamps.append(starts)
    print(i,round(duration),round(row['raw']))
Path('data/timings.json').write_text(json.dumps(stamps))

