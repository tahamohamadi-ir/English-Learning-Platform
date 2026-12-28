import json
from pathlib import Path


def test_local_review_coverage_and_no_unattributed_estimates():
    path = Path(__file__).resolve().parents[2] / "public"
    primary = json.loads((path / "word-review.json").read_text("utf8"))
    report = json.loads((path / "local-review.json").read_text("utf8"))
    assert report.keys() == primary.keys()
    for word, item in report.items():
        assert -1 <= item["semantic"] <= 1
        if not primary[word].get("profile"):
            assert item["pred"] in ("A1", "A2", "B1", "B2", "C1", "C2")
        if "estimate" in item:
            assert item.get("exam") or item.get("peak")
            assert "direct" not in item
        if item.get("direct"):
            assert item["direct"][1] in ("Oxford 3000", "Oxford 5000", "Oxford Phrase List", "CEFR-J", "Octanove")
        if "edit" in item:
            assert item["edit"]["phrase"]
            assert len(set(item["edit"]["examples"])) == 2

