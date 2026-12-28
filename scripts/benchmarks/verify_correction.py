"""Run on the laptop, using synthetic learner answers and no paid calls."""

from correction import Attempt, correct
import sys

examples = [
    (
        "exercise",
        "Paraphrase: The number of visitors increased significantly.",
        "There was a significant rise in visitor numbers.",
        "Visitor numbers grew considerably.",
        "correct",
    ),
    (
        "reply",
        "How often do you exercise?",
        "Twice a week.",
        "I go running every other morning.",
        "correct",
    ),
    (
        "exercise",
        "Paraphrase: The number of visitors increased significantly.",
        "There was a significant rise in visitor numbers.",
        "Visitor numbers fell sharply.",
        "wrong",
    ),
    (
        "reply",
        "What does your sister do on weekdays?",
        "She works in an office.",
        "She go to school every day.",
        "wrong",
    ),
    (
        "transform",
        "She writes reports every day. → Yes / No",
        "Does she write reports every day?",
        "Does she writes reports every day?",
        "wrong",
    ),
    (
        "gap",
        "The street has two ___. (church)",
        "The street has two churches.",
        "churchs",
        "wrong",
    ),
]
fail = []
for i, (kind, task, reference, answer, expected) in enumerate(examples):
    try:
        r = correct(
            Attempt(
                mode="local",
                model=sys.argv[1] if len(sys.argv) > 1 else "qwen3.5:4b",
                kind=kind,
                task=task,
                reference=reference,
                answer=answer,
            )
        )
        print(
            i,
            expected,
            r["verdict"],
            r["category"],
            r["fragment"],
            r["correction"],
            r["why"][:180],
            flush=True,
        )
        if r["verdict"] != expected:
            fail.append(i)
    except Exception as exc:
        print(i, str(exc), flush=True)
        fail.append(i)
assert not fail, fail
