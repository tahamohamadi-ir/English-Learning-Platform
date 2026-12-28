import React, { useState } from "react";
import { estimate, marking, option, rawScore, rubricBands } from "../lib/edition";
import { band } from "../lib/study";
const tables = {
  bus: [
    ["Hospital service", "Details"],
    ["Study instrument", "1"],
    ["Minutes after handover", "2"],
    ["Screen location", "3"],
  ],
  museum: [
    ["Visitor study", "Details"],
    ["Duration (weeks)", "1"],
    ["Excluded visits", "2"],
    ["Alternative routes", "3"],
  ],
  market: [
    ["Survey design", "Selection"],
    ["Measure", "1"],
    ["Produce", "2"],
    ["Unit", "3"],
  ],
};
const diagrams = {
  lake: [
    "Reserve · north ↑",
    "M32 10V164 M42 10V164 M121 100Q198 48 244 100T121 100Z",
    [
      [16, 85, "Road"],
      [82, 100, "A"],
      [178, 96, "Lake"],
      [178, 40, "D"],
      [270, 40, "B"],
      [270, 105, "C"],
      [92, 40, "E"],
      [178, 151, "You are here"],
    ],
  ],
  island: [
    "Island · north ↑",
    "M28 105Q0 24 118 18T305 72Q320 157 170 158T28 105 M139 75H244",
    [
      [108, 79, "Tower"],
      [108, 131, "1"],
      [266, 79, "2"],
      [190, 65, "Stone path"],
    ],
  ],
  school: [
    "Playground · side view",
    "M10 144H304 M15 144V51L68 25L122 51V144 M15 51H122 M68 25V9H78 M179 121V144 M173 118a6 6 0 1 1 12 0a6 6 0 1 1 -12 0 M167 129H191 M241 144V118H248V144 M68 32L133 21 M178 145L143 162 M247 119L271 95",
    [
      [144, 22, "1"],
      [130, 168, "2"],
      [282, 92, "3"],
      [65, 92, "Science"],
      [65, 109, "block"],
    ],
  ],
  ice: [
    "Ice store · cross-section",
    "M38 12V131L158 147V165 M63 12V110L167 127V165 M282 12V131L175 147V165 M257 12V110L167 127 M51 52H100 M170 154H231",
    [
      [111, 56, "1"],
      [243, 158, "2"],
      [163, 82, "Ice"],
      [158, 106, "↘"],
    ],
  ],
  theatre: [
    "Ground floor · enter facing upwards",
    "M10 100V12H310V100H179M141 100H10 M187 12V100 M187 53H310 M160 132V102 M10 143H310",
    [
      [244, 81, "Desk"],
      [244, 37, "2"],
      [112, 120, "Doors ↑"],
      [160, 160, "1"],
    ],
  ],
  museumPlan: [
    "Museum · side view",
    "M20 115H300V10H20V115 M20 115V163H300V115 M92 115V86H154V115 M124 10V45",
    [
      [124, 61, "1"],
      [124, 105, "Entrance"],
      [157, 145, "2 · School coats"],
    ],
  ],
};
export function Figure({ q, force = false }) {
  const k = q.visual;
  if (!k || (!force && !q.first)) return null;
  if (tables[k])
    return (
      <table className="stimulus">
        <tbody>
          {tables[k].map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{j && i ? "Gap " + cell : cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  if (!diagrams[k]) return <h3 className="stimulus">{k} · Application form</h3>;
  const [title, path, labels] = diagrams[k];
  return (
    <figure className="stimulus">
      <figcaption>{title}</figcaption>
      <svg viewBox="0 0 320 178" role="img" aria-label={title}>
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" />
        {labels.map(([x, y, t]) => (
          <text
            x={x}
            y={y}
            key={t}
            textAnchor="middle"
            fill="currentColor"
            fontSize="13"
            fontWeight="600"
          >
            {t}
          </text>
        ))}
      </svg>
    </figure>
  );
}
const names = ["Listening", "Academic Reading"];
export function breakdown(x, g, i) {
  const rows: any = {};
  g.flatMap((s) => s.items).forEach((q, j) => {
    const row = (rows[q.kind] ??= {
      kind: q.kind,
      total: 0,
      right: 0,
      misses: [],
    });
    row.total++;
    if (marking(q, x.responses, i, j + 1).ok) row.right++;
    else row.misses.push(j + 1);
  });
  return Object.values<any>(rows).sort(
    (a, b) => a.right / a.total - b.right / b.total || b.total - a.total,
  );
}
const criteria = [
  "Task achievement",
  "Coherence and cohesion",
  "Lexical resource",
  "Grammar range and accuracy",
  "Task response",
  "Coherence and cohesion",
  "Lexical resource",
  "Grammar range and accuracy",
  "Fluency and coherence",
  "Lexical resource",
  "Grammar range and accuracy",
  "Pronunciation",
];
export function Insights({ groups, x, save, open }) {
  const raw = groups.map((g, i) => rawScore(x, g, i)),
    bands = raw.map((v, i) => estimate(v, i));
  const ratings = x.ratings || Array(12).fill(0);
  const [w, s] = rubricBands(ratings);
  const overall = band([...bands, w, s]);
  return (
    <section className="insights">
      <div className="eyebrow">Practice estimates · not certified</div>
      <div className="bands">
        {names.map((name, i) => (
          <div key={name}>
            <small>{name}</small>
            <h2>
              {bands[i] === null ? "Below 4" : "≈ " + bands[i].toFixed(1)}
            </h2>
            <progress value={raw[i]} max={40} />
            <p>
              {raw[i] < 30
                ? 30 - raw[i] + " more marks to 30/40"
                : "Band 7 reference reached"}
            </p>
            <details>
              <summary>Accuracy by type</summary>
              {breakdown(x, groups[i], i).map((row) => (
                <div key={row.kind} className="typeRow">
                  <b>
                    {row.kind} · {row.right}/{row.total}
                  </b>
                  <div>
                    {row.misses.map((n) => (
                      <button key={n} onClick={() => open(i, n)}>
                        Q{n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </details>
          </div>
        ))}
      </div>
      <details>
        <summary>How estimates work · compare with an official sample</summary>
        <p dir="rtl">
          هر پاسخ درست یک امتیاز دارد. در سؤال دوپاسخی ترتیب مهم نیست و پاسخ
          تکراری فقط یک امتیاز می‌گیرد. مرزهای تبدیل در نسخه‌های مختلف تغییر
          می‌کنند. برای نمرهٔ ۵ در ریدینگ، میانگین ۱۵ از ۴۰ سایت آیلتس را به جای
          ۱۶ جدول IDP مبنا گرفتیم. زیر ۱۱ پاسخ درست، نمرهٔ دقیق نمایش داده
          نمی‌شود.
        </p>
        <a
          href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail"
          target="_blank"
          rel="noreferrer"
        >
          IELTS scoring ↗
        </a>{" "}
        ·{" "}
        <a
          href="https://ielts.idp.com/thailand/results/how-ielts-is-marked"
          target="_blank"
          rel="noreferrer"
        >
          IDP ranges ↗
        </a>
        <p>
          Enter raw marks from a fresh, timed 40-question Academic reference
          test. A single comparison cannot validate difficulty.
        </p>
        {names.map((name, i) => (
          <label key={name}>
            {name}{" "}
            <select
              aria-label={name + " reference"}
              value={x.reference?.[i] ?? ""}
              onChange={(e) => {
                x.reference ??= {};
                x.reference[i] = e.target.value;
                save();
              }}
            >
              <option value="">—</option>
              {Array.from({ length: 41 }, (_, j) => (
                <option key={j}>{j}</option>
              ))}
            </select>
            {x.reference?.[i] !== undefined && x.reference[i] !== "" && (
              <> Mock − reference · {raw[i] - Number(x.reference[i])} marks</>
            )}
          </label>
        ))}
      </details>
      <details>
        <summary>
          Criterion scoring · Writing {w ?? "—"} · Speaking {s ?? "—"}
        </summary>
        <p>
          Use examiner feedback or your own judgement with the{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail"
          >
            band descriptors
          </a>
          . Each task uses four equally weighted criteria. Task 2 counts twice.
          Assess speaking across all parts using the recording.
        </p>
        {["Writing 1", "Writing 2 × 2", "Speaking"].map((name, i) => (
          <fieldset key={name}>
            <legend>{name}</legend>
            {criteria.slice(i * 4, i * 4 + 4).map((c, j) => (
              <label className="scoreField" key={c}>
                {c}
                <select
                  aria-label={name + " " + c}
                  value={ratings[i * 4 + j]}
                  onChange={(e) => {
                    ratings[i * 4 + j] = +e.target.value;
                    x.ratings = ratings;
                    save();
                  }}
                >
                  {Array.from({ length: 10 }, (_, k) => (
                    <option key={k} value={k}>
                      {k || "—"}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
        ))}
        <h3>Estimated overall · {overall || "—"}</h3>
        <p>
          Rounded to half bands for practice. Independent results remain
          separate.
        </p>
      </details>
    </section>
  );
}

export function Benchmark({ s }) {
  const attempts = [
    ...Object.values<any>(s.mockArchive || {}).flat(),
    ...Object.values<any>(s.mocks || {}),
  ].filter((t) => t.part === 4 && [2, 3].includes(t.edition) && !t.attempt);
  if (!attempts.length) return null;
  return (
    <details>
      <summary>Personal benchmark · first attempts</summary>
      <p dir="rtl">
        نمرهٔ خام یک آزمون مرجع تازه با ۴۰ سؤال را در کارنامهٔ هر آزمون وارد کن.
        اختلاف مثبت یعنی در این تمرین بیشتر از آزمون مرجع پاسخ درست داده‌ای.
        برای مقایسه، دو آزمون را در شرایط زمانی مشابه و با فاصلهٔ کوتاه انجام
        بده. تکرار آزمون‌ها از مقایسه حذف می‌شود.
      </p>
      {[...new Set(attempts.map((t) => t.edition))].sort().map((version) => (
        <div key={version}>
          <strong>Edition {version}</strong>
          {names.map((name, i) => {
            const differences = attempts
              .filter((t) => t.edition === version)
              .filter(
                (t) =>
                  t.raw && t.reference?.[i] != null && t.reference[i] !== "",
              )
              .map((t) => t.raw[i] - Number(t.reference[i]));
            return (
              <p key={name}>
                {name} · {differences.length} paired tests{" "}
                {differences.length > 0 &&
                  " · Mean gap " +
                    (
                      differences.reduce((a, b) => a + b) / differences.length
                    ).toFixed(1) +
                    " marks · range " +
                    Math.min(...differences) +
                    " to " +
                    Math.max(...differences)}
              </p>
            );
          })}
        </div>
      ))}
      <p>
        Personal comparison only. Band estimates are never adjusted
        automatically.
      </p>
    </details>
  );
}
