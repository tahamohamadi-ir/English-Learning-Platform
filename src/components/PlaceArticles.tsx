import React, { useState } from "react";
import { storeResult } from "../lib/checking";

export function articleProblem(w) {
  const article = ["Atlantic", "Arctic", "USA", "USSR"].includes(w.display);
  const target = (article ? "the " : "") + w.display;
  const sentence = w.examples.find((line) => line.includes(target));
  const source = sentence.replace(target, "___ " + w.display);
  const reason = article
    ? ["Atlantic", "Arctic"].includes(w.display)
      ? "نام اقیانوس اطلس و منطقهٔ قطب شمال در این کاربرد با the می‌آید."
      : "این نام مخفف یک عنوان سیاسی است که در انگلیسی با the به کار می‌رود."
    : "در این کاربرد نام جغرافیایی به‌تنهایی و بدون حرف تعریف می‌آید. نام بیشتر کشورها، شهرها و قاره‌ها از این الگو پیروی می‌کند.";
  return { source, answer: article ? "the" : "∅", sentence, reason };
}
export function PlaceArticles({ s, w, save }) {
  const [selected, choose] = useState("");
  const q = articleProblem(w);
  function submit(a) {
    const ok = a === q.answer;
    storeResult(
      s,
      {
        id: "geo-article:" + w.word,
        kind: "fixed",
        task: q.source,
        reference: q.sentence,
        topic: "Geographical names",
        rule: q.reason,
      },
      a,
      {
        verdict: ok ? "correct" : "wrong",
        category: ok ? "none" : "articles",
        why: q.reason,
        correction: q.sentence,
        model: "Geography",
      },
      Date.now(),
    );
    choose(a);
    save(true);
  }
  return (
    <div className="gReveal">
      <p dir="rtl">
        کدام حرف تعریف مناسب است؟ برای جای خالی بدون حرف تعریف، ∅ را بزن.
      </p>
      <p dir="ltr">{q.source}</p>
      <div className="row">
        {["the", "∅"].map((a) => (
          <button key={a} disabled={!!selected} onClick={() => submit(a)}>
            {a}
          </button>
        ))}
      </div>
      {selected && (
        <div data-verdict={selected === q.answer ? "correct" : "wrong"}>
          <strong>
            {selected === q.answer ? "✓ Correct" : "Try again"} · {q.sentence}
          </strong>
          <p dir="rtl">{q.reason}</p>
          <button onClick={() => choose("")}>Retry article</button>
        </div>
      )}
    </div>
  );
}
