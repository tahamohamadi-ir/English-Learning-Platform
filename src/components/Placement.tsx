import React from "react";
import { latest } from "./Assessment";
import {
  bank,
  diagnose,
  interview,
  reading,
  scripts,
  sections,
  tasks,
} from "../lib/placementData";
import "../styles/placement.css";

export function Placement({ s, save, go, course, Input, Recorder, Rate }: any) {
  const p = s.placement ?? { step: 0, id: 1, answers: [[], [], [], []] };
  const step = p.step,
    prefix = "placement-" + p.id + "-";
  const clips = interview.map((_, i) => prefix + "s" + i);
  const ratings = [
    latest(s, prefix + "w0"),
    latest(s, prefix + "w1"),
    latest(s, prefix + "interview", clips),
  ];
  const report = diagnose(p.answers, ratings);
  const history = s.placementHistory || [];
  const previous = history.find((x) => x.id !== p.id);
  function change(next = step) {
    p.step = next;
    s.placement = p;
    save(true);
    if (step !== next) window.scrollTo(0, 0);
  }
  function apply() {
    const entry = { ...report, id: p.id, time: Date.now() };
    s.placementHistory = [entry, ...history.filter((x) => x.id !== p.id)].slice(
      0,
      10,
    );
    s.baseline = true;
    s.picks = report.picks;
    delete s.screen;
    p.locked = true;
    save(true);
  }
  const counts = [
    ...report.scores.map((r) => r.attempted + "/" + r.total),
    ratings.slice(0, 2).filter(Boolean).length + "/2",
    ratings[2] ? "1/1" : "0/1",
    "",
  ];
  return (
    <div className="placement">
      <div className="eyebrow">IELTS Academic · Baseline {p.id}</div>
      <h1>Starting assessment</h1>
      <p dir="rtl">
        ۴۰ سؤال، دو تکلیف نوشتاری و سه بخش گفتاری. حدود ۹۰ تا ۱۱۰ دقیقه زمان در
        نظر بگیر. می‌توانی بین بخش‌ها توقف کنی. برای هر پاسخ نوشتاری و کل مصاحبه
        جداگانه ارزیابی را اجرا کن.
      </p>
      <div className="placeTabs">
        {sections.map((x, i) => (
          <button key={x} aria-pressed={i === step} onClick={() => change(i)}>
            {x} {counts[i]}
          </button>
        ))}
      </div>
      {step < 4 &&
        [0, 1].map((k) => (
          <section className="panel" key={step + "-" + k}>
            {step === 2 && <blockquote>{reading[k]}</blockquote>}
            {step === 3 && (
              <>
                <h3>Track {k + 1} · Listen once before answering</h3>
                <audio
                  controls
                  preload="metadata"
                  src={"/placement-" + k + ".wav"}
                />
                {p.locked && (
                  <details>
                    <summary>Transcript</summary>
                    {scripts[k]}
                  </details>
                )}
              </>
            )}
            {bank[step].map(([, topic, q, opts, key, why], i) => {
              if (Math.floor(i / 5) !== k) return null;
              const choice = p.answers[step][i];
              return (
                <fieldset key={i}>
                  <legend>
                    {i + 1}. {q}
                  </legend>
                  {(opts.startsWith("True|")
                    ? [0, 1, 2]
                    : [
                        [1, 2, 0],
                        [0, 2, 1],
                        [2, 1, 0],
                        [1, 0, 2],
                        [2, 0, 1],
                        [0, 1, 2],
                      ][(step * 7 + i * i + 3 * i + p.id * (i + 1)) % 6]
                  ).map((j) => (
                    <label key={j}>
                      <input
                        type="radio"
                        name={"q" + step + "-" + i}
                        disabled={!!p.locked}
                        checked={choice === j}
                        onChange={() => {
                          p.answers[step][i] = j;
                          change();
                        }}
                      />
                      {opts.split("|")[j]}
                    </label>
                  ))}
                  {p.locked && (
                    <div>
                      <strong>
                        {choice === key ? "✓" : "✗"} {topic} ·{" "}
                        {opts.split("|")[key]}
                      </strong>
                      <p dir="rtl">{why}</p>
                    </div>
                  )}
                </fieldset>
              );
            })}
          </section>
        ))}
      {step === 4 &&
        tasks.map((task, i) => {
          const id = prefix + "w" + i;
          return (
            <section className="panel" key={id}>
              <h2>
                Task {i + 1} · {i ? 40 : 20} min
              </h2>
              <p>{i ? task : task.split(" Urban:")[0]}</p>
              {!i && (
                <table>
                  <thead>
                    <tr>
                      {["Area", 2010, 2015, 2020].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th>Urban</th>
                      <td>64%</td>
                      <td>82%</td>
                      <td>94%</td>
                    </tr>
                    <tr>
                      <th>Rural</th>
                      <td>28%</td>
                      <td>55%</td>
                      <td>86%</td>
                    </tr>
                  </tbody>
                </table>
              )}
              <Input area id={id} placeholder="Write your response…" />
              <p>
                {s.draft[id]?.match(/\S+/g)?.length || 0} words · minimum{" "}
                {i ? 250 : 150}
              </p>
              <Rate id={id} task={task} kind={i ? "essay" : "report"} />
            </section>
          );
        })}
      {step === 5 && (
        <>
          {interview.map((q, i) => (
            <section className="panel" key={clips[i]}>
              <h2>Part {i + 1}</h2>
              <p>{q}</p>
              <Recorder id={clips[i]} />
            </section>
          ))}
          <Rate
            kind="speech"
            id={prefix + "interview"}
            clips={clips}
            task={interview.join("\n")}
          />
        </>
      )}
      {step < 6 ? (
        <button className="primary" onClick={() => change(step + 1)}>
          Next · {sections[step + 1]}
        </button>
      ) : (
        <>
          <section className="panel">
            <h2>
              Gap report ·{" "}
              {report.complete ? "All sections rated" : "Provisional"}
            </h2>
            <p dir="rtl">
              درصدها مربوط به همین سؤال‌هاست و به نمرهٔ آیلتس تبدیل نمی‌شود.
              نتیجهٔ ثبت‌نشده در محاسبه صفر نیست. هر خطا سرنخی برای تمرین است.
            </p>
            {report.scores.map(({ right, total, attempted }, i) => (
              <button className="item" key={i} onClick={() => change(i)}>
                {sections[i]} ·{" "}
                {attempted ? right + "/" + attempted + " correct" : "—"} ·{" "}
                {total - attempted} left{" "}
                {previous &&
                  " · Previous " + previous.scores[i].right + "/" + total}
              </button>
            ))}
            <h3>Practice estimates · target 7+</h3>
            {report.bands.map((r, i) => (
              <button
                className="item"
                key={i}
                onClick={() => change(i === 2 ? 5 : 4)}
              >
                {["Task 1", "Task 2", "Interview"][i]} ·{" "}
                {r
                  ? (i === 2 && !r.direct ? "Transcript" : r.average) +
                    " · " +
                    r.model +
                    (r.teacher ? " · Teacher " + r.used : "") +
                    (r.tentative ? " · Verify feedback" : "") +
                    (r.limited ? " · Limited sample" : "") +
                    (r.confidence === "low" ? " · Low confidence" : "") +
                    (i === 2 && !r.direct ? " · Indirect pronunciation" : "")
                  : "Awaiting assessment"}
              </button>
            ))}
            <p>
              Estimated Writing (1:2) · {report.means[0]?.toFixed(2) ?? "—"}　
              Speaking · {report.means[1]?.toFixed(2) ?? "—"}
            </p>
            {report.bands.some((r) => r?.tentative || r?.teacher) && (
              <p dir="rtl">
                نمرهٔ مدرس برای همان پاسخ در محاسبه اولویت دارد. در نبود آن،
                نمونهٔ محدود، ارزیابی کم‌اطمینان یا گفتار بدون بررسی مستقیم صدا
                در میانگین وارد نمی‌شود. پیشنهادهای «نیازمند بررسی» وزن کمتری
                دارند. در آزمون داخلی روی ۱۲ پاسخ نوشتاری، هر دو مدل محلی Qwen
                3.5 چهار و نه میلیاردی هر پنج پاسخ سطح ۷ به بالا را پایین‌تر از
                ۷ برآورد کردند.
              </p>
            )}
            {!report.objective ? (
              <p dir="rtl">برای ذخیرهٔ نتیجه هر ۴۰ سؤال را پاسخ بده.</p>
            ) : (
              <>
                <p dir="rtl">
                  ذخیره، پاسخ‌های چهار بخش اول را قفل و کلید و توضیح را باز
                  می‌کند. بعداً می‌توانی ارزیابی نوشتاری و گفتاری را تکمیل و
                  برنامه را به‌روز کنی.
                </p>
                <button className="primary" onClick={apply}>
                  {p.locked
                    ? "Update daily plan"
                    : report.complete
                      ? "Save assessment"
                      : "Save provisional plan"}
                </button>
              </>
            )}
            {p.locked && (
              <>
                <button onClick={() => go("today")}>Daily plan →</button>
                <h3>Review priorities · {report.gaps.length}</h3>
                {report.gaps.map((g) => (
                  <details key={g.area}>
                    <summary>
                      {g.area}
                      {g.tentative && " · نیازمند بررسی"}
                    </summary>
                    <p dir="auto">{g.tip}</p>
                    <button onClick={() => go("lesson", g.lesson)}>
                      {course[g.lesson].en.title} →
                    </button>
                  </details>
                ))}
                <p dir="rtl">
                  تکرار از همین سؤال‌ها استفاده می‌کند و ممکن است نتیجه تحت
                  تأثیر حافظه باشد. برای تأیید سطح یک آزمون آزمایشی تازه بده.
                </p>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Start again with the same questions? Saved reports remain available.",
                      )
                    ) {
                      s.placement = {
                        step: 0,
                        id: p.id + 1,
                        answers: [[], [], [], []],
                      };
                      save(true);
                      window.scrollTo(0, 0);
                    }
                  }}
                >
                  Retake assessment
                </button>
              </>
            )}
          </section>
          {history.map((h) => (
            <details className="panel" key={h.id}>
              <summary>
                Saved #{h.id} · {new Date(h.time).toLocaleString()} ·{" "}
                {h.complete ? "Rated" : "Provisional"}
              </summary>
              {h.scores.map((r, i) => (
                <p key={i}>
                  {sections[i]} · {r.right}/{r.total}
                </p>
              ))}
              <p>
                Writing · {h.means[0]?.toFixed(2) ?? "—"}　 Speaking ·{" "}
                {h.means[1]?.toFixed(2) ?? "—"}
              </p>
              {h.gaps.map((g) => (
                <p key={g.area}>
                  {g.area} · {g.tip}
                </p>
              ))}
            </details>
          ))}
        </>
      )}
    </div>
  );
}
