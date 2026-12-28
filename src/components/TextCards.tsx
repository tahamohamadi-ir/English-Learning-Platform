import React, { useMemo, useRef, useState } from "react";
import { WordEditor } from "./WordDeck";
import type { Word } from "../lib/lexicon";

const normal = (s: string) =>
  s.toLowerCase().replace(/’/g, "'").replace(/\s+/g, " ").trim();
const tokens = /[a-z]+(?:[-’'][a-z]+)*/gi;
const sentences = (text: string) =>
  Array.from(
    new Intl.Segmenter("en", { granularity: "sentence" }).segment(text),
  );
export function formIndex(bank: Word[]) {
  const index = new Map<string, Word[]>();
  for (const w of bank) {
    for (const f of w.forms || []) {
      const key = normal(f);
      if (!/^[a-z]+(?:[-'][a-z]+)*$/.test(key) || key === normal(w.word))
        continue;
      const options = index.get(key) || [];
      if (!options.includes(w)) options.push(w);
      index.set(key, options);
    }
  }
  return index;
}
export function extractTerms(
  text: string,
  bank: Word[],
  forms = formIndex(bank),
) {
  const index = new Map(bank.map((w) => [normal(w.word), w]));
  const hits = new Map<
    string,
    {
      word: string;
      count: number;
      entry?: Word;
      examples: string[];
      bases: Word[];
    }
  >();
  const lengths = new Set([
    1,
    ...Array.from(index.keys(), (x) => x.split(" ").length),
  ]);
  for (const { segment } of sentences(text)) {
    const parts = Array.from(segment.matchAll(tokens));
    for (let i = 0; i < parts.length; i++) {
      for (const size of lengths) {
        const last = parts[i + size - 1];
        if (!last) continue;
        const key = normal(
          segment.slice(parts[i].index, last.index + last[0].length),
        );
        const entry = index.get(key);
        const bases = forms.get(key) || [];
        if (
          key.length > 120 ||
          (!entry && !bases.length && (size !== 1 || key.length < 3))
        )
          continue;
        const item = hits.get(key) || {
          word: entry?.word || key,
          count: 0,
          entry,
          bases,
          examples: [],
        };
        item.count++;
        if (item.examples.length < 3 && !item.examples.includes(segment.trim()))
          item.examples.push(segment.trim());
        hits.set(key, item);
      }
    }
  }
  return [...hits.values()].sort(
    (a, b) => b.count - a.count || a.word.localeCompare(b.word),
  );
}
export function selectedTerm(text: string, start: number, end: number) {
  const word = text.slice(start, end).trim().replace(/\s+/g, " ");
  if (!/^[a-z]+(?:[ ’'-][a-z]+)*$/i.test(word) || word.length > 120)
    return null;
  const line = sentences(text).find(
    (x) => x.index <= start && x.index + x.segment.length >= end,
  );
  return line ? { word, examples: [line.segment.trim()] } : null;
}

export function TextCards({ s, all, save, api }) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(""),
    [source, scan] = useState("");
  const [filter, setFilter] = useState("academic"),
    [page, setPage] = useState(0);
  const [choice, choose] = useState<any>(null),
    [message, notify] = useState("");
  const forms = useMemo(() => formIndex(all), [all]);
  const [alternatives, setAlternatives] = useState<any>(null);
  const terms = useMemo(
    () => (source ? extractTerms(source, all, forms) : []),
    [source, all, forms],
  );
  const visible = terms.filter(
    (t) =>
      filter === "all" ||
      (filter === "academic" &&
        [t.entry, ...t.bases].some((x) => x?.academic || x?.plus)) ||
      (filter === "forms" && t.bases.length > 0) ||
      (filter === "phrases" && t.word.includes(" ")) ||
      (filter === "unknown" && !t.entry && !t.bases.length) ||
      (filter === "new" &&
        (t.entry || t.bases.length
          ? [t.entry, ...t.bases].some(
              (x) => x && !Object.hasOwn(s.cards, x.word),
            )
          : !Object.hasOwn(s.cards, t.word))),
  );
  function pick(item, confirmed = false) {
    setAlternatives(null);
    if (!item) {
      notify("یک واژه یا عبارت انگلیسی تا ۱۲۰ نویسه در یک جمله انتخاب کن.");
      return;
    }
    const found = all.find((w) => normal(w.word) === normal(item.word));
    const bases = forms.get(normal(item.word));
    if (bases?.length && !confirmed) {
      notify("");
      setAlternatives({
        ...item,
        bases,
        found,
        lines: item.examples,
        examples: item.examples.slice(0, 1),
      });
      return;
    }
    const lines = [
      ...new Set([...item.examples, ...(found?.examples || [])]),
    ].join("\n");
    if (lines.length > 2000) {
      notify(
        "مجموع مثال‌ها از ۲۰۰۰ نویسه بیشتر است. جملهٔ کوتاه‌تری انتخاب کن یا مثال‌های کارت قبلی را ویرایش کن.",
      );
      return;
    }
    notify("");
    choose({ found, word: found?.word || item.word, example: lines });
  }
  return (
    <details className="gReveal" id="text-cards">
      <summary>Text to cards · استخراج واژه از متن</summary>
      <p dir="rtl">
        متن فقط در همین صفحه می‌ماند. یک عبارت را انتخاب کن یا متن را با بانک
        لغات تطبیق بده. با ذخیرهٔ کارت، جمله‌های انتخابی هم ذخیره می‌شوند. پیش از
        خروج کارت‌ها را ذخیره کن.
      </p>
      <textarea
        ref={input}
        aria-label="Source passage"
        dir="ltr"
        rows={6}
        maxLength={30000}
        style={{ width: "100%" }}
        value={text}
        readOnly={!!choice || !!alternatives}
        onChange={(e) => {
          setText(e.target.value);
          scan("");
          notify("");
        }}
      />
      {alternatives && (
        <div>
          <p dir="rtl">
            با توجه به جمله، مدخل کارت را انتخاب کن. شکل‌های پیشنهادی ممکن است
            معنی متفاوتی داشته باشند.
          </p>
          {alternatives.lines.map((line) => (
            <p key={line} dir="ltr">
              <label>
                <input
                  type="radio"
                  name="context-line"
                  checked={alternatives.examples[0] === line}
                  onChange={() =>
                    setAlternatives({ ...alternatives, examples: [line] })
                  }
                />
                {line}
              </label>
            </p>
          ))}
          <div className="row">
            <button onClick={() => pick(alternatives, true)}>
              {alternatives.word} ·{" "}
              {alternatives.found?.fa || "ثبت به همین شکل"}
            </button>
            {alternatives.bases.map((base) => (
              <button
                key={base.word}
                onClick={() => pick({ ...alternatives, word: base.word }, true)}
              >
                {base.word} · {base.pos} · {base.fa}
              </button>
            ))}
            <button onClick={() => setAlternatives(null)}>Cancel</button>
          </div>
        </div>
      )}
      {!choice && !alternatives && (
        <>
          <div className="row">
            <button
              disabled={!text.trim()}
              onClick={() => {
                scan(text);
                setPage(0);
                notify("");
              }}
            >
              Find words
            </button>
            <button
              onClick={() =>
                pick(
                  selectedTerm(
                    text,
                    input.current.selectionStart,
                    input.current.selectionEnd,
                  ),
                )
              }
            >
              Use selection
            </button>
            <button
              onClick={() => {
                scan("");
                setText("");
                notify("");
              }}
            >
              Clear text
            </button>
          </div>
          {source && (
            <>
              <select
                aria-label="Text filter"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              >
                <option value="academic">Academic / 7+</option>
                <option value="all">همه</option>
                <option value="forms">شکل‌های صرف‌شده</option>
                <option value="phrases">عبارت‌های بانک</option>
                <option value="unknown">خارج از بانک</option>
                <option value="new">ذخیره‌نشده</option>
              </select>
              <p dir="rtl">
                {visible.length} مورد · شکل‌های پیشنهادی از بانک لغات محلی
                استخراج شده‌اند.
              </p>
              <div className="row">
                {visible.slice(page, page + 15).map((t) => (
                  <button key={t.word} onClick={() => pick(t)}>
                    {Object.hasOwn(s.cards, t.word) ? "✓ " : ""}
                    {t.word} × {t.count} · {t.entry?.level || "?"}
                    {t.bases.length > 0 &&
                      " → " + t.bases.map((x) => x.word).join(" / ")}
                  </button>
                ))}
              </div>
              {page > 0 && (
                <button onClick={() => setPage(page - 15)}>
                  Previous terms
                </button>
              )}
              {visible.length > page + 15 && (
                <button onClick={() => setPage(page + 15)}>Next terms</button>
              )}
            </>
          )}
        </>
      )}
      <p role="status" dir="auto">
        {message}
      </p>
      {choice && (
        <WordEditor
          {...{ s, all, save, api }}
          initial={
            choice.found
              ? {
                  ...choice.found,
                  examples: choice.example.split("\n"),
                  topics: choice.found.topics || [],
                }
              : null
          }
          seed={{ word: choice.word, example: choice.example }}
          close={(w) => {
            choose(null);
            notify(w ? "ذخیره شد · " + w.word : "");
          }}
        />
      )}
    </details>
  );
}
