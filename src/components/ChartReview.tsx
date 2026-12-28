import React from "react";
import { chartRows, checkChart, change } from "../lib/chartFacts";
export function ChartReview({ task, answer }) {
  const rows = chartRows(task);
  if (!rows.length || !answer.trim()) return null;
  const feedback = checkChart(rows, answer);
  return (
    <details className="gReveal">
      <summary>Check figures · بررسی محلی اعداد</summary>
      <p dir="rtl">
        این ابزار فقط الگوهای صریح مثل{" "}
        <bdi>rose from 20% in 2010 to 30% in 2015</bdi> را بررسی می‌کند. برای
        تطبیق دقیق، نام سری و هر دو سال را در همان جمله بنویس. نمره‌ای ثبت
        نمی‌شود.
      </p>
      {feedback.map(({ quote, note }, i) => (
        <div key={i}>
          <blockquote dir="ltr">{quote}</blockquote>
          <p dir="rtl">{note}</p>
        </div>
      ))}
      {!feedback.length && (
        <p dir="rtl">
          الگوی قابل بررسی پیدا نشد. اعداد را با داده‌های زیر مقایسه کن.
        </p>
      )}
      {rows.map((r) => {
        const c = change(r.values[0], r.values.at(-1));
        return (
          <div dir="ltr" key={r.name}>
            <strong>{r.name}</strong>
            <p>
              {r.labels
                .map((k, i) => k + " → " + r.values[i] + "%")
                .join(" · ")}
            </p>
            {r.timeline && (
              <p>
                {r.labels[0]}–{r.labels.at(-1)} · {c.points} percentage points ·{" "}
                {c.relative === null
                  ? "relative change undefined"
                  : c.relative + "% relative change"}
              </p>
            )}
          </div>
        );
      })}
      <p dir="rtl">
        برای واحد درصد، مقدار اول را از مقدار آخر کم کن. برای درصد تغییر نسبی،
        همین اختلاف را بر مقدار اول تقسیم و در ۱۰۰ ضرب کن. در نمودارهای سهم
        بودجه از روی درصدها به‌تنهایی نمی‌توان مبلغ هزینه را مقایسه کرد.
      </p>
    </details>
  );
}
