import numpy as np
from ocean_metrics import counts,summary

def test_accent_only_not_an_error_and_limit_distinct_words():
    words=[dict(text=k,accuracy=a) for k,a in zip(["A","B","A","C","D","E"],[7,6,9,10,5,8])]
    # The worst A is occurrence 2. D is fourth distinct word, E equals the cutoff.
    result=counts({i:[v,3] for i,v in enumerate([-5,-4,-7,-3,-2,-1.5])},words)
    assert result.tolist()==[6,2,3,1]
    assert counts({},words).tolist()==[0,0,0,0]

def test_replay_metrics_and_cluster_sampling():
    row=summary({i:np.array([10,4,5,3]) for i in range(12)})
    assert row["precision"]==.6 and row["recall"]==.75 and row["upliftCI"]==[.2,.2]
    assert row["missed"]==12 and row["falseFlags"]==24
    row=summary({"single":np.array([10,0,0,0])})
    assert row["precision"] is row["recall"] is row["upliftCI"] is None

def test_no_partial_test_access():
    import pytest
    from ocean_metrics import observations
    with pytest.raises(ValueError):
        observations("test",True)


def test_train_folds_reduce_distractors_and_abstain_without_evidence():
    from ocean_selection import compare
    words=[dict(text="sample",accuracy=4),dict(text="word",accuracy=9)]
    samples=[(str(i),{0:[-8,-7,4],1:[-2,4]},words) for i in range(10)]
    result=compare(samples)
    assert result["baseline"]["falseFlags"]==10
    assert result["outOfFold"]["trueFlags"]==10
    assert result["outOfFold"]["falseFlags"]==0
    assert result["precisionDeltaCI"]==[.5,.5]
    assert sum(f["speakers"] for f in result["folds"])==10
    empty=compare([(str(i),{},[]) for i in range(10)])
    assert empty["precisionDeltaCI"] is None


def test_select_replay_matches_counts_modes():
    from acoustics import select_replay
    evidence=[
        (-8.0,"alpha",1.0,"AE"),(2.0,"alpha",1.0,"L"),(1.0,"alpha",1.0,"F"),
        (-6.0,"beta",2.0,"B"),(-5.0,"beta",2.0,"EH"),
        (-10.0,"cat",2.5,"K"), # <4 letters skipped
        (-7.0,"alpha",3.0,"AE"),(-6.0,"alpha",3.0,"L"), # duplicate word deduplicated
        (-4.5,"gamma",4.0,"G"),(-4.2,"gamma",4.0,"AE"),
        (-4.1,"delta",5.0,"D"),(-4.0,"delta",5.0,"EH"),
    ]
    # worst_two: alpha@3 (-6.5), beta (-5.5), gamma (-4.35), delta (-4.05), alpha@1 (-3.0)
    picked=select_replay(evidence,mode="worst_two",threshold=-4.0)
    assert [x["word"] for x in picked]==["alpha","beta","gamma"]
    assert picked[0]["at"]==3.0 and picked[0]["phone"]=="AE"
    # min: alpha@1 (-8.0), alpha@3 (-7.0 -> dedup), beta (-6.0), gamma (-4.5)
    picked_min=select_replay(evidence,mode="min",threshold=-4.0)
    assert [x["word"] for x in picked_min]==["alpha","beta","gamma"]
    assert picked_min[0]["at"]==1.0
    # mean: alpha@3 (-6.5), beta (-5.5), gamma (-4.35)
    picked_mean=select_replay(evidence,mode="mean",threshold=-5.0)
    assert [x["word"] for x in picked_mean]==["alpha","beta"]
