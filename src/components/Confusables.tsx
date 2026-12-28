import React, { useState } from "react";
import { groups, items, pairs, queue, grade } from "../lib/confusions";
import { Voice } from "./Voice";
export function Confusables({ s, save, exit }) {
  const [filter, set] = useState(""),
    [typed, toggle] = useState(false),
    [quiz, start] = useState(null),
    [answer, edit] = useState(""),
    [feedback, show] = useState(null);
  const plan = usePlan(s);
  const available = queue(s, filter);
  function begin(list) {
    edit("");
    show(null);
    start(
      list?.map((q) => ({
        ...q,
        options:
          Math.random() < 0.5 ? [q.pair.a, q.pair.b] : [q.pair.b, q.pair.a],
      })),
    );
  }
  const q = quiz?.[0];
  function submit(value) {
    if (!value.trim() || feedback !== null) return;
    show(grade(s, q, value));
    edit(value);
    save(true);
  }
  function example(x) {
    return (
      <div key={x.id}>
        <p dir="ltr" lang="en">
          {x.full}
        </p>
        <Voice text={x.full} paid={s.mode === "paid"} />
      </div>
    );
  }
  return (
    <>
      <h1>Commonly confused words</h1>
      <button onClick={() => (quiz ? begin(null) : exit())}>
        {quiz ? "بازگشت به فهرست" : "بازگشت به واژگان"}
      </button>
      <section className="card" dir="rtl">
        {q ? (
          <>
            <small>
              {groups[q.pair.group]} · {quiz.length} سؤال باقی مانده
            </small>
            <h2 dir="ltr" lang="en">
              {q.task}
            </h2>
            {feedback === null ? (
              typed ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(answer);
                  }}
                >
                  <p dir="ltr">
                    {q.pair.a} / {q.pair.b}
                  </p>
                  <input
                    dir="ltr"
                    aria-label="پاسخ"
                    autoComplete="off"
                    spellCheck={false}
                    value={answer}
                    onChange={(e) => edit(e.target.value)}
                  />
                  <button>بررسی پاسخ</button>
                </form>
              ) : (
                <div className="wordActions">
                  {q.options.map((w) => (
                    <button key={w} onClick={() => submit(w)}>
                      {w}
                    </button>
                  ))}
                </div>
              )
            ) : (
              <div role="status">
                <h3>
                  {feedback
                    ? "درست بود"
                    : "پاسخ شما «" +
                      answer +
                      "» بود. پاسخ درست «" +
                      q.word +
                      "» است."}
                </h3>
                {example(q)}
                <p>{q.pair.why}</p>
                <strong>کاربرد واژهٔ دیگر</strong>
                {example(
                  items.find((x) => x.pair === q.pair && x.word !== q.word),
                )}
                <p>
                  مرور بعدی این جمله ·{" "}
                  {new Date(s.checked[q.id].next).toLocaleString("fa-IR")}
                </p>
                <button
                  onClick={() => {
                    edit("");
                    show(null);
                    start(quiz.slice(1));
                  }}
                >
                  ادامه
                </button>
                {!feedback && (
                  <button onClick={() => begin(quiz)}>تلاش دوباره</button>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <h2>{quiz ? "این دور تمام شد" : "واژه‌های مشابه"}</h2>
            {!filter && (
              <div>
                <p>
                  برنامهٔ امروز تا ۵ جملهٔ جدید دارد. مرورهای سررسیدشده و جفت‌هایی
                  که اشتباه کردی در اولویت‌اند. تمرین آزاد هم در سهمیهٔ جدید حساب
                  می‌شود.
                </p>
                <button
                  disabled={!plan.list.length}
                  onClick={() => begin(plan.list)}
                >
                  تمرین روزانه · {plan.reviewCount} مرور در صف · {plan.newCount}{" "}
                  جدید
                </button>
                {!plan.list.length && (
                  <p>
                    تمرین روزانهٔ فعلی تمام شد.{" "}
                    {Number.isFinite(plan.next) &&
                      "مرور بعدی " +
                        new Date(plan.next).toLocaleString("fa-IR")}
                  </p>
                )}
              </div>
            )}
            <select
              aria-label="موضوع"
              value={filter}
              onChange={(e) => set(e.target.value)}
            >
              <option value="">همهٔ موضوع‌ها</option>
              {Object.entries(groups).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={typed}
                onChange={(e) => toggle(e.target.checked)}
              />{" "}
              تایپ پاسخ بدون گزینه
            </label>
            <p>
              در حالت تایپی فقط یکی از دو واژهٔ هر جفت را بنویس. پاسخ اشتباه پس
              از ۱۰ دقیقه برمی‌گردد.
            </p>
            <button
              disabled={!available.length}
              onClick={() => begin(available.slice(0, 10))}
            >
              شروع تمرین · {available.length} جملهٔ آماده
            </button>
            {pairs
              .filter((p) => !filter || p.group === filter)
              .map((p) => (
                <details key={p.key}>
                  <summary dir="ltr">
                    {p.a} / {p.b}
                  </summary>
                  <p>{p.why}</p>
                  {items.filter((x) => x.pair === p).map(example)}
                  <button
                    onClick={() =>
                      begin(queue(s, p.key, Number.MAX_SAFE_INTEGER))
                    }
                  >
                    تمرین این جفت
                  </button>
                </details>
              ))}
          </>
        )}
      </section>
    </>
  );
}
import { contrastPlan } from "../lib/confusions";
function usePlan(s) {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 15000);
    return () => clearInterval(id);
  }, []);
  return contrastPlan(s);
}
export function ContrastLink({ s, open }) {
  const plan = usePlan(s);
  return (
    <button className="dailyLink" onClick={open}>
      <b>Daily contrasts · واژه‌های مشابه</b>
      <span dir="rtl">
        {plan.reviewCount} مرور سررسیدشده · {plan.newCount} جملهٔ جدید در این دور
        {!plan.list.length &&
          Number.isFinite(plan.next) &&
          " · مرور بعدی " + new Date(plan.next).toLocaleString("fa-IR")}
      </span>
      <b>←</b>
    </button>
  );
}
