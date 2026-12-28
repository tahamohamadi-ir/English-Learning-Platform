import React from "react";
import raw from "../../data/lessonPairs.txt?raw";
import { Check } from "./Feedback";
export const pairs = raw
  .trim()
  .split(/\r?\n/)
  .map((x) => x.split("|"));
export function Contrast({ i, s, save, title, fa }) {
  const [before, after, reason] = pairs[i];
  const id = "revision:" + i;
  const task =
    "Revise or develop this draft for " +
    title +
    ". Keep relevant facts. A clearer alternative is fine. Draft: " +
    before;
  return (
    <section className="panel contrast">
      <div className="eyebrow">From draft to answer · بازنویسی</div>
      {i === 64 && (
        <p dir="rtl">
          نامه‌نگاری جنرال برای مسیر آکادمیک اختیاری است. اینجا تفاوت شروع نامه
          و گزارش را تمرین کن.
        </p>
      )}
      <p dir={fa ? "rtl" : "ltr"}>
        {fa
          ? "پیش‌نویس را بخوان. بسته به موضوع درس، خطا را اصلاح کن یا بیان را دقیق‌تر کن. بعضی جمله‌ها از نظر دستوری درست‌اند."
          : "Revise the draft for accuracy, precision or clarity. Some drafts are grammatical but could be clearer."}
      </p>
      <blockquote dir="ltr">{before}</blockquote>
      <textarea
        dir="ltr"
        aria-label="Lesson revision"
        placeholder="Write your revision…"
        value={s.draft[id] || ""}
        onChange={(e) => {
          s.draft[id] = e.target.value;
          save();
        }}
      />
      <Check
        s={s}
        save={save}
        spec={{
          id,
          lesson: i,
          kind: "exercise",
          topic: title,
          task,
          reference: after,
          rule:
            reason +
            " Accept equivalent revisions and other relevant personal examples.",
        }}
        value={s.draft[id]}
      />
      <details>
        <summary>Compare & explain · نمونه و دلیل</summary>
        <p dir="ltr" lang="en">
          <b>{after}</b>
        </p>
        <p dir="rtl">{reason}</p>
      </details>
    </section>
  );
}
