import React from "react";
import { teacherCriterion, teacherReference } from "../lib/ratingEvidence";

export function comparisonRows(assessed, criteria = false) {
  type Sample = { score: number; ref: number };
  const groups = new Map<string, Map<string, Sample>>();
  for (const [id, ratings] of Object.entries<any>(assessed || {})) {
    for (const r of [...ratings].sort((a, b) => b.time - a.time)) {
      const speech = !["essay", "report"].includes(r.kind);
      const labels = speech
        ? ["Fluency", "Lexis", "Grammar", "Pronunciation"]
        : [
            r.kind === "essay" ? "Task response" : "Task achievement",
            "Coherence",
            "Lexis",
            "Grammar",
          ];
      for (const i of criteria ? [0, 1, 2, 3] : [-1]) {
        if ((i === 3 || i === -1) && speech && !r.direct) continue;
        const ref = criteria
          ? teacherCriterion(r, i)
          : teacherReference(r).reference;
        const predicted = criteria ? r.marks?.[i]?.band : r.average;
        if (
          !Number.isFinite(ref) ||
          ref < 1 ||
          ref > 9 ||
          !Number.isFinite(predicted) ||
          predicted < 1 ||
          predicted > 9 ||
          !r.source
        )
          continue;
        const key = [
          r.kind === "essay"
            ? "Writing 2"
            : r.kind === "report"
              ? "Writing 1"
              : r.direct
                ? "Speaking (audio)"
                : "Speaking (indirect)",
          r.model,
          r.calibration?.version || "legacy",
          ...(criteria ? [labels[i]] : []),
        ].join(" · ");
        const samples = groups.get(key) || new Map<string, Sample>();
        const source = JSON.stringify([id, r.source]);
        if (!samples.has(source))
          samples.set(source, {
            score: Math.round(predicted * 2) / 2,
            ref: Math.round(ref * 2) / 2,
          });
        groups.set(key, samples);
      }
    }
  }
  return [...groups].map(([key, samples]) => {
    const data = [...samples.values()];
    const differences = data.map((x) => x.score - x.ref);
    const n = differences.length;
    return {
      key,
      n,
      reached: data.filter((x) => x.ref >= 7).length,
      missed: data.filter((x) => x.ref >= 7 && x.score < 7).length,
      falsePositive: data.filter((x) => x.ref < 7 && x.score >= 7).length,
      bias: differences.reduce((sum, d) => sum + d, 0) / n,
      mae: differences.reduce((sum, d) => sum + Math.abs(d), 0) / n,
      close: differences.filter((d) => Math.abs(d) <= 0.5).length,
    };
  });
}

