"""Offline unit tests for typed Writing and Speaking benchmark helpers."""
import benchmark_typed_writing as tw
import benchmark_speaking as sp
import benchmark_holdout as ho


def test_typed_writing_sanitization_and_summary():
    assert tw.parse_band("6.5\n\n\r") == 6.5
    assert tw.parse_band("bad") is None
    long_essay = " ".join(["argument"] * 190)
    assert tw.is_clean_sample("Discuss whether schools should teach personal finance to students.", long_essay, 6.5)
    assert not tw.is_clean_sample("Discuss whether schools should teach personal finance to students.", long_essay + " Band 7", 7.0)
    assert not tw.is_clean_sample("Short", long_essay, 6.0)
    assert not tw.is_clean_sample("Discuss whether schools should teach personal finance to students.", "Too short.", 6.0)
    s = tw.summarize([
        dict(official=6.0, estimate=6.0),
        dict(official=7.0, estimate=6.0),
        dict(official=7.5, estimate=7.5),
    ])
    assert s["n"] == 3 and s["withinHalf"] == 2
    assert s["band7PlusTotal"] == 2 and s["band7PlusDetected"] == 1


def test_speaking_band_parsing_and_summary():
    assert sp.parse_speaking_band("None") is None
    assert sp.parse_speaking_band("6.5") == 6.5
    assert sp.parse_speaking_band("1.0") is None
    s = sp.summarize_speaking([
        dict(official=5.0, estimate=5.5),
        dict(official=6.5, estimate=6.0),
    ])
    assert s["n"] == 2 and s["mae"] == 0.5 and s["withinHalf"] == 2 and s["bias"] == 0.0


def test_holdout_official_scores_helper():
    scores = ho.load_official_scores()
    assert len(scores) == 12
    assert all(1.0 <= v <= 9.0 for v in scores.values())
