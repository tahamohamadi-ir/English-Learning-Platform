import { Transfer } from "./TranslationLab";
import { Check, Feedback } from "./Feedback";
import React, { useState } from "react";
import raw from "../../data/grammar.txt?raw";
import extended from "../../data/extendedGrammar.txt?raw";
import { patterns, subjects, verbs, conjugate } from "../lib/forms";
import { dialogues } from "../lib/answers";
import { Voice } from "./Voice";

import added from "../../data/moreExamples.txt?raw";
const extra = new Map(
  added
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [key, ...examples] = line.split("|");
      return [key, examples] as const;
    }),
);
const cleanText = (s: string) =>
  s
    .toLowerCase()
    .replace(/[*\u200c]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim();
export const topics = (raw.trim()+"\n"+extended.trim())
  .trim()
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => {
    const [lesson, en, fa, rule, one, two, ask, key,...more] = line.split("|");
    return {
      lesson: +lesson,
      en,
      fa,
      rule,
      one,
      two,
      examples: [one, two, ...(extra.get(en) || []),...more],
      ask,
      key,
      solution: ask?.replace("___", key).replace(/\s*\([^()]*\)$/, ""),
    };
  });
function Picker({ name, values, value, set }: any) {
  return (
    <label>
      <small>{name}</small>
      <select
        aria-label={name}
        value={value}
        onChange={(e) => set(+e.target.value)}
      >
        {values.map((v, i) => (
          <option key={i} value={i}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
function Drill({
  id,
  s,
  save,
  ask,
  answer,
  solution,
  rule,
  more,
  accept = [answer],
}: any) {
  const [value, V] = useState(""),
    [status, S] = useState("");
  const correct = status === "yes";
  const form = id.startsWith("form:");
  const spec = {
    id: "grammar:" + id,
    grammarId: id,
    kind: form ? ("transform" as const) : ("gap" as const),
    task: ask,
    reference: solution,
    rule,
    topic: form ? patterns[+id.slice(5).split("-")[0]][1] : id,
    accept,
  };
  function record(result) {
    S(result);
    s.grammar ??= {};
    s.grammar[id] ??= { passed: false, tries: 0, last: result };
    save();
  }
  return (
    <div className="gDrill">
      <div className="eyebrow">Your turn · تمرین</div>
      <strong dir="ltr">{ask}</strong>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.currentTarget
            .querySelector<HTMLButtonElement>(".smartCheck button")
            ?.click();
        }}
      >
        <input
          aria-label="Grammar answer"
          autoComplete="off"
          spellCheck={false}
          dir="ltr"
          value={value}
          disabled={correct || status === "show"}
          onChange={(e) => {
            V(e.target.value);
            S("");
          }}
          placeholder="Write your answer"
        />
        {!correct && status !== "show" ? (
          <>
            <Check
              key={id}
              {...{ s, save, spec, value }}
              label="Check · بررسی"
              onResult={(ok) => S(ok ? "yes" : "no")}
            />
            <button type="button" onClick={() => record("show")}>
              نمایش پاسخ و دلیل
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              S("");
              V("");
            }}
          >
            تمرین دوباره
          </button>
        )}
      </form>
      <div aria-live="polite">
        {correct && <Feedback r={s.checked?.[spec.id]} />}
        {(correct || status === "show") && (
          <div className="gKey">
            <b>
              {correct
                ? "✓ Correct"
                : status === "show"
                  ? "Model answer"
                  : "Compare with the model"}
            </b>
            <p dir="ltr">{solution}</p>
            <p dir="rtl">{rule}</p>
            {more}
          </div>
        )}
      </div>
    </div>
  );
}
function Matrix({ s, save, lesson }) {
  const initial = patterns.findIndex((p) => p[0] === lesson);
  const [p, P] = useState(initial < 0 ? 2 : initial),
    [person, H] = useState(3),
    [v, V] = useState(1),
    [kind, K] = useState(3),
    [hide, T] = useState(false);
  const { rows, verbal, aux } = conjugate(p, person, v);
  const speaker = [1, 0, 2, 3, 4, 5, 5, 7, 7, 7][person];
  const reply = conjugate(p, speaker, v).rows;
  const fullNo =
    aux === "must"
      ? patterns[p][0] === 28
        ? reply[1][2].replace("must not", "need not")
        : conjugate(19, speaker, v).rows[1][2]
      : reply[1][2];
  const reason =
    patterns[p][0] === 28
      ? "Because the safety rules require regular checks."
      : p === 0 || p === 1
        ? "Because the preparations are complete."
        : p === 16
          ? "Because the training was effective."
          : p === 17
            ? "Because the instructions were clear."
            : p === 15
              ? "Because that was the old routine."
              : p === 26
                ? "Because the deadline was yesterday."
                : "Because the project requires careful preparation.";
  const choices = [0, 1, 2, 3, 4, 5, 6, 7];
  const question =
    kind === 6 || kind === 7 || kind === 0 ? rows[3][2] : rows[0][2];
  const id = "form:" + [p, person, verbal ? v : 0, kind].join("-");
  const note =
    patterns[p][2] +
    " • " +
    "در پرسش بله و خیر، فعل کمکی را قبل از فاعل بگذار. در پاسخ کوتاه، فعل اصلی را تکرار نکن.";
  return (
    <>
      <div className="gGrid">
        <Picker
          name="Structure · ساختار"
          value={p}
          set={P}
          values={patterns.map((a) => a[1])}
        />
        <Picker
          name="Subject · فاعل"
          value={person}
          set={H}
          values={subjects.map((a) => a.join(" · "))}
        />
        {verbal && (
          <Picker
            name="Verb · فعل"
            value={v}
            set={V}
            values={verbs.map((a) => a[0] + " · " + a[6])}
          />
        )}
      </div>
      <p className="gNote" dir="rtl">
        {patterns[p][2]}
      </p>
      {verbal && (
        <p dir="ltr">
          {verbs[v].slice(0, 5).join("　·　")}
          {v === 3 && "　Present /riːd/ · Past and participle /red/"}
        </p>
      )}
      <button aria-pressed={hide} onClick={() => T(!hide)}>
        {hide ? "نمایش جدول و پاسخ‌ها" : "تمرین بدون دیدن جدول"}
      </button>
      {!hide && (
        <>
          <div className="gForms">
            {rows.map(([fa, en, text], i) => (
              <div key={i}>
                <small>
                  {fa} · {en}
                </small>
                <strong>{text}</strong>
                {i === 5 && <p>{reason}</p>}
              </div>
            ))}
          </div>
          <div className="gNote" dir="rtl">
            پاسخ کوتاه برای سؤال مثبت و منفی بر اساس واقعیت انتخاب می‌شود. در
            گفت‌وگو، وقتی یک نفر از تو سؤال می‌کند با I و وقتی از گروهتان
            می‌پرسد با we جواب بده.{" "}
            {person === 8 &&
              "برای دانشجویی که جنسیتش مشخص نیست از they مفرد با شکل فعل جمع استفاده شده است."}{" "}
            {aux === "must" &&
              "در پاسخ منفی به سؤال دربارهٔ اجبار، need not یعنی مجبور نیستی."}
          </div>
          <div className="gForms">
            <div>
              <small>پاسخ کامل مثبت</small>
              <strong>
                {rows[6][2]} {reply[0][2]}
              </strong>
            </div>
            <div>
              <small>پاسخ کامل منفی</small>
              <strong>
                {rows[7][2]} {fullNo}
              </strong>
            </div>
          </div>
          <p dir="rtl">
            برای سؤال Why علت را بگو، مثلاً با because شروع کن. برای پرسش منفی،
            Yes تأیید جملهٔ مثبت و No تأیید جملهٔ منفی است.
          </p>
          <Voice
            key={rows[3][2] + person}
            text={rows[3][2] + " " + rows[6][2] + " " + reply[0][2]}
            paid={s.mode === "paid"}
          />
        </>
      )}
      <Picker
        name="Transform · تبدیل به"
        values={choices.map((i) => rows[i][0] + " · " + rows[i][1])}
        value={choices.indexOf(kind)}
        set={(i) => K(choices[i])}
      />
      <Drill
        key={id}
        {...{ id, s, save }}
        ask={question + " → " + rows[kind][1]}
        answer={rows[kind][2]}
        accept={alternatives(rows, kind)}
        solution={rows[kind][2]}
        rule={note}
      />
    </>
  );
}
export function alternatives(rows, k) {
  const x = rows[k][2];
  const list = [x];
  if ((k === 6 || k === 7) && rows[3][2].includes(" the student ")) {
    const singular = x
      .replace("they are", "they is")
      .replace("they were", "they was")
      .replace("they have", "they has")
      .replace("they do ", "they does ")
      .replace("they do.", "they does.");
    for (const pronoun of ["he", "she"])
      list.push(singular.replace("they ", pronoun + " "));
  }
  if (k === 1) list.push(rows[2][2]);
  if (k === 7)
    list.push(
      ...list.map((x) =>
        x
          .replace(
            /(do|does|did|is|are|was|were|has|have|had|should|could|would|need) not\./,
            "$1n't.",
          )
          .replace("cannot.", "can't.")
          .replace("will not.", "won't.")
          .replace("I am not.", "I'm not."),
      ),
    );
  if (k === 4)
    list.push(rows[3][2].replace(/^(\S+) (the students?|\S+) /, "$1 $2 not "));
  return list.map((a) => a.replace(/^(Yes|No),/, "$1")).concat(list);
}
function Dialogues({ s, save }) {
  const [d, D] = useState(0),
    [show, S] = useState(false);
  const mine = s.grammarReplies?.[d] || "";
  const [label, ask, short, full, note] = dialogues[d];
  function choose(i) {
    D(i);
    S(false);
  }
  return (
    <>
      <Picker
        name="Question type · نوع سؤال"
        values={dialogues.map((a) => a[0])}
        value={d}
        set={choose}
      />
      <h3>{ask}</h3>
      <textarea
        dir="ltr"
        aria-label="My reply"
        value={mine}
        onChange={(e) => {
          s.grammarReplies ??= {};
          s.grammarReplies[d] = e.target.value;
          save();
        }}
        placeholder="Try your own answer before reading the example."
      />
      <Check
        key={d}
        s={s}
        save={save}
        value={mine}
        spec={{
          id: "dialog:" + d,
          kind: "reply",
          task: ask,
          rule: note,
          reference: full,
          topic: label,
        }}
      />
      <button className="primary" onClick={() => S(!show)}>
        {show ? "پنهان کردن جواب" : "نمایش جواب کوتاه و کامل"}
      </button>
      {show && (
        <div className="gKey">
          <small>Short reply · پاسخ کوتاه</small>
          <p>{short}</p>
          <small>Developed reply · پاسخ کامل</small>
          <p>{full}</p>
          <p dir="rtl">{note}</p>
          <Voice key={label} text={ask + " " + full} paid={s.mode === "paid"} />
        </div>
      )}
      <button onClick={() => choose((d + 1) % dialogues.length)}>
        Next question →
      </button>
    </>
  );
}
export function Grammar({
  s,
  save,
  lesson = -1,
  review = false,
  standalone = false,
  go,
  course,
}: any) {
  const [mode, M] = useState(0),
    [term, F] = useState(""),
    [local, L] = useState(lesson >= 0),
    [unit, U] = useState(-1),
    [pinned, P] = useState(false),
    [i, I] = useState(
      Math.max(
        0,
        topics.findIndex((t) =>
          standalone ? t.en === s.lastRule : t.lesson === lesson,
        ),
      ),
    );
  const pending = topics.filter(
    (t) => s.grammar?.[t.en] && !s.grammar[t.en].passed,
  );
  const count = topics.filter((t) => s.grammar?.[t.en]?.passed).length;
  const list = (review ? pending : topics).filter(
    (t) =>
      (!local || t.lesson === lesson) &&
      (unit < 0 || t.lesson === unit) &&
      (!pinned || s.rulePins?.[t.en]) &&
      cleanText([t.fa, t.en, t.rule, ...t.examples].join(" ")).includes(
        cleanText(term),
      ),
  );
  const t = list.includes(topics[i]) ? topics[i] : list[0];
  const missedForms = Object.keys(s.grammar || {}).filter(
    (key) => key.startsWith("form:") && !s.grammar[key].passed,
  );
  if (review && !pending.length && !missedForms.length) return null;
  const select = (a) => {
    I(topics.indexOf(a));
    if (standalone) {
      s.lastRule = a.en;
      save();
    }
  };
  return (
    <details className="panel gLab" open={standalone || undefined}>
      <summary>
        {review
          ? "Grammar review · " + (pending.length + missedForms.length)
          : "Grammar Lab · گرامر و پاسخ‌سازی"}{" "}
        <small>
          {count} / {topics.length}
        </small>
      </summary>
      {!review && (
        <div className="gTabs">
          {[
            "Rules · قواعد",
            "Forms · صرف فعل",
            "Q&A · روش پاسخ",
            "Translate & repair",
          ].map((a, j) => (
            <button
              type="button"
              key={j}
              className={j === mode ? "selected" : ""}
              onClick={() => M(j)}
            >
              {a}
            </button>
          ))}
        </div>
      )}
      {review && missedForms.length > 0 && (
        <details>
          <summary>Sentence transformations · {missedForms.length}</summary>
          {missedForms.slice(0, 5).map((id) => {
            const [p, i, v, k] = id.slice(5).split("-").map(Number);
            const { rows } = conjugate(p, i, v);
            return (
              <Drill
                key={id}
                {...{ id, s, save }}
                ask={
                  rows[[0, 6, 7].includes(k) ? 3 : 0][2] + " → " + rows[k][1]
                }
                answer={rows[k][2]}
                accept={alternatives(rows, k)}
                solution={rows[k][2]}
                rule={patterns[p][2]}
              />
            );
          })}
        </details>
      )}
      {mode === 0 && (!review || pending.length > 0) && (
        <>
          {lesson >= 0 && (
            <button className="link" onClick={() => L(!local)}>
              {local ? "همهٔ مباحث" : "فقط همین درس"}
            </button>
          )}
          {standalone && (
            <div className="libraryFilters">
              <select
                aria-label="Grammar unit"
                value={unit}
                onChange={(e) => U(+e.target.value)}
              >
                <option value="-1">All units · همهٔ فصل‌ها</option>
                {course.slice(0, 33).map((l, j) => (
                  <option key={j} value={j}>
                    {l.fa.title}
                  </option>
                ))}
              </select>
              <button
                className={pinned ? "selected" : ""}
                onClick={() => P(!pinned)}
              >
                ★ نشان‌شده‌ها
              </button>
              <button
                onClick={() => {
                  P(false);
                  U(-1);
                  F("");
                }}
              >
                پاک کردن فیلترها
              </button>
            </div>
          )}
          <input
            aria-label="Search grammar"
            value={term}
            onChange={(e) => F(e.target.value)}
            placeholder="جست‌وجو، مثلاً جمع یا passive"
            dir={term ? "auto" : "rtl"}
          />
          {t ? (
            <>
              <Picker
                name="Grammar topic · مبحث"
                values={list.map(
                  (a) =>
                    (s.grammar?.[a.en]?.passed ? "✓ " : "") +
                    a.en +
                    " · " +
                    a.fa,
                )}
                value={list.indexOf(t)}
                set={(n) => select(list[n])}
              />
              <div key={t.en}>
                <h3>
                  {t.en} · {t.fa}
                </h3>
                {standalone && (
                  <div>
                    <button
                      onClick={() => {
                        s.rulePins ??= {};
                        s.rulePins[t.en] = !s.rulePins[t.en];
                        s.lastRule = t.en;
                        save();
                      }}
                    >
                      {s.rulePins?.[t.en] ? "★ حذف نشان" : "☆ نشان کردن"}
                    </button>
                    <button
                      onClick={() => {
                        s.lastRule = t.en;
                        save();
                        go("lesson", t.lesson);
                      }}
                    >
                      درس کامل و تمرین‌ها ←
                    </button>
                  </div>
                )}
                <p dir="rtl" className="gNote">
                  {t.rule}
                </p>
                <div className="gForms">
                  {t.examples.map((e, j) => (
                    <div key={j}>
                      <small>Example {j + 1}</small>
                      <strong dir="ltr" lang="en">
                        {e
                          .split("*")
                          .map((part, k) =>
                            k % 2 ? <mark key={k}>{part}</mark> : part,
                          )}
                      </strong>
                    </div>
                  ))}
                </div>
                {standalone && (
                  <details className="gReveal">
                    <summary>Listen · شنیدن مثال‌ها</summary>
                    <Voice
                      text={t.examples.join(" ").replaceAll("*", "")}
                      paid={s.mode === "paid"}
                    />
                  </details>
                )}
                <Drill
                  id={t.en}
                  {...{ s, save }}
                  ask={t.ask}
                  answer={t.key}
                  solution={t.solution}
                  rule={t.rule}
                />
                <div className="row">
                  <button
                    onClick={() =>
                      select(
                        list[(list.indexOf(t) + list.length - 1) % list.length],
                      )
                    }
                  >
                    ← Previous
                  </button>
                  <small>
                    {list.indexOf(t) + 1} / {list.length}
                  </small>
                  <button
                    onClick={() =>
                      select(list[(list.indexOf(t) + 1) % list.length])
                    }
                  >
                    Next rule →
                  </button>
                  <button
                    onClick={() => {
                      s.cards[t.ask] ??= {
                        idx: t.lesson,
                        back: t.solution,
                        fa: t.rule,
                      };
                      save();
                    }}
                    disabled={!!s.cards[t.ask]}
                  >
                    {s.cards[t.ask] ? "Saved" : "Save to review"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p dir="rtl">
              نتیجه‌ای نیست. جست‌وجو را پاک کن یا همهٔ مباحث را انتخاب کن.
            </p>
          )}
        </>
      )}
      {mode === 1 && <Matrix {...{ s, save, lesson }} />}
      {mode === 3 && <Transfer {...{ s, save, lesson, course }} />}
      {mode === 2 && <Dialogues s={s} save={save} />}
    </details>
  );
}

