import React, { useState } from "react";
import { Voice } from "./Voice";
import type { Word } from "../lib/lexicon";
import { fold } from "../lib/lexicon";
import dataset from "../../data/patterns.json";
type Pattern = { phrase: string; index: number; kind: string; hits: number[] };
const patterns: Record<string, Pattern[]> = dataset;
export function examplesFor(w: Word) {
  if (w.personal || w.audit?.local?.hold || !Object.hasOwn(patterns, w.word))
    return [];
  return patterns[w.word].flatMap((p) => {
    const primary = w.examples[p.index];
    if (primary?.includes(p.phrase))
      return [{ ...p, example: primary, role: "" }];
    const alternate = w.senses?.find((s) => s.example?.includes(p.phrase));
    return alternate
      ? [
          {
            ...p,
            example: alternate.example as string,
            role: alternate.pos as string,
          },
        ]
      : [];
  });
}
export function UsageNotes({ w }) {
  const rows = examplesFor(w);
  if (!rows.length) return null;
  return (
    <details className="gReveal">
      <summary>Word combinations · ترکیب در مثال ({rows.length})</summary>
      {rows.map((p) => {
        const ex = p.example,
          i = ex.indexOf(p.phrase);
        return (
          <div key={p.phrase}>
            {p.role && <small>کاربرد دیگر · {p.role}</small>}
            <p dir="ltr">
              {ex.slice(0, i)}
              <mark>{p.phrase}</mark>
              {ex.slice(i + p.phrase.length)}
            </p>
            <small dir="rtl">
              {
                {
                  object: "فعل و مفعول",
                  modifier: "گروه اسمی",
                  adverb: "ترکیب با قید",
                }[p.kind]
              }{" "}
              ·{" "}
              {p.hits.some(Boolean)
                ? p.hits
                    .map((n, j) =>
                      n
                        ? ["Brown", "Reuters", "Tatoeba"][j] + " (" + n + ")"
                        : "",
                    )
                    .filter(Boolean)
                    .join("، ")
                : "فقط از مثال درس"}
            </small>
          </div>
        );
      })}
      <p dir="rtl">
        عددها تعداد متن‌های حاوی عبارت در مجموعه‌های محلی هستند. این شمارش
        به‌تنهایی رایج بودن یا درستی معنی را تأیید نمی‌کند.
      </p>
    </details>
  );
}
export function phrasePool(words: Word[]) {
  const pairs = new Map<string, { phrase: string; example: string }>();
  for (const w of words)
    for (const p of examplesFor(w)) {
      if (p.hits.some(Boolean))
        pairs.set(p.phrase, { phrase: p.phrase, example: p.example });
    }
  return [...pairs.values()];
}
export function choosePhrase(pool, log, skip = "", now = Date.now()) {
  const candidates = pool.filter((x) => x.phrase !== skip || pool.length === 1);
  const due = candidates.filter((x) => log[x.phrase]?.due <= now);
  const unseen = candidates.filter((x) => !log[x.phrase]);
  const choices = due.length ? due : unseen.length ? unseen : candidates;
  return choices[Math.floor(Math.random() * choices.length)];
}
export function PhrasePractice({ s, words, save, exit }) {
  const [pool] = useState(() => phrasePool(words));
  const [current, pick] = useState(() =>
    choosePhrase(pool, s.phraseReviews || {}),
  );
  const [text, write] = useState(""),
    [heard, enable] = useState(false),
    [shown, reveal] = useState(false),
    [turn, next] = useState(0);
  const log = s.phraseReviews || {};
  const due = pool.filter((x) => log[x.phrase]?.due <= Date.now()).length;
  if (!current)
    return (
      <div className="panel">
        <p dir="rtl">
          برای این فیلتر ترکیب دارای شاهد متنی پیدا نشد. فیلتر را تغییر بده.
        </p>
        <button onClick={exit}>Back to vocabulary</button>
      </div>
    );
  const { phrase, example } = current;
  const correct = fold(text).replace(/[.!?]+$/, "") === phrase;
  function grade() {
    if (!heard || shown || !text.trim()) return;
    const previous = log[phrase];
    const streak = correct ? (previous?.streak || 0) + 1 : 0;
    const delay = streak
      ? [1, 3, 7, 14, 30][Math.min(4, streak - 1)] * 86400000
      : 60000;
    s.phraseReviews = log;
    log[phrase] = {
      streak,
      attempts: (previous?.attempts || 0) + 1,
      misses: (previous?.misses || 0) + Number(!correct),
      due: Date.now() + delay,
    };
    reveal(true);
    save(true);
  }
  return (
    <div className="panel">
      <button onClick={exit}>Back to vocabulary</button>
      <h2>Phrase dictation</h2>
      <p>
        {pool.length} phrases · {due} due
      </p>
      <p dir="rtl">
        ترکیب شنیده‌شده را دقیق بنویس. غلط‌ها بعد از یک دقیقه در اولویت مرور
        قرار می‌گیرند. اگر تلفظ مبهم است بدون ثبت خطا از سؤال بگذر.
      </p>
      <div key={turn} onEndedCapture={() => enable(true)}>
        <Voice text={phrase + "."} paid={s.mode === "paid"} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          grade();
        }}
      >
        <input
          aria-label="Heard phrase"
          autoComplete="off"
          spellCheck={false}
          value={text}
          disabled={shown}
          onChange={(e) => write(e.target.value)}
        />
        <button className="primary" disabled={!heard || shown || !text.trim()}>
          Check phrase
        </button>
      </form>
      {shown && (
        <>
          <h3>
            {correct ? "Correct" : "Compare spelling"} · {phrase}
          </h3>
          <blockquote>{example}</blockquote>
          <p>Review · {new Date(log[phrase].due).toLocaleString()}</p>
        </>
      )}
      <button
        onClick={() => {
          pick(choosePhrase(pool, log, phrase));
          write("");
          enable(false);
          reveal(false);
          next(turn + 1);
        }}
      >
        {shown ? "Next phrase" : "Skip phrase"}
      </button>
    </div>
  );
}
