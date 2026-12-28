from types import SimpleNamespace
from acoustics import pause_windows

def word(i,t):
    return SimpleNamespace(start=t,end=t+.5,word=" "+str(i))

def test_pause_boundaries_and_transcript():
    words=[word(0,0),word(1,1.99),word(2,4),word(3,6)]
    rows=pause_windows(words)
    assert len(rows)==2
    assert rows[-1]["duration"]==1.5
    assert rows[0]["before"]=="0 1"
    assert rows[0]["after"]=="2 3"
    assert rows[0]["start"]==0 and rows[-1]["end"]==6.65
    assert pause_windows([])==[]

def test_long_recording_context_and_count():
    rows=pause_windows([word(i,3*i) for i in range(26)])
    assert len(rows)==25
    assert rows[10]["before"]=="6 7 8 9 10"
    assert rows[10]["after"]=="11 12 13 14 15"
    assert all(r["end"]-r["start"]<=r["duration"]+6 for r in rows)
