import React, { useEffect, useState, useRef } from "react";
import { levels, tags, custom } from "../lib/wordData";
import { fold, gradeWord } from "../lib/lexicon";
import { queue, rateCard, todayWords, when } from "../lib/wordQueue";
import { Voice } from "./Voice";
import { providerLabel } from "../lib/providers";

const stamp = (time) =>
  new Date(time).toLocaleString("fa-IR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export function DailyLink({ s, open }) {
  const stats = todayWords(s);
  const due = Object.values<any>(s.cards).filter(
    (c) => c.lex && (c.schedule || c.retryAt) && when(c) <= Date.now(),
  ).length;
  return (
    <button className="dailyLink" onClick={open}>
      <b>Daily cards · فلش‌کارت روزانه</b>
      <span>
        {stats.reviews} مرور امروز · {due} مرور سررسیدشده · سقف جدید{" "}
        {stats.limit}
      </span>
      <b>←</b>
    </button>
  );
}
export function WordDeck({ s, all, save, api, exit }) {
  const [, tick] = useState(0),
    [busy, B] = useState(false),
    [shown, H] = useState(""),
    [draft, D] = useState({ key: "", text: "" }),
    [checked, V] = useState<boolean | null>(null),
    [note, N] = useState(""),
    [err, E] = useState("");
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 5000);
    return () => clearInterval(t);
  }, []);
  const q = queue(s, all),
    { stats } = q;
  const w = all.find((w) => w.word === (shown || draft.key)) || q.word;
  const card = w && s.cards[w.word];
  const reveal = !!shown && shown === w?.word;
  const reverse = s.reverseCards;
  function set(key, value) {
    s[key] = value;
    H("");
    D({ key: "", text: "" });
    V(null);
    N("");
    save(true);
  }
  async function rate(score) {
    if (busy || !reveal) return;
    B(true);
    E("");
    try {
      const schedule = await rateCard(
        s,
        w.word,
        {
          idx: w.lesson,
          fa: w.fa,
          back: w.examples[0] || w.phrase || "",
          ...card,
          lex: true,
        },
        score,
        api,
      );
      N(w.word + " · مرور بعدی " + stamp(schedule.due));
      H("");
      D({ key: "", text: "" });
      V(null);
      save(true);
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="panel lexDeck">
      <div className="row">
        <h2>Daily cards · مرور امروز</h2>
        <button disabled={busy} onClick={exit}>
          Back to vocabulary
        </button>
      </div>
      <div className="lexStats" dir="rtl">
        {[
          [q.due, "سررسید"],
          [q.newCount, "تازهٔ باقی‌مانده"],
          [stats.reviews, "مرور امروز"],
          [stats.again, "تکرار امروز"],
          [q.mastered, "تثبیت‌شده"],
        ].map(([n, label]) => (
          <div key={label}>
            <b>{n}</b>
            {label}
          </div>
        ))}
      </div>
      <details>
        <summary>Daily settings · تنظیم برنامه</summary>
        <p dir="rtl">
          اول کارت‌های سررسیدشده، بعد کارت‌هایی که خودت ذخیره کرده‌ای و سپس
          لغت‌های تازه از فیلترهای زیر می‌آیند. با صفر کردن سقف، فقط مرورهای
          قبلی را انجام می‌دهی.
        </p>
        <div className="libraryFilters">
          <label>
            New per day
            <select
              disabled={busy}
              value={stats.limit}
              onChange={(e) => set("wordLimit", +e.target.value)}
            >
              {[0, 3, 5, 10, 15, 20, 30, 50].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              disabled={busy}
              type="checkbox"
              checked={!!s.savedOnly}
              onChange={(e) => set("savedOnly", e.target.checked)}
            />{" "}
            فقط کارت‌های ذخیره‌شده
          </label>
          <select
            aria-label="Daily level"
            disabled={busy || s.savedOnly}
            value={s.wordLevel || ""}
            onChange={(e) => set("wordLevel", e.target.value)}
          >
            <option value="">All levels</option>
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <select
            aria-label="Daily topic"
            disabled={busy || s.savedOnly}
            value={s.wordTopic || ""}
            onChange={(e) => set("wordTopic", e.target.value)}
          >
            <option value="">همهٔ موضوع‌ها</option>
            {Object.entries(tags)
              .filter(([k]) => k !== "personal")
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
          <label>
            <input
              disabled={busy || s.savedOnly}
              type="checkbox"
              checked={!!s.wordAcademic}
              onChange={(e) => set("wordAcademic", e.target.checked)}
            />{" "}
            Academic
          </label>
          <label>
            <input
              disabled={busy}
              type="checkbox"
              checked={!!reverse}
              onChange={(e) => set("reverseCards", e.target.checked)}
            />{" "}
            فارسی به انگلیسی
          </label>
        </div>
      </details>
      {note && (
        <p role="status" dir="auto">
          {note}
        </p>
      )}
      {w ? (
        <div className="flashFace" key={w.word}>
          <small>
            {card?.schedule ? "Review" : "New"} · {w.level} ·{" "}
            {tags[w.topics[0]]}
          </small>
          <h2 dir="auto">{reverse ? w.fa : w.display || w.word}</h2>
          {!reveal ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (reverse && draft.text.trim()) {
                  V(gradeWord(s, w, "dictation", draft.text));
                  save(true);
                }
                H(w.word);
              }}
            >
              {reverse && (
                <label>
                  املای همان مدخل را بنویس یا بدون تایپ، پاسخ را ببین
                  <input
                    dir="ltr"
                    aria-label="Card spelling"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    value={draft.text}
                    onChange={(e) => D({ key: w.word, text: e.target.value })}
                  />
                </label>
              )}
              <button className="primary">
                {reverse && draft.text.trim()
                  ? "Check spelling"
                  : "Reveal · نمایش پاسخ"}
              </button>
            </form>
          ) : (
            <>
              <h3 dir="auto">{reverse ? w.display || w.word : w.fa}</h3>
              {checked !== null && (
                <p data-verdict={checked ? "correct" : "wrong"} dir="rtl">
                  {checked
                    ? "املای درست"
                    : "با مدخل کارت فرق داشت. برای تکرار «یادم نبود» را بزن."}{" "}
                  · <bdi>{draft.text}</bdi>
                </p>
              )}
              {w.phrase && <p>{w.phrase}</p>}
              {w.examples[0] && <p>{w.examples[0]}</p>}
              <Voice
                text={(w.display || w.word) + ". " + (w.examples[0] || "")}
                paid={s.mode === "paid"}
              />
              <div className="ratingButtons">
                {[
                  "Again · یادم نبود",
                  "Hard · سخت",
                  "Good · درست",
                  "Easy · آسان",
                ].map((x, i) => (
                  <button disabled={busy} onClick={() => rate(i + 1)} key={x}>
                    {x}
                  </button>
                ))}
              </div>
              {err && <p role="alert">{err}</p>}
            </>
          )}
        </div>
      ) : (
        <p dir="rtl" className="gNote">
          {stats.remaining
            ? "واژهٔ تازه‌ای با این فیلترها باقی نمانده."
            : "سهم واژه‌های تازهٔ امروز تمام شد."}{" "}
          {q.next
            ? "نزدیک‌ترین مرور " + stamp(q.next)
            : "فعلاً کارتی برای مرور نداری."}
        </p>
      )}
      <p dir="rtl">
        اگر جواب یادت نبود، «یادم نبود» را بزن تا زودتر برگردد. «سخت» برای وقتی
        است که درست جواب دادی ولی با مکث. کارت بعد از پاسخ درست یا آسان در سه
        روز جدا و ورود به مرحلهٔ مرور، تثبیت‌شده حساب می‌شود. مرورهای بعدی ادامه
        دارند.
      </p>
      <small>
        FSRS · {stats.added} / {stats.limit} new today
      </small>
    </div>
  );
}

