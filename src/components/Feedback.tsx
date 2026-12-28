import { items as contrastItems, grade as gradeContrast } from "../lib/confusions";
import React, { useEffect, useRef, useState } from "react";
import { categories, groups, storeResult, evaluate, Prompt } from "../lib/checking";

export function Feedback({ r }) {
  if (!r) return null;
  return (
    <div dir="rtl" className="feedback" data-verdict={r.verdict} role="status">
      <strong>
        {r.verdict === "correct"
          ? "✓ پاسخ پذیرفته شد"
          : r.verdict === "wrong"
            ? categories[r.category] || "نیاز به اصلاح"
            : "نتیجه قطعی نیست؛ اشتباهی ثبت نشد"}
      </strong>
      {r.grammar && (
        <p>
          {[
            ["grammar", "گرامر"],
            ["meaning", "معنی"],
            ["instruction", "دستور تمرین"],
          ].map(([k, label]) => (
            <span key={k}>
              {label} {r[k] === "pass" ? "✓" : r[k] === "fail" ? "✗" : "؟"}　
            </span>
          ))}
        </p>
      )}
      {r.fragment && (
        <p>
          بخش مورد بررسی <bdi dir="ltr">{r.fragment}</bdi>
        </p>
      )}
      <p dir="auto">{r.why}</p>
      {r.correction && (
        <>
          <small>پیشنهاد اصلاح</small>
          <p dir="ltr">
            <b>{r.correction}</b>
          </p>
        </>
      )}
      {r.tip && <p dir="auto">{r.tip}</p>}
      <small>{r.model}</small>
    </div>
  );
}

export function Check({
  s,
  save,
  spec,
  value,
  onResult,
  record,
  label = "Smart check · تصحیح هوشمند",
  disabled = false,
  showLast = true,
}: {
  s: any;
  save: any;
  spec: Prompt;
  value: string;
  onResult?: (ok: boolean) => void;
  record?: (answer: string, result: any) => void;
  label?: string;
  disabled?: boolean;
  showLast?: boolean;
}) {
  const [busy, B] = useState(false),
    [out, O] = useState<any>();
  const now = useRef({ value, id: spec.id, s, mode: s.mode });
  now.current = { value, id: spec.id, s, mode: s.mode };
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const answer = (value || "").trim();
  const last = s.checked?.[spec.id];
  const r =
    out?.answer === answer && out?.id === spec.id
      ? out
      : showLast && last?.answer === answer
        ? last
        : null;
  async function run() {
    if (!answer || busy) return;
    const mode = s.mode;
    B(true);
    O(null);
    const valid = () =>
      active.current &&
      now.current.s === s &&
      now.current.value === value &&
      now.current.id === spec.id &&
      now.current.mode === mode;
    try {
      const result = await evaluate(s, spec, answer);
      if (!result || !valid()) return;
      O({ ...result, answer, id: spec.id });
      if (result.verdict === "uncertain") return;
      if (record) record(answer, result);
      else storeResult(s, spec, answer, result);
      onResult?.(result.verdict === "correct");
      save(true);
    } catch (e) {
      if (valid())
        O({ answer, id: spec.id, verdict: "uncertain", why: e.message });
    } finally {
      if (active.current) B(false);
    }
  }
  return (
    <div className="smartCheck">
      <button
        type="button"
        className="primary"
        disabled={disabled || busy || !answer}
        onClick={run}
      >
        {busy ? "در حال بررسی…" : label}
      </button>
      {busy ? (
        <small>
          در صورت تغییر پاسخ یا خروج از تمرین، نتیجه کنار گذاشته می‌شود.
        </small>
      ) : (
        <Feedback r={r} />
      )}
    </div>
  );
}

