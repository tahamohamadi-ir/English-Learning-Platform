import json
from benchmark_pairs import request_data,assess

def test_no_labels_or_identifiers_in_request():
    a=dict(answer="example",task="report",score=7,page=3)
    b=dict(answer="answer",task="report",score=4,page=8)
    payload=request_data(a,b,"qwen3.5:4b")
    data=json.loads(payload["messages"][1]["content"])
    assert data=={"A":{"task":"report","answer":"example"},"B":{"task":"report","answer":"answer"}}

def test_reversal_abstains_when_order_changes_decision():
    records=[dict(page=1,anchor=5,forward=[1]*4,reverse=[-1]*4),
             dict(page=2,anchor=7,forward=[1]*4,reverse=[1]*4),
             dict(page=3,anchor=7,forward=[1]*4,reverse=[-1]*4),
             dict(page=4,anchor=6,forward=[0]*4,reverse=[0]*4)]
    assert assess(records,{1:7,2:4,3:5,4:6})==dict(compared=3,correct=1,wrong=1,inconclusive=1,equalReference=1,unstable=4,decisions=16)
