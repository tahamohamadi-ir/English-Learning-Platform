import React, { useEffect, useRef, useState } from "react";
import { categories } from "../lib/checking";
import { pool, compose, fresh, historyFor } from "../lib/quality";
import { focusList, makeItem, markTraining, payload, today } from "../lib/adaptive";
import { Check, Feedback } from "./Feedback";
import { Voice } from "./Voice";
import { providerLabel } from "../lib/providers";

export function Training({ s, save, stats = false }: any) {
  const [now, T] = useState(Date.now),
    [chosen, C] = useState(""),
    [busy, B] = useState(false),
    [msg, M] = useState("");
  const state = useRef(s);
  state.current = s;
  useEffect(() => {
    state.current = s;
    const t = setInterval(() => T(Date.now()), 30000);
    return () => {
      state.current = null;
      clearInterval(t);
    };
  }, []);
  const list = focusList(s, Math.max(now, Date.now()));
  if (!list.length) return null;
  const item = s.dailyDrill;
  const f = list.find((x) => x.key === (item?.key || chosen)) || list[0];
  const ready = list.filter((x) => x.ready);
  const recent = (s.trainingHistory || []).filter(
    (r) => r.day === today(Date.now()),
  );
  const stamp = (t) =>
    new Date(t).toLocaleString("fa-IR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  const label = (x) => categories[x.cat] + " · " + x.topic;
  async function start(ai, original = false) {
    if (busy || s.dailyDrill) return;
    const mode = s.mode;
    const model = mode === "paid" ? s.paid || "gpt-4.1-mini" : s.model;
    const candidates = pool(s, f);
    const past = historyFor(s, f);
    const provider = s.provider || "openai";
    const label = providerLabel(provider);
    const controlled = mode === "local" && !original && candidates.length > 0;
    const request = {
      ...payload(f, mode, model, provider),
      ...(controlled
        ? {
            frames: candidates.map(({ data }) => ({
              question: data.question,
              focus: data.why,
            })),
          }
        : {}),
    };
    if (
      ai &&
      mode === "paid" &&
      !confirm(
        "ساخت و کنترل تمرین با " +
          model +
          " حداکثر دو درخواست هزینه‌دار به " +
          label +
          " دارد. موضوع، سؤال یا پیشنهاد ارزیاب، نمونهٔ اصلاح، سطح و چند سؤال اخیر همین مبحث ارسال شود؟",
      )
    )
      return;
    B(true);
    M("");
    let data,
      source = "Offline";
    if (ai) {
      try {
        const r = await fetch("/api/drill", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        });
        if (!r.ok) throw Error();
        data = await r.json();
        if (controlled) data = compose(candidates, data, f, past);
        if (!data.why || !fresh(data.question, past)) {
          data = null;
          throw Error();
        }
        source = model + (controlled ? " · Guided" : "");
      } catch {
        data = null;
        if (state.current === s)
          M("مدل در دسترس نبود یا سؤال تأیید نشد. یک تمرین محلی جایگزین شد.");
      }
    }
    if (state.current !== s) return;
    B(false);
    if (mode !== s.mode || s.dailyDrill) return;
    data ??= candidates[0]?.data;
    if (!data) {
      M(
        "تمرین تازهٔ تأییدشده برای این سطح باقی نمانده. تولید با مدل یا موضوع دیگری را امتحان کن.",
      );
      return;
    }
    s.drillSeen ??= [];
    s.drillSeen.push({ cat: f.cat, question: data.question });
    s.dailyDrill = makeItem(f, data, source);
    save(true);
  }
  return (
    <section className="panel training">
      <div className="eyebrow">Adaptive practice · تمرین شخصی</div>
      <h2>
        {ready.length} due · {list.filter((x) => x.level === 5).length} mastered
      </h2>
      <p dir="rtl">
        امروز {recent.length} تمرین، {recent.filter((r) => r.ok).length} پاسخ
        درست. برای تسلط، پنج مرور موفق در موعدهای جدا لازم است. پاسخ اشتباه در
        مرور، تمرین تازه را ده دقیقه بعد برمی‌گرداند.
      </p>
      {stats ? (
        <div>
          {list.map((x) => (
            <p dir="rtl" key={x.key}>
              {label(x)} · {x.level}/5 · {x.correct} درست از {x.tries} ·{" "}
              {x.ready ? "آمادهٔ مرور" : stamp(x.due)}
            </p>
          ))}
        </div>
      ) : (
        <>
          <select
            aria-label="Practice focus"
            value={f.key}
            disabled={busy || !!item}
            onChange={(e) => {
              C(e.target.value);
              M("");
            }}
          >
            {list.map((x) => (
              <option key={x.key} value={x.key}>
                {x.ready ? "● " : ""}
                {label(x)} · {x.level}/5
              </option>
            ))}
          </select>
          <small dir="rtl">
            هدف تمرین {item?.target || f.target}{" "}
            {f.basis && " · آخرین آزمون " + f.basis} ·{" "}
            {
              ["تشخیص مستقیم", "بازنویسی و تمایز", "استنباط و دقت"][
                (item?.target || f.target) - 5
              ]
            }{" "}
            · سطح تقریبی
          </small>
          <progress max={5} value={f.level} aria-label="Mastery" />
          <p dir="rtl">
            {f.key.includes(":rating:")
              ? "بر اساس ارزیابی اخیر"
              : f.key.endsWith(":mock")
                ? "بر اساس آخرین آزمون"
                : "بر اساس " + f.total + " خطا در دفتر"}{" "}
            ·{" "}
            {f.ready
              ? "نوبت مرور رسیده"
              : "مرور بعدی " +
                stamp(f.due) +
                " · تمرین زودتر از موعد امتیاز تسلط ندارد."}
          </p>
          {!item ? (
            <>
              {s.mode !== "off" && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => start(true)}
                >
                  {busy
                    ? "در حال ساخت و کنترل…"
                    : s.mode === "paid"
                      ? "Generate · OpenAI"
                      : "Generate · Local AI · هدایت‌شده"}
                </button>
              )}
              {s.mode === "local" && (
                <button disabled={busy} onClick={() => start(true, true)}>
                  Original · سؤال آزاد محلی
                </button>
              )}
              <button disabled={busy} onClick={() => start(false)}>
                Instant practice · تمرین فوری
              </button>
            </>
          ) : (
            <>
              <small>{item.model}</small>
              {item.context &&
                (item.cat === "listening" ? (
                  <Voice text={item.context} paid={s.mode === "paid"} />
                ) : (
                  <blockquote>{item.context}</blockquote>
                ))}
              <h3 dir="ltr">{item.question}</h3>
              {!item.result && item.canType && (
                <button
                  onClick={() => {
                    item.recall = !item.recall;
                    save();
                  }}
                >
                  {item.recall
                    ? "Show choices · نمایش گزینه‌ها"
                    : "Write instead · پاسخ تایپی"}
                </button>
              )}
              {!item.result && item.canType && item.recall ? (
                <>
                  <input
                    aria-label="Recall answer"
                    dir="ltr"
                    value={item.draft || ""}
                    placeholder="Write from memory"
                    onChange={(e) => {
                      item.draft = e.target.value;
                      save();
                    }}
                  />
                  <Check
                    s={s}
                    save={save}
                    value={item.draft}
                    showLast={false}
                    spec={{
                      id: "recall:" + f.key,
                      kind: item.question.includes("___") ? "gap" : "exercise",
                      topic: f.topic,
                      task: [item.context, item.question]
                        .filter(Boolean)
                        .join(" "),
                      reference: item.answer,
                      rule: "Use the provided context. Accept equivalent wording.",
                    }}
                    record={(answer, result) => {
                      markTraining(s, item, answer, Date.now(), result);
                      T(Date.now());
                    }}
                  />
                </>
              ) : (
                item.options.map((x) => (
                  <button
                    key={x}
                    className={
                      "option " +
                      (item.result
                        ? x === item.answer
                          ? "yes"
                          : x === item.result.answer
                            ? "selected"
                            : ""
                        : "")
                    }
                    disabled={!!item.result}
                    onClick={() => {
                      markTraining(s, item, x);
                      T(Date.now());
                      save(true);
                    }}
                  >
                    {x}
                  </button>
                ))
              )}
              {item.result && (
                <div
                  className="feedback"
                  data-verdict={item.result.ok ? "correct" : "wrong"}
                  role="status"
                >
                  <strong>
                    {item.result.ok ? "✓ Correct" : "Review"} · {item.answer}
                  </strong>
                  {item.result.evaluation && (
                    <>
                      <p dir="ltr">{item.result.answer}</p>
                      <Feedback r={item.result.evaluation} />
                    </>
                  )}
                  <p dir="rtl">{item.why}</p>
                  {item.cat === "listening" && <p>{item.context}</p>}
                  <small dir="rtl">
                    {item.result.valid
                      ? "مرور بعدی " + stamp(item.result.due)
                      : "تمرین تکمیلی · زمان مرور تغییر نکرد."}
                  </small>
                </div>
              )}
              <button
                onClick={() => {
                  if (!item.result) {
                    s.skippedDrills ??= {};
                    s.skippedDrills[f.key] = (s.skippedDrills[f.key] || 0) + 1;
                  }
                  delete s.dailyDrill;
                  C("");
                  M("");
                  save(true);
                }}
              >
                {item.result ? "Next focus · ادامه" : "Skip · کنار گذاشتن"}
              </button>
            </>
          )}
          {msg && (
            <p dir="rtl" role="status">
              {msg}
            </p>
          )}
        </>
      )}
    </section>
  );
}
