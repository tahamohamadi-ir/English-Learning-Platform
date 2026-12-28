import json
from pathlib import Path
import cmudict


def test_pronunciation_contrasts():
    ipa = dict(zip("ɪ iː ɛ æ ʊ uː ʌ v w θ s t ð d z ʃ tʃ l ɹ n ŋ p b f k ɡ".split(),
                   "IH IY EH AE UH UW AH V W TH S T DH D Z SH CH L R N NG P B F K G".split(),strict=True))
    data = json.loads((Path(__file__).resolve().parents[2] / "data" / "contrasts.json").read_text("utf-8-sig"))
    lex = cmudict.dict()
    for left,right,tip,*pairs in data:
        assert len(pairs)==3 and tip
        for pair in pairs:
            a,b=pair.lower().split()
            assert any(len(x)==len(y) and
                [(u.rstrip("012"),v.rstrip("012")) for u,v in zip(x,y) if u!=v] == [(ipa[left],ipa[right])]
                for x in lex[a] for y in lex[b]),pair
