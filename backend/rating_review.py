"""Signals of insufficient evidence or unstable marks, not probability estimates."""
import re
import unicodedata

CRITERIA = ("first", "second", "third", "fourth")


def normalized(text):
    return " ".join(unicodedata.normalize("NFKC", text).casefold().replace("’", "'").split())


def verified_marks(result, sentences):
    marks = []
    for key in CRITERIA:
        mark = getattr(result, key).model_dump()
        mark["evidence"] = sentences.get(mark.pop("sentence"), "")
        marks.append(mark)
    return marks if result.relevant and all(m["evidence"].strip() for m in marks) else []


def guard_quotes(marks, answer, task, fa):
    """Suppress untraceable multiword quotations in reasons, never rewrite scores."""
    sources = [normalized(x) for x in (answer, task)]
    flagged = []
    for i, mark in enumerate(marks):
        quotes = re.findall(r'["“«]([^"”»\n]+)["”»]', mark["reason"])
        if any(len(re.findall(r"[a-zA-Z]+", q)) >= 2 and
               not any(normalized(q) in src for src in sources) for q in quotes):
            flagged.append(i)
            mark["reason"] = (
                "نقل‌قول توضیح مدل در پاسخ یا صورت سؤال پیدا نشد. جملهٔ اصلی را بررسی کن."
                if fa else "An unverified quotation was hidden. Check the original evidence."
            )
    return flagged


def review(t, marks, limited, flagged, run_again, sentences):
    bands = [m["band"] for m in marks]
    flags = []
    if limited:
        flags.append("short")
    if t.kind == "speech" and not t.audioConsent:
        flags.append("indirect")
    if max(bands) - min(bands) >= 3:
        flags.append("spread")
    if flagged:
        flags.append("quotation")
    if len(sentences) >= 5 and len({m["evidence"] for m in marks}) == 1:
        flags.append("narrow")
    audit = dict(flags=flags, hidden=flagged, status="single")
    if any(f in flags for f in ("spread", "quotation", "narrow")):
        if t.mode == "paid" and not t.reviewConsent:
            audit["status"] = "manual"
        else:
            audit["status"] = "unavailable"
            try:
                second = verified_marks(run_again(), sentences)
            except (ValueError, KeyError, TypeError, RuntimeError, OSError):
                second = []
            if second:
                other = [m["band"] for m in second]
                unstable = abs(sum(other) - sum(bands)) >= 3 or any(
                    abs(a - b) >= 2 for a, b in zip(bands, other)
                )
                audit.update(status="disagree" if unstable else "close",
                             second=other, secondMean=sum(other)/4)
    audit["confidence"] = ("low" if audit["status"] in ("manual","unavailable","disagree")
                           or limited or flagged else "limited" if flags else "standard")
    return audit