export function WordEditor({ s, all, save, close, initial, api, seed = null }) {
  const [form, F] = useState<any>(() =>
    initial
      ? {
          ...initial,
          example: initial.examples.join("\n"),
          topic: initial.topics.find((x) => x !== "personal") || "general",
        }
      : {
          word: "",
          fa: "",
          level: "B1",
          topic: "general",
          example: "",
          ...seed,
        },
  );
  const term = fold(form.word);
  const found = term && all.find((w) => fold(w.word) === term);
  const [error, E] = useState("");
  const rev = useRef(0),
    touched = useRef(
      new Set<string>(
        initial
          ? Object.keys(form).filter((k) => form[k])
          : seed
            ? ["example"]
            : [],
      ),
    );
  const [active, setActive] = useState(false),
    [info, msg] = useState(""),
    [automatic, auto] = useState(true);
  function change(k, x) {
    if (k === "word" && fold(x) !== term) {
      ++rev.current;
      setActive(false);
      E("");
      msg("");
      F((prev) => ({
        ...Object.fromEntries(
          Object.entries(prev).filter(([field]) => touched.current.has(field)),
        ),
        fa: touched.current.has("fa") ? prev.fa : "",
        example: touched.current.has("example") ? prev.example : "",
        level: touched.current.has("level") ? prev.level : "B1",
        topic: touched.current.has("topic") ? prev.topic : "general",
        word: x,
      }));
    } else {
      touched.current.add(k);
      F((prev) => ({ ...prev, [k]: x }));
    }
  }
  function fill(data, label) {
    const fields = {
      fa: data.fa,
      pos: data.pos,
      level: data.level,
      topic: data.topic || data.topics?.find((x) => x !== "personal"),
      phrase: data.phrase || data.collocations?.[0]?.[0],
      ant: data.ant,
      syn: data.syn,
      family: data.family,
      example: data.examples?.join("\n"),
    };
    F((prev) => ({
      ...prev,
      ...Object.fromEntries(
        Object.entries(fields).filter(([k, v]) => v && !touched.current.has(k)),
      ),
      generated: label,
    }));
    msg(label + " · پیشنهادها را قبل از ذخیره بررسی کن.");
  }
  async function suggest() {
    const paid = s.mode === "paid";
    const provider = s.provider || "openai";
    const label = providerLabel(provider);
    if (!term || active) return;
    if (
      paid &&
      !window.confirm(
        "فقط عبارت «" +
          form.word +
          "» به " +
          label +
          " ارسال می‌شود. ممکن است هزینه داشته باشد. ادامه می‌دهی؟",
      )
    )
      return;
    const id = ++rev.current;
    setActive(true);
    E("");
    msg("");
    try {
      const model = paid ? s.paid || "gpt-4.1-mini" : s.model;
      const data = await api("word-card", {
        word: form.word,
        mode: paid ? "paid" : "local",
        provider,
        model,
        consent: paid,
      });
      if (id === rev.current) fill(data, model);
    } catch (e) {
      if (id === rev.current) E(e.message);
    } finally {
      if (id === rev.current) setActive(false);
    }
  }
  useEffect(() => {
    if (initial || !automatic || !term || !/[a-z]/.test(term)) return;
    const token = rev.current;
    const timer = setTimeout(
      () => {
        if (token !== rev.current) return;
        if (found) fill(found, "بانک محلی");
        else if (s.mode !== "paid" && !touched.current.has("fa")) suggest();
      },
      found ? 350 : 1500,
    );
    return () => {
      clearTimeout(timer);
      rev.current++;
    };
  }, [term, automatic]);

  return (
    <form
      className="panel customWord"
      onSubmit={(e) => {
        e.preventDefault();
        const w = custom(s, all, form);
        if (!w) {
          E("واژه یا عبارت انگلیسی و معنی را کامل کن.");
          return;
        }
        save(true);
        close(w);
      }}
    >
      <h2>{initial ? "Edit card" : "Add word or phrase"} · کارت شخصی</h2>
      <div className="libraryFilters">
        {[
          ["word", "English word or phrase"],
          ["fa", "معنی فارسی"],
        ].map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              required
              maxLength={k === "word" ? 120 : 300}
              readOnly={k === "word" && !!initial}
              dir="auto"
              value={form[k]}
              onChange={(e) => change(k, e.target.value)}
            />
          </label>
        ))}
      </div>
      <div className="wordActions">
        {!initial && (
          <label>
            <input
              type="checkbox"
              checked={automatic}
              onChange={(e) => {
                auto(e.target.checked);
                setActive(false);
                rev.current++;
              }}
            />{" "}
            تکمیل خودکار محلی
          </label>
        )}
        <button type="button" disabled={active || !term} onClick={suggest}>
          {s.mode === "paid"
            ? "تکمیل با مدل آنلاین"
            : "تکمیل با هوش مصنوعی محلی"}
        </button>
      </div>
      <p dir="rtl" role="status">
        {active
          ? "در حال ساخت پیشنهاد… می‌توانی هم‌زمان اطلاعات را دستی وارد و ذخیره کنی."
          : info ||
            "اول بانک لغات بررسی می‌شود. پیشنهادهای مدل و سطح پیشنهادی تقریبی‌اند. ارسال آنلاین فقط با تأیید تو انجام می‌شود."}
      </p>
      {found && !initial && (
        <p dir="rtl">
          این مدخل وجود دارد. معنی شخصی روی همان کارت قرار می‌گیرد و زمان مرورش
          حفظ می‌شود.{" "}
          {found.personal && (
            <button
              type="button"
              onClick={() =>
                F({
                  ...found,
                  topic:
                    found.topics.find((x) => x !== "personal") || "general",
                  example: found.examples.join("\n"),
                })
              }
            >
              بارگذاری کارت قبلی
            </button>
          )}
        </p>
      )}
      <div className="libraryFilters">
        <select
          aria-label="Personal level"
          value={form.level}
          onChange={(e) => change("level", e.target.value)}
        >
          {levels.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select
          aria-label="Personal topic"
          value={form.topic}
          onChange={(e) => change("topic", e.target.value)}
        >
          {Object.entries(tags)
            .filter(([k]) => k !== "personal")
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
      </div>
      <textarea
        aria-label="Example sentences"
        placeholder="هر مثال انگلیسی در یک خط"
        dir="auto"
        maxLength={2000}
        value={form.example}
        onChange={(e) => change("example", e.target.value)}
      />
      <div className="libraryFilters">
        {[
          ["pos", "نقش دستوری"],
          ["phrase", "کالوکیشن"],
          ["family", "خانواده"],
          ["syn", "مترادف"],
          ["ant", "متضاد"],
        ].map(([k, label]) => (
          <input
            key={k}
            aria-label={label}
            placeholder={label}
            maxLength={240}
            value={form[k] || ""}
            onChange={(e) => change(k, e.target.value)}
          />
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="primary">Save card · ذخیره</button>
      <button type="button" onClick={() => close()}>
        Cancel
      </button>
    </form>
  );
}
