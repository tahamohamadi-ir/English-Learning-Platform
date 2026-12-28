import pytest
from writing_metrics import metrics,evaluate
from writing_metrics import pilot_status

def test_no_band_is_neither_a_zero_nor_a_pass():
    labels={9:7,10:5,11:8}
    r=pilot_status([dict(page=10,estimate=6)],labels,"No score 9\nNo score 9\n")
    assert r==dict(expected=3,scored=1,noScore=[9],pending=[11],unscoredTarget=2)
    r=pilot_status([dict(page=9,estimate=0),dict(page=10,estimate=None)],labels,"No score 11")
    assert r["noScore"]==[9,10,11] and "mae" not in r
    r=pilot_status([dict(page=p,estimate=v) for p,v in labels.items()],labels,"No score 9")
    assert r["mae"]==0 and not r["noScore"]

def test_same_task_ordering_and_target_errors():
    rows=[dict(page=p,official=ref,estimate=est) for p,ref,est in
          [(9,5,7),(10,6,6),(11,6,6),(12,7,6),(13,5,4),(14,7,7)]]
    result=metrics(rows)
    assert result["pairOrder"]=={"right":1,"wrong":1,"tie":1}
    assert result["missedTarget"]==result["falseTarget"]==1
    assert result["largestCluster"]==3
    with pytest.raises(ValueError):
        metrics(rows+[rows[1]])
    with pytest.raises(ValueError):
        evaluate(rows,{9:5})

def test_constant_score_does_not_discriminate():
    result=evaluate([{"page":i,"estimate":6} for i in [13,14,16]],{13:5,14:7,16:8.5})
    assert result["pairOrder"]=={"tie":3}
    assert result["distinct"]==1
    assert result["missedTarget"]==2
