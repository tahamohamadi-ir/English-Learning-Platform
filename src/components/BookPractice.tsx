import React, { useState } from "react";
import raw from "../../data/bookCombinations.txt?raw";
import { custom } from "../lib/wordData";
import { fold } from "../lib/lexicon";

export const combinations = raw
  .trim()
  .split(/\r?\n/)
  .map((line) => line.split("|"));
const shuffle = (items) =>
  items
    .map((x) => [Math.random(), x])
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1]);
export function BookPractice({ s, all, save, ox }) {
  const pool = ox ? combinations.slice(24) : combinations.slice(0, 24);
  const scores = s.bookScores || {};
  function pick(previous = "") {
    const row = shuffle(pool.filter((x) => x[1] !== previous)).sort(
      (a, b) => (scores[a[1]] ?? 0) - (scores[b[1]] ?? 0),
    )[0];
    return {
      row,
      choices: shuffle([
        row,
        ...shuffle(pool.filter((x) => x !== row)).slice(0, 3),
      ]),
    };
  }
  const [{ row, choices }, setRound] = useState(() => pick());
  const [answer, A] = useState("");
  const [source, word, fa, text] = row;
  const known = all.find((w) => fold(w.word) === fold(word));
  const saved = known && s.cards[known.word];
  const url = ox
    ? "https://www.oup.es/wp-content/uploads/2024/07/OxfWordSkills2e-Skills-" +
      source.slice(6) +
      "-lesson.pdf" +
      (source === "OxfordElement" ? "" : ".pdf")
    : "/api/vocab-book/Cambridge#page=" + source;
  return (
    <details className="panel bookPractice">
      <summary>تمرین ترکیب‌های کتاب · {pool.length} سؤال</summary>
      <p dir="rtl">
        با توجه به معنی و جمله، ترکیب درست را انتخاب کن. تمرین‌ها تألیفی‌اند.
        موارد اشتباه در دور بعد اولویت دارند.
      </p>
      <a href={url} target="_blank" rel="noreferrer">
        {ox
          ? "Oxford Word Skills · " +
            {
              OxfordElement: "Food and drink",
              OxfordInterm: "The world around us",
              OxfordAdvan: "Figurative language",
            }[source]
          : "Cambridge Vocabulary for IELTS · PDF p. " + source}
      </a>
      <h3 dir="ltr">{text.replace(word, "___")}</h3>
      <p dir="rtl">{fa}</p>
      <div className="wordActions">
        {choices.map(([, x]) => (
          <button
            key={x}
            disabled={!!answer}
            onClick={() => {
              A(x);
              s.bookScores ??= {};
              s.bookScores[word] =
                x === word ? Math.max(1, (scores[word] || 0) + 1) : -1;
              save(true);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {answer && (
        <div
          className="feedback"
          data-verdict={word === answer ? "correct" : "wrong"}
        >
          <strong>
            {answer === word ? "✓" : "✗ " + answer + " →"} {word}
          </strong>
          <p>{text}</p>
          <button
            disabled={!!saved}
            onClick={() => {
              if (known)
                s.cards[known.word] = {
                  idx: known.lesson,
                  fa: known.fa,
                  back: text,
                  lex: true,
                };
              else
                custom(s, all, {
                  word,
                  fa,
                  level: ox
                    ? {
                        OxfordElement: "A2",
                        OxfordInterm: "B1",
                        OxfordAdvan: "C1",
                      }[source]
                    : "B2",
                  generated: "تمرین کتاب",
                  topic: "expressions",
                  pos: "phrase",
                  example: text,
                });
              save(true);
            }}
          >
            {saved ? "✓ ذخیره شد" : "افزودن به مرور روزانه"}
          </button>
          <button
            className="primary"
            onClick={() => {
              A("");
              setRound(pick(word));
            }}
          >
            ترکیب بعدی
          </button>
        </div>
      )}
    </details>
  );
}
