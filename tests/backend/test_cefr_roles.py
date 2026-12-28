"""Cross-check role labels against local CEFR-J 1.5 and Octanove C1/C2 sources if installed."""
import csv
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "private/lex/levels/cefrj-vocabulary-profile-1.5.csv"
OCTANOVE = ROOT / "private/lex/levels/octanove-vocabulary-profile-c1c2-1.0.csv"


def _load(path: Path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return {(row[0].lower(), row[1], row[2]) for row in csv.reader(stream) if len(row) >= 3}


def test_cefrj_roles():
    if not SOURCE.exists():
        pytest.skip("CEFR-J 1.5 source absent (see WORD_SOURCES.md)")
    index = _load(SOURCE)
    oct_index = _load(OCTANOVE) if OCTANOVE.exists() else None
    seen = set()
    seen_oct = set()
    for name in ("oxfordFocus.txt", "functionRoles.txt"):
        for line in (ROOT / "data" / name).read_text("utf-8-sig").splitlines():
            if not line.strip():
                continue
            fields = line.split("|")
            if name == "oxfordFocus.txt" and fields[7] == "Octanove":
                if oct_index is None:
                    continue
                key = tuple(fields[:3])
                assert key not in seen_oct, key
                assert key in oct_index, key
                seen_oct.add(key)
                continue
            if name == "oxfordFocus.txt" and fields[7] != "CEFR-J":
                continue
            key = tuple(fields[:3])
            assert key not in seen, key
            assert key in index, key
            seen.add(key)
    assert len(seen) >= 118
    if oct_index is not None:
        assert len(seen_oct) >= 3