export function MarkerComparison({ report, ratings, save, names }) {
  const { mean, explicit, reference, conflict } = teacherReference(report);
  const delta =
    reference === null
      ? NaN
      : (Math.round(report.average * 2) - Math.round(reference * 2)) / 2;
  return (
    <details className="gReveal">
      <summary>Compare with a teacher · مقایسه با نظر مدرس</summary>
      <p dir="rtl">
        فقط نمرهٔ مدرس برای همین نسخهٔ پاسخ را ثبت کن. برای نوشتن، نمرهٔ همین تکلیف
        را وارد کن. نمرهٔ کلی آزمون مناسب نیست. این اطلاعات روی دستگاه می‌ماند و
        برای مدل ارسال نمی‌شود.
      </p>
      <p dir="rtl">
        اگر مدرس برای هر معیار جداگانه نمره داده، همان نمره را ثبت کن. بخش‌های
        نامشخص را خالی بگذار. این نمره‌ها برای اولویت‌بندی تمرین‌ها استفاده
        می‌شوند. نمرهٔ تلفظ باید از شنیدن صدا به دست آمده باشد.
      </p>
      {names.map((name, i) => {
        const n = teacherCriterion(report, i);
        const indirect =
          i === 3 &&
          !report.direct &&
          !["essay", "report"].includes(report.kind);
        return (
          <div key={name}>
            <label>
              {name}{" "}
              <select
                aria-label={"Teacher criterion " + name}
                value={n ?? ""}
                onChange={(e) => {
                  const value = e.target.value;
                  for (const r of ratings)
                    if (r.source === report.source && r.kind === report.kind) {
                      const marks = Array.from({ length: 4 }, (_, j) =>
                        teacherCriterion(r, j),
                      );
                      marks[i] = value ? Number(value) : null;
                      r.teacherMarks = marks;
                    }
                  save(true);
                }}
              >
                <option value="">—</option>
                {Array.from({ length: 9 }, (_, j) => (
                  <option key={j} value={j + 1}>
                    {j + 1}
                  </option>
                ))}
              </select>
            </label>
            {n !== null && !indirect && (
              <small> · AI − teacher = {report.marks[i].band - n}</small>
            )}
          </div>
        );
      })}
      <label>
        Teacher band{" "}
        <select
          aria-label="Teacher band"
          value={report.teacherBand ?? ""}
          onChange={(e) => {
            const value = e.target.value;
            for (const r of ratings)
              if (r.source === report.source && r.kind === report.kind) {
                if (value) r.teacherBand = Number(value);
                else delete r.teacherBand;
              }
            save(true);
          }}
        >
          <option value="">Not recorded</option>
          {Array.from({ length: 17 }, (_, i) => (
            <option key={i} value={1 + i / 2}>
              {1 + i / 2}
            </option>
          ))}
        </select>
      </label>
      {mean !== null && (
        <p dir="rtl" role="status">
          میانگین چهار معیار مدرس · {mean} از ۹.{" "}
          {explicit
            ? "نمرهٔ جداگانهٔ مدرس در محاسبه استفاده می‌شود."
            : "این میانگین در تعیین سطح و آزمون تمرینی استفاده می‌شود."}
          {conflict && (
            <strong>
              {" "}
              اختلاف بیش از یک‌چهارم نمره است. نمرهٔ واردشده و چهار معیار را
              دوباره بررسی کن.
            </strong>
          )}
        </p>
      )}
      {Number.isFinite(delta) &&
        !(report.kind === "speech" && !report.direct) && (
          <p dir="rtl">
            اختلاف با مدرس پس از گرد کردن به نزدیک‌ترین نیم‌نمره ·{" "}
            {delta === 0
              ? "یکسان"
              : Math.abs(delta) +
                (delta > 0 ? " نمره بالاتر" : " نمره پایین‌تر")}{" "}
            {Math.abs(delta) >= 1
              ? " · برای این پاسخ معیارها را با مدرس مرور کن."
              : ""}
          </p>
        )}
    </details>
  );
}
export function ComparisonHistory({ assessed }) {
  const rows = [...comparisonRows(assessed), ...comparisonRows(assessed, true)];
  if (!rows.length) return null;
  return (
    <div className="panel">
      <h3>Teacher comparison</h3>
      {rows.map((x) => (
        <div key={x.key}>
          <strong>{x.key}</strong>
          <p dir="rtl">
            {x.n} پاسخ · میانگین اختلاف مطلق {x.mae.toFixed(2)} · میانگین نمرهٔ
            مدل منهای نمرهٔ مدرس <bdi>{x.bias.toFixed(2)}</bdi> · {x.close} پاسخ
            با حداکثر نیم نمره اختلاف
          </p>
          <p dir="rtl">
            {x.reached > 0 && (
              <>
                از {x.reached} مورد با نمرهٔ مدرس ۷ یا بالاتر، مدل {x.missed}{" "}
                مورد را زیر ۷ برآورد کرد.{" "}
              </>
            )}
            {x.n > x.reached && (
              <>
                از {x.n - x.reached} مورد زیر ۷، مدل {x.falsePositive} مورد را ۷
                یا بالاتر برآورد کرد.
              </>
            )}
          </p>
        </div>
      ))}
      <p dir="rtl">
        فقط آخرین ارزیابی هر مدل برای هر پاسخ و تکلیف شمرده می‌شود. داده‌ها از
        نمرات واردشده در تاریخچهٔ موجود هستند. این اعداد به نمرهٔ بعدی اضافه
        نمی‌شوند.
      </p>
    </div>
  );
}
