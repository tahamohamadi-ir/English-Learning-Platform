import React, { useState, useRef } from "react";
const choices = [
  [
    "idea",
    "برای ایده فکر کردم",
    "پیش از ضبط، سه کلیدواژه برای نظر، دلیل و مثال بنویس. یک بار دیگر بدون خواندن متن جواب بده.",
  ],
  [
    "word",
    "دنبال واژه بودم",
    "واژه‌ای را که به یادت نمی‌آمد با یک عبارت ساده‌تر توضیح بده. یک بار با همان عبارت ادامه بده.",
  ],
  [
    "sentence",
    "جمله را از نو شروع کردم",
    "اول جملهٔ اصلی را کوتاه بگو. دلیل را با because و مثال را با for example به آن اضافه کن.",
  ],
  [
    "natural",
    "مکث طبیعی یا خطای تشخیص",
    "مکث بین دو ایده می‌تواند طبیعی باشد. اگر صدایت ادامه دارد، زمان‌بندی تشخیص گفتار را ملاک قرار نده.",
  ],
];
export function PauseReview({ stats, clip, save }) {
  const [index, set] = useState(0);
  const ref = useRef<HTMLAudioElement>(null);
  const [error, warn] = useState(false);
  const rows = stats.pause_windows || [];
  if (!rows.length || !clip) return null;
  const row = rows[index];
  const current = choices.find(([id]) => id === row.tag);
  const play = async () => {
    const el = ref.current;
    try {
      el.currentTime = row.start;
      await el.play();
      warn(false);
    } catch {
      warn(true);
    }
  };
  return (
    <div className="pauseReview">
      <p dir="rtl">
        مکث‌های احتمالی بین واژه‌ها · {rows.filter((r) => r.tag).length} از{" "}
        {rows.length} بررسی شده. زمان و متن تقریبی‌اند و مکث به‌تنهایی خطا نیست.
      </p>
      <select
        aria-label="Pause location"
        value={index}
        onChange={(e) => {
          ref.current.pause();
          set(+e.target.value);
          warn(false);
        }}
      >
        {rows.map((r, j) => (
          <option value={j} key={j}>
            {r.tag ? "✓ " : ""}
            {j + 1} · {r.at}s · {r.duration}s
          </option>
        ))}
      </select>
      <blockquote dir="ltr">
        {row.before} <mark>… {row.duration}s …</mark> {row.after}
      </blockquote>
      <audio
        ref={ref}
        controls
        preload="metadata"
        style={{ maxWidth: "100%" }}
        src={"/api/clip/" + clip}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (!el.paused && el.currentTime >= row.end) el.pause();
        }}
      />
      <button type="button" onClick={play}>
        Replay pause
      </button>
      {error && <p role="alert">پخش نشد. فایل را با پخش‌کننده بررسی کن.</p>}
      <div className="row" dir="rtl">
        {choices.map(([id, text]) => (
          <button
            type="button"
            key={id}
            aria-pressed={row.tag === id}
            className={row.tag === id ? "selected" : ""}
            onClick={() => {
              if (row.tag === id) delete row.tag;
              else row.tag = id;
              save(true);
            }}
          >
            {text}
          </button>
        ))}
      </div>
      {current && <p dir="rtl">{current[2]}</p>}
    </div>
  );
}
export const indirectSpeech = (r) => r.kind === "speech" && !r.direct;
export function practiceFocus(r) {
  const bands = r.marks.slice(0, indirectSpeech(r) ? 3 : 4).map((m) => m.band);
  return bands.indexOf(Math.min(...bands));
}
export function trendValue(r) {
  return indirectSpeech(r)
    ? "متن و مکث‌ها"
    : r.limited
      ? "نمونهٔ محدود"
      : r.average;
}
