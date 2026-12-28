import React, { useState } from "react";
import raw from "../../data/transfer.txt?raw";
import extended from "../../data/extendedTransfer.txt?raw";
import { categories, type Prompt } from "../lib/checking";
import { Check } from "./Feedback";
import { Voice } from "./Voice";

// Apply equivalences to the authored keys only. Never expand ambiguous 'd or 's in learner text.
export function keyVariants(...keys: string[]) {
  const variants = new Set(keys);
  for (const [full, short] of [
    ["do not", "don't"],
    ["did not", "didn't"],
    ["need not", "needn't"],
    ["I have", "I've"],
    ["we have", "we've"],
    ["we are", "we're"],
    ["they are", "they're"],
    ["we will", "we'll"],
    ["I will", "I'll"],
    ["it is", "it's"],
    ["travelling", "traveling"],
    ["realise", "realize"],
  ]) {
    for (const key of [...variants]) {
      for (const [a, b] of [
        [full, short],
        [short, full],
      ]) {
        variants.add(key.replace(new RegExp("\\b" + a + "\\b", "i"), b));
      }
    }
  }
  return [...variants];
}

export const exercises = (raw.trim()+"\n"+extended.trim())
  .trim()
  .split(/\r?\n/)
  .flatMap((line) => {
    const [unit, category, fa, reference, alt, error, rule,variant] = line.split("|");
    return ["translate", "repair"].map((mode) => {
      const repair = mode === "repair";
      const id = "transfer-" + unit + "-" + (variant?variant+"-":"") + mode;
      const spec: Prompt = {
        id,
        grammarId: id,
        lesson: Number(unit),
        kind: "exercise",
        topic: categories[category],
        rule,
        reference,
        accept: keyVariants(reference, alt).slice(1),
        trap: { answer: error, category },
        task:
          (repair
            ? "Rewrite the sentence in correct English to match the Persian meaning. Sentence: " +
              error +
              " Meaning: "
            : "Translate into natural English. Preserve the meaning and any explicit constraints: ") +
          fa,
      };
      return { spec, repair, fa, error, alt };
    });
  });
export function Transfer({ s, save, lesson, course }: any) {
  const [index, set] = useState(() =>
    lesson >= 0
      ? Math.max(
          0,
          exercises.findIndex((x) => x.spec.lesson === lesson),
        )
      : Math.max(
          0,
          exercises.findIndex((x) => x.spec.id === s.lastTransfer),
        ),
  );
  const { spec, repair, fa, error, alt } = exercises[index];
  const pending = exercises.filter(
    (x) => s.checked?.[x.spec.id]?.verdict === "wrong",
  );
  const count = exercises.filter(
    (x) => s.checked?.[x.spec.id]?.verdict === "correct",
  ).length;
  function choose(i: number) {
    set(i);
    s.lastTransfer = exercises[i].spec.id;
    save();
  }
  return (
    <section>
      <div className="row">
        <select
          aria-label="Translation lesson"
          style={{ maxWidth: "100%" }}
          value={Math.floor(index/2)}
          onChange={(e) => choose(Number(e.target.value) * 2 + Number(repair))}
        >
          {exercises
            .filter((x) => !x.repair)
            .map(({ spec: x,fa },pair) => (
              <option key={x.id} value={pair}>
                {course?.[x.lesson]?.en?.title || x.topic} · {fa.slice(0,34)}
              </option>
            ))}
        </select>
        <button
          aria-pressed={!repair}
          onClick={() => choose(index - (index % 2))}
        >
          Translate · ترجمه
        </button>
        <button
          aria-pressed={repair}
          onClick={() => choose(index - (index % 2) + 1)}
        >
          Repair · اصلاح جمله
        </button>
      </div>
      <p>
        {count} / {exercises.length} correct
      </p>
      <div key={spec.id}>
        <p dir="rtl">
          {repair
            ? "جملهٔ انگلیسی را مطابق معنی فارسی اصلاح کن."
            : "جمله را به انگلیسی ترجمه کن."}
        </p>
        <h3 dir="rtl">{fa}</h3>
        {repair && <blockquote dir="ltr">{error}</blockquote>}
        <textarea
          dir="ltr"
          spellCheck={false}
          aria-label="English response"
          value={s.draft[spec.id] || ""}
          onChange={(e) => {
            s.draft[spec.id] = e.target.value;
            save();
          }}
        />
        <Check
          {...{ s, save, spec }}
          value={s.draft[spec.id] || ""}
          label="Check translation"
        />
        <details className="gReveal">
          <summary>نمونه‌ها و دلیل اصلاح</summary>
          <p dir="ltr">{spec.reference}</p>
          <p dir="ltr">{alt}</p>
          <p dir="rtl">خطای نمونه</p>
          <del dir="ltr">{error}</del>
          <p dir="rtl">{spec.rule}</p>
          <Voice text={spec.reference + " " + alt} paid={s.mode === "paid"} />
        </details>
      </div>
      <div className="row">
        <button disabled={index === 0} onClick={() => choose(index - 1)}>
          Previous
        </button>
        <button onClick={() => choose((index + 1) % exercises.length)}>
          Next exercise
        </button>
        <button
          disabled={!pending.length}
          onClick={() =>
            choose(
              exercises.indexOf(
                pending.find((x) => exercises.indexOf(x) > index) || pending[0],
              ),
            )
          }
        >
          Retry errors · {pending.length}
        </button>
      </div>
    </section>
  );
}