export function Mistakes({ s, save, go = null, done, compact = false }: any) {
  const summary = groups(s);
  const [filter, F] = useState(""),
    [history, H] = useState(false),
    [pos, P] = useState(0),
    [details, D] = useState(false);
  const [value, V] = useState(""),
    [success, S] = useState("");
  if (!summary.length)
    return compact ? null : (
      <div className="panel" dir="rtl">
        هنوز خطای جدیدی ثبت نشده است. پاسخ‌های نیازمند اصلاح اینجا بر اساس موضوع
        مرتب می‌شوند.
      </div>
    );
  const rows = summary
    .filter((g) => !filter || g.key === filter)
    .flatMap((g) => g.list.slice().reverse())
    .filter((e) => history || !e.fixed);
  const selected = history
    ? rows
    : rows.filter(
        (e, i) => rows.findIndex((o) => o.spec.id === e.spec.id) === i,
      );
  const entry = selected[pos % selected.length];
  function reset() {
    D(false);
    V("");
    S("");
  }
  const spec = entry?.spec;
  const contrast = contrastItems.find((q) => q.id === spec?.id);
  return (
    <section className="panel errorBook">
      <div className="eyebrow">Mistake journal · دفتر خطاها</div>
      <h2>
        {s.correctionLog.length} attempts to review ·{" "}
        {s.correctionLog.filter((e) => !!e.fixed).length} corrected
      </h2>
      <p dir="rtl">
        هر دسته تعداد تمرین‌های حل‌نشده و تعداد دفعات خطا را نشان می‌دهد. موضوعی
        را انتخاب کن تا همان مهارت را دوباره تمرین کنی.
      </p>
      <div className="errorGrid" dir="rtl">
        {summary.map((g) => (
          <button
            key={g.key}
            type="button"
            aria-pressed={filter === g.key}
            className={filter === g.key ? "selected" : ""}
            onClick={() => {
              if (compact) {
                go("review");
                return;
              }
              F(filter === g.key ? "" : g.key);
              P(0);
              reset();
            }}
          >
            <b>{categories[g.key] || g.key}</b>
            <span>
              {g.open.size} تمرین باز · {g.total} خطا
            </span>
          </button>
        ))}
      </div>
      {compact ? (
        <button onClick={() => go("review")}>Review →</button>
      ) : (
        <>
          <button
            onClick={() => {
              H(!history);
              P(0);
              reset();
            }}
          >
            {history ? "تمرین‌های حل‌نشده" : "تاریخچه، شامل اصلاح‌شده‌ها"}
          </button>
          {filter && (
            <button
              onClick={() => {
                F("");
                P(0);
                reset();
              }}
            >
              همهٔ موضوع‌ها
            </button>
          )}
          {success && (
            <p dir="rtl" role="status">
              ✓ اصلاح شد · {success}
            </p>
          )}
          {entry ? (
            <div className="journalRow" key={entry.at + spec.id}>
              <small>
                {(pos % selected.length) + 1} / {selected.length} ·{" "}
                {new Date(entry.at).toLocaleDateString("fa-IR")} · {spec.topic}{" "}
                {entry.fixed ? "✓" : ""}
              </small>
              <h3 dir="auto">{spec.task}</h3>
              {contrast &&
                !history &&
                [contrast.pair.a, contrast.pair.b].map((word) => (
                  <button
                    className="option"
                    key={word}
                    onClick={() => {
                      if (gradeContrast(s, contrast, word)) {
                        reset();
                        S(spec.topic);
                      } else D(true);
                      save(true);
                    }}
                  >
                    {word}
                  </button>
                ))}
              {spec.focus &&
                !history &&
                spec.choices.map((x) => (
                  <button
                    className="option"
                    key={x}
                    onClick={() => {
                      if (x !== spec.reference) {
                        D(true);
                        return;
                      }
                      storeResult(s, spec, x, {
                        verdict: "correct",
                        category: "none",
                        model: "Answer key",
                      });
                      reset();
                      S(spec.topic);
                      save(true);
                    }}
                  >
                    {x}
                  </button>
                ))}
              {spec.kind !== "fixed" && !history && (
                <>
                  <textarea
                    aria-label="Retry answer"
                    dir="auto"
                    placeholder="Try a new answer…"
                    value={value}
                    onChange={(e) => V(e.target.value)}
                  />
                  <Check
                    s={s}
                    save={save}
                    spec={spec}
                    value={value}
                    showLast={false}
                    onResult={(ok) => {
                      if (!ok) return;
                      if (spec.quiz) {
                        s.answers[spec.quiz] = { ok: true };
                        s.draft[spec.quiz] = value;
                        delete s.errors[spec.quiz];
                        done?.(spec.quiz);
                      }
                      reset();
                      S(spec.topic);
                    }}
                  />
                </>
              )}
              {spec.word && (
                <button
                  onClick={() => {
                    s.lastWord = spec.word;
                    s.wordRetry = spec.wordMode;
                    save(true);
                    go("vocabulary");
                  }}
                >
                  Retry word · تمرین واژه
                </button>
              )}
              {spec.lesson != null && (
                <button onClick={() => go("lesson", spec.lesson)}>
                  Open lesson →
                </button>
              )}
              {spec.source && (
                <button
                  onClick={() =>
                    go(
                      spec.source.startsWith("audio")
                        ? "revisitListening"
                        : "revisitReading",
                      Number(spec.source.replace(/\D/g, "")),
                    )
                  }
                >
                  Open practice →
                </button>
              )}
              {spec.skill != null && (
                <button onClick={() => go("technique", spec.skill)}>
                  Open technique →
                </button>
              )}
              <button type="button" onClick={() => D(!details)}>
                {details ? "پنهان کردن" : "جواب قبلی و علت خطا"}
              </button>
              {selected.length > 1 && (
                <button
                  onClick={() => {
                    P((pos + 1) % selected.length);
                    reset();
                  }}
                >
                  تمرین بعدی
                </button>
              )}
              {(details || history) && (
                <>
                  <p dir="auto">{entry.answer}</p>
                  <Feedback r={entry} />
                  {entry.fixed && (
                    <div>
                      <small>
                        Corrected ·{" "}
                        {new Date(entry.fixed).toLocaleDateString("fa-IR")}
                      </small>
                      <p dir="auto">{entry.fixedAnswer}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <p dir="rtl">تمرین باز در این دسته باقی نمانده است.</p>
          )}
        </>
      )}
    </section>
  );
}
