import React, { useState } from "react";
import raw from "../../data/detailListening.txt?raw";
import { storeResult } from "../lib/checking";

export const details = raw
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const [key, group, prompt, answers, traps, script, tip] = line.split("|");
    return {
      id: "listen-detail-" + key,
      src: "/detail-" + key + ".mp3",
      group,
      prompt,
      answers: answers.split(";"),
      traps: traps.split(";"),
      script,
      tip,
    };
  });
const instructions = {
  Numbers: "عدد را با رقم انگلیسی بنویس. واحد در سؤال آمده است.",
  Times:
    "ساعت را با دقیقه در قالب ۱۲ یا ۲۴ ساعته بنویس. از : یا نقطه استفاده کن.",
  Dates: "روز را با رقم و ماه را با نام انگلیسی بنویس. سال لازم نیست.",
  Spelling: "فقط نام خواسته‌شده را در یک کلمه بنویس.",
};
export function normalizeDetail(text: string, group: string) {
  let x = text.toLowerCase().trim().replace(/\s+/g, " ");
  if (group === "Times")
    x = x
      .replace(/\s*([ap])\.?m\.?$/, " $1m")
      .replace(/^(\d{1,2})\s*[:.]\s*(\d{2})/, "$1:$2")
      .replace(/^0(?=\d:)/, "");
  if (group === "Dates")
    x = x
      .replace(
        /\b(jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.?(?= |$)/,
        (m) =>
          ({
            jan: "january",
            feb: "february",
            mar: "march",
            apr: "april",
            jun: "june",
            jul: "july",
            aug: "august",
            sep: "september",
            sept: "september",
            oct: "october",
            nov: "november",
            dec: "december",
          })[m.replace(".", "")],
      )
      .replace(/\b0(?=[1-9]\b)/, "");
  if (group === "Numbers")
    x = x.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
  return x;
}
export function checkDetail(item, value: string) {
  const key = normalizeDetail(value, item.group);
  const matches = (x) => normalizeDetail(x, item.group) === key;
  const ok = item.answers.some(matches);
  const why =
    (item.traps.some(matches) ? "گزینهٔ انحرافی را نوشتی. " : "") + item.tip;
  return {
    verdict: ok ? "correct" : "wrong",
    why,
    category: ok
      ? "none"
      : item.group === "Spelling"
        ? "spelling"
        : "listening",
    correction: item.answers[0],
    model: "Listening details",
  };
}
export function ListeningDetails({ s, save }) {
  const [index, set] = useState(0),
    [answer, edit] = useState(""),
    [result, show] = useState<any>(null);
  const item = details[index];
  const wrong = details.filter((x) => s.checked?.[x.id]?.verdict === "wrong");
  const groups = [...new Set(details.map((x) => x.group))];
  function move(i: number) {
    set(i);
    edit("");
    show(null);
  }
  return (
    <details className="panel" id="listening-details">
      <summary>Listen for details · تمرین عدد، ساعت، تاریخ و املا</summary>
      <p dir="rtl">
        صدای مصنوعی آفلاین · ابتدا یک بار با سرعت عادی گوش بده. بعد از بررسی
        پاسخ، برای شنیدن سرنخ دوباره پخش کن.
      </p>
      <div className="row">
        {groups.map((g) => {
          const rows = details.filter((x) => x.group === g);
          const next =
            rows.find((x) => s.checked?.[x.id]?.verdict !== "correct") ||
            rows[0];
          return (
            <button
              key={g}
              aria-pressed={g === item.group}
              onClick={() => move(details.indexOf(next))}
            >
              {g} ·{" "}
              {
                rows.filter((x) => s.checked?.[x.id]?.verdict === "correct")
                  .length
              }
              /{rows.length}
            </button>
          );
        })}
      </div>
      <h3>
        {index + 1} / {details.length} · {item.prompt}
      </h3>
      <audio
        key={item.id}
        src={item.src}
        controls
        preload="none"
        style={{ maxWidth: "100%" }}
      />
      <p dir="rtl">{instructions[item.group]}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!answer.trim() || result) return;
          const r = checkDetail(item, answer);
          storeResult(
            s,
            {
              id: item.id,
              kind: "fixed",
              task: item.prompt,
              reference: r.correction,
              topic: item.group,
              rule: item.tip,
            },
            answer,
            r,
          );
          show(r);
          save(true);
        }}
      >
        <input
          autoComplete="off"
          dir="ltr"
          aria-label="Detail answer"
          readOnly={!!result}
          value={answer}
          onChange={(e) => edit(e.target.value)}
        />
        <button className="primary" disabled={!answer.trim() || !!result}>
          Check detail
        </button>
      </form>
      {result && (
        <div data-verdict={result.verdict}>
          <strong>
            {result.verdict === "correct" ? "✓ Correct" : "Try again"} ·{" "}
            {result.correction}
          </strong>
          <p dir="rtl">{result.why}</p>
          <blockquote dir="ltr">{item.script}</blockquote>
          <button onClick={() => move(index)}>Try again</button>
        </div>
      )}
      <div className="row">
        <button
          onClick={() => move((index + details.length - 1) % details.length)}
        >
          Previous detail
        </button>
        <button onClick={() => move((index + 1) % details.length)}>
          Next detail
        </button>
        <button
          disabled={!wrong.length}
          onClick={() =>
            move(
              details.indexOf(
                wrong.find((x) => details.indexOf(x) > index) || wrong[0],
              ),
            )
          }
        >
          Retry details · {wrong.length}
        </button>
      </div>
    </details>
  );
}
