import { Confusables } from "./Confusables";
import { PhrasePractice, UsageNotes, examplesFor } from "./PhrasePractice";
import { DeckImport } from "./DeckImport";
import { TextCards } from "./TextCards";
import { PlaceArticles } from "./PlaceArticles";
import React, { useEffect, useMemo, useState } from "react";
import { Word, fold, choices, gradeWord, saveWord } from "../lib/lexicon";
import { WordSources } from "./WordSources";
import { BookPractice } from "./BookPractice";
import { Check } from "./Feedback";
import { Voice } from "./Voice";

import { makeBank, personalWords, tags, levels } from "../lib/wordData";
import { WordDeck, WordEditor } from "./WordDeck";
import { when } from "../lib/wordQueue";
import { productionQueue } from "../lib/production";
function gap(w) {
  const word = fold(w.word);
  for (const x of [
    w.phrase,
    ...w.examples,
    ...(w.collocations || []).map((x) => x[0]),
  ]) {
    if (!x || fold(x) === word) continue;
    const i = (" " + x.toLowerCase().replace(/[.,!?]+$/, "") + " ").indexOf(
      " " + word + " ",
    );
    if (i >= 0) {
      const masked = x.slice(0, i) + "___" + x.slice(i + word.length);
      if (
        !fold(masked)
          .split(/[^a-z]+/)
          .includes(word)
      )
        return masked;
    }
  }
  return "";
}
function linkHint(w) {
  return w.ant
    ? "Opposite of · " + w.ant
    : w.syn
      ? "Similar to · " + w.syn
      : w.family
        ? "Word family · " + w.family
        : "";
}
function Relations({ w }) {
  return (
    <>
      {w.definition && <p>{w.definition}</p>}
      {w.syn && (
        <p>
          <b>مترادف نزدیک</b> · {w.syn}
        </p>
      )}
      {w.ant && (
        <p>
          <b>متضاد</b> · {w.ant}
        </p>
      )}
      {w.family && (
        <p>
          <b>خانواده و صورت‌های مرتبط</b> · {w.family}
        </p>
      )}
    </>
  );
}
function WordTest({ s, w, mode, all, finish, save, next, round }) {
  const [value, V] = useState(""),
    [result, R] = useState<boolean | null>(null);
  const [options] = useState(() => (mode === "meaning" ? choices(all, w) : []));
  function submit(x: string) {
    if (!x.trim() || result !== null) return;
    V(x);
    R(gradeWord(s, w, mode, x));
    save(true);
  }
  return (
    <div className="panel wordTest">
      <div className="eyebrow">
        {mode === "dictation"
          ? "Dictation · املا"
          : mode === "gap"
            ? "In context · جای خالی"
            : mode === "links"
              ? "Word links · روابط واژه"
              : "Active recall · یادآوری معنی"}
      </div>
      {mode !== "meaning" ? (
        <>
          {mode !== "dictation" ? (
            <>
              <h3>{mode === "links" ? linkHint(w) : gap(w)}</h3>
              <p dir="rtl">
                {w.fa} · همان مدخل را بنویس. حرف اول <bdi>{w.word[0]}</bdi>
              </p>
            </>
          ) : (
            <>
              <p dir="rtl">
                گوش بده و همان واژه یا عبارت را کامل بنویس. نیازی به نوشتن
                سه‌نقطه نیست.
              </p>
              <Voice
                text={w.word.replaceAll("…", " ")}
                paid={s.mode === "paid"}
              />
            </>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(value);
            }}
          >
            <input
              aria-label="Spelling answer"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={value}
              onChange={(e) => V(e.target.value)}
              disabled={result !== null}
            />
            <button
              className="primary"
              disabled={!value.trim() || result !== null}
            >
              {mode !== "dictation" ? "Check answer" : "Check spelling"}
            </button>
          </form>
        </>
      ) : (
        <>
          <h2 dir="rtl">{w.fa}</h2>
          {options.map((x) => (
            <button
              key={x.word}
              disabled={result !== null}
              onClick={() => submit(x.word)}
              className={
                "option " +
                (result === null
                  ? ""
                  : x.word === w.word
                    ? "yes"
                    : x.word === value
                      ? "selected"
                      : "")
              }
            >
              {x.word}
            </button>
          ))}
        </>
      )}
      {result !== null && (
        <div
          className="feedback"
          data-verdict={result ? "correct" : "wrong"}
          role="status"
        >
          <strong>
            {result ? "✓ Correct" : "Try again"} · {w.display || w.word}
          </strong>
          {!result && (
            <p dir="rtl">
              پاسخ تو <bdi>{value}</bdi> بود. این مدخل به صف مرور اضافه شد.
            </p>
          )}
          <p dir="rtl">{w.fa}</p>
          <p>{w.examples[0]}</p>
          <Relations w={w} />
        </div>
      )}
      {!round && <button onClick={finish}>Study word · مطالعه</button>}
      <button disabled={round && result === null} onClick={() => next(result)}>
        {result === null && !round ? "Skip · بعدی" : "Next word →"}
      </button>
    </div>
  );
}

