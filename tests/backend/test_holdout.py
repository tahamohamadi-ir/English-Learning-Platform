import pytest
import benchmark_holdout as bench


def test_private_holdout_payload(tmp_path,monkeypatch):
    monkeypatch.setattr(bench,"ROOT",tmp_path)
    for n in (19,20):
        (tmp_path/f"ocr-{n}.txt").write_text("In my view the policy would help families in the city.","utf8")
    fields=bench.payload(3,[19,20],"qwen3.5:4b")
    assert set(fields)=={"model","mode","kind","task","answer"}
    assert fields["answer"].count("city")==2
    assert fields["mode"]=="local"
    (tmp_path/"ocr-20.txt").write_text(fields["answer"]+" Examiner comment Band 6.5","utf8")
    with pytest.raises(ValueError):
        bench.payload(3,[19,20],"qwen3.5:4b")


def test_holdout_metrics():
    rows=[dict(estimate=6,official=5.5),dict(estimate=6,official=7.5)]
    assert bench.summary(rows)==dict(n=2,mae=1,bias=-.5,withinHalf=1,maximum=1.5,band7PlusTotal=1,band7PlusDetected=0)
    assert len(bench.CASES)==12
