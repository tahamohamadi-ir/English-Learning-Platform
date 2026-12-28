import raw from "../../data/wordBank.txt?raw";
import { storeResult } from "./checking";

export type Word = {
  display?: string;
  word: string;
  fa: string;
  lesson: number;
  examples: string[];
  pos?: string;
  family?: string;
  phrase?: string;
  level?: string;
  estimated?: boolean;
  topics?: string[];
  syn?: string;
  ant?: string;
  ipa?: string;
  definition?: string;
  forms?: string[];
  academic?: boolean;
  plus?: boolean;
  senses?: any[];
  collocations?: string[][];
  personal?: boolean;
  core?: boolean;
  fromPack?: boolean;
  search?: string;
  generated?: string;
  audit?: any;
};
export const fold = (x: string) =>
  x
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[’‘]/g, "'")
    .replace(/[\u200c\u064e-\u0652]/g, "")
    .replace(/\s+/g, " ")
    .trim();
export const spelling = (x: string) =>
  fold(x)
    .replace(/\.{3}|…/g, "")
    .replace(/\s+/g, " ")
    .trim();
export function lexicon(course): Word[] {
  const entries = new Map<string, Word>();
  const add = (a: Word) => {
    const key = fold(a.word);
    const prior = entries.get(key);
    if (prior)
      prior.examples = [...new Set([...prior.examples, ...a.examples])];
    else entries.set(key, a);
  };
  for (const line of raw.trim().split(/\r?\n/)) {
    const [lesson, word, fa, pos, family, phrase, ...examples] =
      line.split("|");
    add({
      lesson: +lesson,
      word,
      fa,
      pos,
      family,
      phrase,
      examples,
      core: true,
    });
  }
  for (let lesson = 37; lesson <= 66; lesson++) {
    for (const block of course[lesson].fa.blocks) {
      if (typeof block !== "string") continue;
      for (const line of block.split(/\r?\n/)) {
        if (!line.startsWith("|")) continue;
        const [word, pair, extra] = line
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((x) => x.trim());
        if (!/^[a-z]/i.test(word) || !/[آ-ی]/.test(pair)) continue;
        const [fa, example] = pair.split(" · ");
        const text = lesson === 66 ? extra : example;
        if (text && /[a-z]/i.test(text))
          add({ word, fa, lesson, examples: [text] });
      }
    }
  }
  return [...entries.values()];
}

export function saveWord(s, w: Word) {
  s.cards[w.word] ??= {
    idx: w.lesson,
    fa: w.fa,
    back: w.examples[0] || w.phrase || "",
    lex: true,
  };
  s.cards[w.word].lex = true;
}

export function gradeWord(s, w: Word, mode: string, value: string) {
  const key = "word:" + mode + ":" + w.word;
  const standard = (x: string) =>
    spelling(x)
      .replace(/[.!?]+$/, "")
      .replace(/\b(analy|globali)z/g, "$1s")
      .replace(/\benroll\b/g, "enrol")
      .replace(/\bapologize\b/g, "apologise")
      .replace(/\btraveling\b/g, "travelling")
      .replace(/\bbehavior\b/g, "behaviour")
      .replace(/\bprogram\b/g, "programme");
  const ok = standard(value) === standard(w.word);
  const why = [w.fa, w.examples[0]].filter(Boolean).join(" · ");
  const result = {
    verdict: ok ? "correct" : "wrong",
    category: ok ? "none" : mode === "dictation" ? "spelling" : "vocabulary",
    correction: w.word,
    why,
    model: "Word bank",
  };
  storeResult(
    s,
    {
      id: key,
      word: w.word,
      wordMode: mode,
      kind: "fixed",
      task:
        (mode === "dictation"
          ? "Dictation · "
          : mode === "links"
            ? "Word links · "
            : mode === "gap"
              ? "In context · "
              : "Meaning · ") + w.fa,
      reference: w.word,
      topic: w.word,
      rule: why,
      lesson: w.lesson,
    },
    value,
    result,
  );
  s.wordStats ??= {};
  const row = (s.wordStats[w.word] ??= { right: 0, wrong: 0 });
  if (ok) row.right++;
  else {
    row.wrong++;
    saveWord(s, w);
    s.cards[w.word].successDays = 0;
    s.cards[w.word].retryAt = Date.now() + 60000;
  }
  row[mode] = ok;
  return ok;
}

export function choices(all: Word[], word: Word, shuffle = Math.random) {
  const similar = (x) =>
    x.fa.split(/[،؛,]/).some((y) => word.fa.includes(y.trim())) ||
    [word.syn, x.syn].some((syn, i) =>
      syn?.split(", ").includes(i ? word.word : x.word),
    );
  const pool = all.filter(
    (x) =>
      (x.personal || !x.audit?.local?.hold) &&
      x.word !== word.word &&
      x.fa !== word.fa &&
      !similar(x),
  );
  const random = (items: Word[]) => {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(shuffle() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const near = pool.filter((x) =>
    word.fromPack
      ? x.level === word.level &&
        x.pos === word.pos &&
        x.topics?.some((t) => word.topics?.includes(t))
      : x.lesson === word.lesson,
  );
  const nearSet = new Set(near);
  return random([
    word,
    ...[...random(near), ...random(pool.filter((x) => !nearSet.has(x)))].slice(
      0,
      3,
    ),
  ]);
}