let cached: Promise<any[]>;
export function Vocabulary(props) {
  const [pack, P] = useState<any[]>(null),
    [failed, B] = useState(false);
  useEffect(() => {
    let active = true;
    cached ??= Promise.all(
      ["/english-lexicon.json", "/word-review.json", "/local-review.json"].map(
        async (path) => {
          try {
            const r = await fetch(path);
            if (!r.ok) throw Error();
            return await r.json();
          } catch {
            return null;
          }
        },
      ),
    );
    cached
      .then((x) => {
        if (x.includes(null)) {
          cached = null;
          if (active) B(true);
        }
        if (active) P([x[0] || [], x[1] || {}, x[2] || {}]);
      })
      .catch(() => {
        cached = null;
        if (active) {
          B(true);
          P([[], {}]);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  if (!pack) return <h1>Vocabulary · در حال بارگذاری…</h1>;
  return (
    <>
      {failed && (
        <p role="alert">
          بخشی از داده‌های لغت بارگیری نشد. برای دریافت نسخهٔ کامل دوباره وارد
          واژگان شو.
        </p>
      )}
      <Library {...props} pack={pack} />
    </>
  );
}
function Library({ s, save, course, go, api, daily, pack }) {
  const base = useMemo(
    () => makeBank(course, pack[0], pack[1], pack[2]),
    [course, pack],
  );
  const all = useMemo(
    () => personalWords(base, s.personalWords),
    [base, s.personalWords],
  );
  const [screen, G] = useState(daily ? "daily" : ""),
    [level, L] = useState("");
  const [current, C] = useState(s.lastWord || all[0].word),
    [query, Q] = useState(""),
    [topic, T] = useState(""),
    [view, F] = useState("all");
  const [round, D] = useState<Word[]>([]),
    [step, S] = useState(0),
    [marks, A] = useState<any[]>([]);
  const [mode, M] = useState(s.wordRetry || ""),
    [turn, N] = useState(0);
  useEffect(() => {
    if (s.wordRetry) {
      delete s.wordRetry;
      save(true);
    }
  }, []);
  const pinned = (w) => Object.hasOwn(s.cards, w.word);
  const weak = (w) =>
    ["dictation", "meaning", "gap", "links"].some(
      (k) => s.wordStats?.[w.word]?.[k] === false,
    );
  const term = fold(query);
  const production = productionQueue(s, all);
  const [sentenceTarget, setSentenceTarget] = useState("");
  const [, refreshDue] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => refreshDue((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  function practiceSentence(x: Word) {
    G("");
    locate(x);
    setSentenceTarget(x.word);
    requestAnimationFrame(() => {
      const el =
        document.querySelector<HTMLDetailsElement>("#sentence-practice");
      if (el) {
        el.open = true;
        el.querySelector("textarea")?.focus();
        el.scrollIntoView({ block: "center" });
      }
    });
  }
  const list = all.filter(
    (w) =>
      (!topic || w.topics?.includes(topic)) &&
      (!level || level === w.level) &&
      (view === "all" ||
        (view === "core" && w.core) ||
        (view === "personal" && w.personal) ||
        (view === "academic" && w.academic) ||
        (view === "plus" && w.plus) ||
        (view === "review" && w.audit && !w.audit.match && !w.personal) ||
        (view === "held" && w.audit?.local?.hold && !w.personal) ||
        (view === "geography" && w.display && !w.personal) ||
        (view === "estimate" && w.estimated) ||
        (view === "books" && w.audit?.refs) ||
        (view === "oxford" &&
          Object.keys(w.audit?.refs || {}).some((x) =>
            x.startsWith("Oxford"),
          )) ||
        (view === "patterns" && examplesFor(w).length > 0) ||
        (view === "collocations" &&
          (w.phrase || w.collocations?.length || w.audit?.chunks?.length)) ||
        (view === "saved" && pinned(w)) ||
        (view === "weak" && weak(w))) &&
      w.search.includes(term),
  );
  if (term) {
    const rank = (x) =>
      fold(x.word) === term
        ? 0
        : fold(x.fa) === term
          ? 1
          : fold(x.word).startsWith(term)
            ? 2
            : 3;
    const ranks = new Map(list.map((x) => [x, rank(x)]));
    list.sort((a, b) => ranks.get(a) - ranks.get(b));
  }
  const w =
    round[step] ||
    (mode
      ? all.find((x) => x.word === current) || list[0]
      : list.find((x) => x.word === current) || list[0]);
  const offset = Math.max(0, Math.floor(list.indexOf(w) / 100) * 100);
  const visible = list.slice(offset, offset + 100);
  const present = w && s.cards[w.word];
  const evidence = w && s.checked?.["lex:" + w.word]?.production;
  const locate = (w) => {
    reset();
    C(w.word);
    s.lastWord = w.word;
    save(true);
  };
  const select = (a: Word) => {
    C(a.word);
    s.lastWord = a.word;
    save();
  };
  function move(step) {
    if (list.length)
      select(list[(list.indexOf(w) + step + list.length) % list.length]);
    N((x) => x + 1);
  }
  function enter(key) {
    select(w);
    M(key);
  }
  function reset() {
    T("");
    L("");
    Q("");
    F("all");
  }
  const eligible = list.filter((w) => w.personal || !w.audit?.local?.hold);
  function begin() {
    const ranked = eligible
      .map((x) => ({
        x,
        priority:
          (weak(x) ? 2 : !s.wordStats?.[x.word] ? 1 : 0) + Math.random(),
      }))
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 10)
      .map(({ x }) => x);
    D(ranked);
    S(0);
    A([]);
    M("meaning");
  }
  function quit() {
    D([]);
    M("");
    S(0);
  }
  const stat = s.wordStats?.[w?.word];
  if (screen === "confusions")
    return (
      <Confusables s={s} save={save} exit={() => G(daily ? "daily" : "")} />
    );
  if (screen === "phrases")
    return (
      <>
        <h1>Vocabulary</h1>
        <PhrasePractice words={eligible} s={s} save={save} exit={() => G("")} />
      </>
    );
  if (screen === "daily")
    return (
      <>
        <h1>Vocabulary</h1>
        <button onClick={() => G("confusions")}>
          Commonly confused words · واژه‌های مشابه
        </button>
        {production.due.length > 0 && (
          <button onClick={() => practiceSentence(production.due[0])}>
            تمرین جمله‌سازی امروز · {production.due.length} واژه
          </button>
        )}
        <WordDeck {...{ s, all, save, api }} exit={() => G("")} />
      </>
    );
  if (screen === "editor" || screen === "add")
    return (
      <>
        <h1>Vocabulary</h1>
        <WordEditor
          {...{ s, all, save, api }}
          initial={screen === "editor" ? w : null}
          close={(x) => {
            G("");
            if (x) locate(x);
          }}
        />
      </>
    );
  return (
    <>
      <div className="eyebrow">IELTS Academic · واژه و ترکیب</div>
      <h1>Vocabulary</h1>
      <p>
        {all.length} entries · {all.filter(pinned).length} saved ·{" "}
        {all.filter(weak).length} need practice
      </p>
      {!mode && (
        <details className="gReveal">
          <summary>
            Active vocabulary · جمله‌سازی تأییدشده {production.active.length} ·
            در انتظار تمرین {production.due.length}
          </summary>
          <p dir="rtl">
            تشخیص معنی یا املای درست برای کاربرد فعال کافی نیست. با هر واژه
            جمله‌ای تازه بنویس. بعد از خطا، واژه ده دقیقه بعد برمی‌گردد. مرور
            موفق با جملهٔ تازه به فاصله‌های ۱، ۳، ۷، ۱۴، ۳۰ و ۶۰ روز می‌رسد.
          </p>
          <p dir="rtl">
            نیازمند اولین جمله یا اصلاح پاسخ قبلی · {production.pending.length}
          </p>
          <div className="row">
            {production.due.slice(0, 10).map((x) => (
              <button key={x.word} onClick={() => practiceSentence(x)}>
                {x.word}
              </button>
            ))}
          </div>
        </details>
      )}
      {!mode && (
        <div className="wordActions">
          <button onClick={() => G("confusions")}>
            Commonly confused words · واژه‌های مشابه
          </button>
          <button className="primary" onClick={() => G("daily")}>
            Daily cards · مرور روزانه
          </button>
          <button onClick={() => G("add")}>
            + Add word · افزودن واژه یا عبارت
          </button>
          <button
            onClick={() => {
              reset();
              F("personal");
            }}
          >
            My words · واژه‌های من
          </button>
        </div>
      )}
      {!mode && (
        <button onClick={() => G("phrases")}>
          Phrase dictation · دیکتهٔ ترکیب‌ها
        </button>
      )}
      {!mode && <TextCards {...{ api, s, all, save }} />}
      {!mode && <DeckImport {...{ api, s, all, save }} />}
      {round.length > 0 && step < round.length && (
        <p>
          Quick test · {step + 1} / {round.length}{" "}
          <button className="link" onClick={quit}>
            Exit
          </button>
        </p>
      )}
      {round.length > 0 && step === round.length ? (
        <div className="panel">
          <h2>
            Score · {marks.filter((x) => x.ok).length} / {round.length}
          </h2>
          {marks.map((x) => (
            <button
              key={x.word.word}
              className="item"
              onClick={() => {
                reset();
                select(x.word);
                quit();
              }}
            >
              {x.ok ? "✓" : "✗"} {x.word.word} · {x.word.fa}
            </button>
          ))}
          <button className="primary" onClick={quit}>
            Back to vocabulary
          </button>
        </div>
      ) : mode && w ? (
        <WordTest
          key={w.word + mode + turn}
          {...{ s, w, mode, save, all }}
          round={round.length > 0}
          finish={() => {
            select(w);
            quit();
          }}
          next={(outcome) => {
            if (round.length) {
              A([...marks, { ok: outcome, word: w }]);
              S(step + 1);
              M(step % 2 ? "meaning" : "dictation");
              return;
            }
            if (list.length < 2) {
              reset();
              M("");
            } else if (mode === "gap" || mode === "links") {
              const i = list.indexOf(w);
              const next = [...list.slice(i + 1), ...list.slice(0, i)].find(
                (x) => (mode === "gap" ? gap(x) : linkHint(x)),
              );
              if (next) select(next);
              else quit();
            } else move(1);
          }}
        />
      ) : (
        <>
          <div className="libraryFilters">
            <input
              dir={query ? "auto" : "rtl"}
              aria-label="Search vocabulary"
              placeholder="واژه، معنی یا مثال…"
              value={query}
              onChange={(e) => {
                Q(e.target.value);
                C("");
              }}
            />
            <select
              aria-label="Word topic"
              value={topic}
              onChange={(e) => T(e.target.value)}
            >
              <option value="">All topics · موضوع‌ها</option>
              {Object.entries(tags).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              aria-label="Word level"
              value={level}
              onChange={(e) => L(e.target.value)}
            >
              <option value="">All levels · سطح</option>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <select
              aria-label="Word collection"
              value={view}
              onChange={(e) => F(e.target.value)}
            >
              <option value="all">همهٔ واژه‌ها و ترکیب‌ها</option>
              <option value="core">واژه‌های پایه و آکادمیک</option>
              <option value="plus">IELTS 7+ · منتخب با مثال</option>
              <option value="academic">Academic · دانشگاهی</option>
              <option value="personal">واژه‌های من</option>
              <option value="books">منابع کتابی · تمرین کمبریج</option>
              <option value="oxford">Oxford Word Skills · نمونه‌ها</option>
              <option value="held">خارج از انتخاب خودکار</option>
              <option value="geography">نام‌های جغرافیایی</option>
              <option value="review">بدون تطابق لفظی فارسی</option>
              <option value="estimate">سطح‌های تقریبی</option>
              <option value="patterns">ترکیب در مثال</option>
              <option value="collocations">کالوکیشن‌ها</option>
              <option value="saved">ذخیره‌شده‌ها</option>
              <option value="weak">نیازمند تمرین</option>
            </select>
            <button onClick={reset}>Reset</button>
            <button
              className="primary"
              disabled={!eligible.length}
              onClick={begin}
            >
              Quick test · آزمون کوتاه
            </button>
          </div>
          {(view === "books" || view === "oxford") && (
            <BookPractice
              key={view}
              {...{ s, all, save }}
              ox={view === "oxford"}
            />
          )}
          {w ? (
            <div className="lexLayout">
              <div className="panel wordIndex">
                <small>
                  {list.length} {list.length === 1 ? "entry" : "entries"}
                </small>
                {list.length > 100 && (
                  <div className="indexPages">
                    <button
                      disabled={!offset}
                      onClick={() => select(list[offset - 100])}
                    >
                      ←
                    </button>
                    <small>
                      {offset / 100 + 1} / {Math.ceil(list.length / 100)}
                    </small>
                    <button
                      disabled={offset + 100 >= list.length}
                      onClick={() => select(list[offset + 100])}
                    >
                      →
                    </button>
                  </div>
                )}
                <select
                  size={Math.min(12, visible.length)}
                  aria-label="Word list"
                  value={w.word}
                  onChange={(e) =>
                    select(list.find((a) => a.word === e.target.value))
                  }
                >
                  {visible.map((x) => (
                    <option value={x.word} key={x.word}>
                      {pinned(x) ? "★ " : ""}
                      {x.display || x.word}
                    </option>
                  ))}
                </select>
              </div>
              <div className="panel wordPage" key={w.word}>
                <small>
                  {w.level}
                  {w.estimated ? " · تقریبی" : ""}{" "}
                  {w.plus ? " · IELTS 7+" : w.academic ? " · Academic" : ""} ·{" "}
                  {w.topics.map((k) => tags[k]).join("، ")}
                </small>
                <h2>{w.display || w.word}</h2>
                {w.display && !w.personal && (
                  <PlaceArticles key={w.word} {...{ w, s, save }} />
                )}
                <p dir="rtl" className="gNote">
                  <b>{w.fa}</b> {w.pos && <bdi> · {w.pos}</bdi>}
                </p>
                {w.ipa && <p>US /{w.ipa}/</p>}
                <Relations w={w} />
                <WordSources w={w} />
                {w.forms?.length > 0 && (
                  <p>
                    <b>صورت‌های صرفی</b> · {w.forms.join(" · ")}
                  </p>
                )}
                {!!w.senses?.length && (
                  <details className="gReveal">
                    <summary>
                      معانی و کاربردهای فرهنگ لغت ({w.senses.length})
                    </summary>
                    {w.senses.map((sense, i) => (
                      <div className="sense" key={i}>
                        <b>
                          {sense.pos} · {sense.fa}{" "}
                          {sense.profile && (
                            <bdi dir="ltr">
                              {sense.profile} · {sense.level}
                            </bdi>
                          )}
                        </b>
                        <Relations w={sense} />
                        <blockquote>{sense.example}</blockquote>
                      </div>
                    ))}
                  </details>
                )}
                {!!w.collocations?.length && (
                  <details className="gReveal">
                    <summary>
                      Collocations · ترکیب‌ها ({w.collocations.length})
                    </summary>
                    {w.collocations.map(([phrase, ex]) => (
                      <div key={phrase + ex}>
                        <b>{phrase}</b>
                        <p>{ex}</p>
                      </div>
                    ))}
                  </details>
                )}
                {w.phrase && (
                  <p>
                    <b>Usage · کاربرد</b> · {w.phrase}
                  </p>
                )}
                <UsageNotes w={w} />
                {w.examples.map((ex) => (
                  <blockquote dir="ltr" lang="en" key={ex}>
                    {ex}
                  </blockquote>
                ))}
                <Voice
                  text={
                    w.word.replaceAll("…", " ") + ". " + w.examples.join(" ")
                  }
                  paid={s.mode === "paid"}
                />
                <div className="wordActions">
                  <button
                    className="primary"
                    disabled={pinned(w)}
                    onClick={() => {
                      saveWord(s, w);
                      save(true);
                    }}
                  >
                    {pinned(w) ? "✓ Saved" : "Save to review"}
                  </button>
                  <button onClick={() => enter("meaning")}>
                    Meaning quiz · معنی
                  </button>
                  <button onClick={() => enter("dictation")}>
                    Dictation · املا
                  </button>
                  {linkHint(w) && (
                    <button onClick={() => enter("links")}>
                      Word links · روابط واژه
                    </button>
                  )}
                  {gap(w) && (
                    <button onClick={() => enter("gap")}>
                      In context · جای خالی
                    </button>
                  )}
                  {w.personal && (
                    <button onClick={() => G("editor")}>
                      Edit card · ویرایش
                    </button>
                  )}
                  {!w.fromPack && !w.personal && !w.plus && w.lesson > 0 && (
                    <button onClick={() => go("lesson", w.lesson)}>
                      درس مرتبط ←
                    </button>
                  )}
                </div>
                {present && (
                  <p dir="rtl">
                    مرور بعدی{" "}
                    {when(present)
                      ? new Date(when(present)).toLocaleString("fa-IR")
                      : "آمادهٔ یادگیری"}
                  </p>
                )}
                {stat && (
                  <small>
                    {stat.right} correct · {stat.wrong} missed
                  </small>
                )}
                <details
                  className="gReveal"
                  id="sentence-practice"
                  key={w.word}
                  open={sentenceTarget === w.word || undefined}
                >
                  <summary>Use it in a sentence · جمله‌سازی</summary>
                  <p dir="rtl">
                    تشخیص معنی ·{" "}
                    {stat?.meaning === true
                      ? "درست"
                      : stat?.meaning === false
                        ? "نیازمند مرور"
                        : "آزموده نشده"}{" "}
                    · جمله‌سازی · مرحله {evidence?.stage || 0} از ۶
                  </p>
                  {evidence?.due && (
                    <p dir="rtl">
                      مرور جمله‌سازی ·{" "}
                      {new Date(evidence.due).toLocaleString("fa-IR")}
                    </p>
                  )}
                  {evidence?.duplicate && (
                    <p dir="rtl">
                      این جمله در نمونه‌ها یا پاسخ‌های اخیر هست. برای پیشرفت، در
                      موقعیت دیگری جمله بساز.
                    </p>
                  )}
                  {production.due.some((x) => x.word !== w.word) && (
                    <button
                      onClick={() =>
                        practiceSentence(
                          production.due.find((x) => x.word !== w.word),
                        )
                      }
                    >
                      واژهٔ بعدی برای جمله‌سازی
                    </button>
                  )}
                  <textarea
                    dir="ltr"
                    aria-label="My example"
                    value={s.draft["lex:" + w.word] || ""}
                    onChange={(e) => {
                      s.draft["lex:" + w.word] = e.target.value;
                      save();
                    }}
                  />
                  <Check
                    s={s}
                    save={save}
                    value={s.draft["lex:" + w.word]}
                    spec={{
                      id: "lex:" + w.word,
                      examples: w.examples,
                      kind: "exercise",
                      topic: w.word,
                      lesson: w.lesson,
                      word: w.word,
                      task:
                        "Write a natural English sentence using " +
                        w.word +
                        " in the sense " +
                        w.fa,
                      reference: w.examples[0] || "",
                      rule: "Require this expression or a grammatical inflection. Accept a different context, subject and meaning of the whole sentence.",
                    }}
                  />
                </details>
                <div className="row">
                  <button onClick={() => move(-1)}>← Previous</button>
                  <small>
                    {list.indexOf(w) + 1} / {list.length}
                  </small>
                  <button onClick={() => move(1)}>Next →</button>
                </div>
              </div>
            </div>
          ) : (
            <p className="panel" dir="rtl">
              واژه‌ای با این فیلترها پیدا نشد. برای دیدن همهٔ واژه‌ها Reset را
              بزن.
            </p>
          )}
          <small>
            <a
              href="/local-review-credits.txt"
              target="_blank"
              rel="noreferrer"
            >
              منابع بازبینی محلی
            </a>{" "}
            ·{" "}
            <a href="/review-credits.txt" target="_blank" rel="noreferrer">
              CEFR-J · Octanove · Tatoeba · فرهنگ فارسی
            </a>{" "}
            ·{" "}
            <a href="/vocabulary-credits.txt" target="_blank" rel="noreferrer">
              Openjam · WordNet · EnglishCue · منابع و مجوزها
            </a>
          </small>
          <details className="panel">
            <summary>Vocabulary lessons · درس‌های واژگان</summary>
            {course.slice(33, 67).map((l, i) => (
              <button
                key={l.slug}
                className="item"
                onClick={() => go("lesson", i + 33)}
              >
                {l.en.title}
              </button>
            ))}
          </details>
        </>
      )}
    </>
  );
}
