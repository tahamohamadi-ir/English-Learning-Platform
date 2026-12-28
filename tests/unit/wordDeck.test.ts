import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { makeBank, custom, personalWords, tags, levels } from "../../src/lib/wordData";
import { queue, localDay, applyReview, rateCard } from "../../src/lib/wordQueue";
import { gradeWord, fold } from "../../src/lib/lexicon";
const read = (f) => JSON.parse(readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
const all = makeBank(
  read("private/course.json"),
  read("public/english-lexicon.json"),
  read("public/word-review.json"),
  read("public/local-review.json"),
);
const now = new Date(2026, 1, 1, 12).getTime(),
  day = 86400000;
const schedule = { due: new Date(now + day).toISOString(), state: 2 };
it("keeps unique bilingual headwords, valid levels, topics and contextual examples", () => {
  const count = (f) => all.filter(f).length;
  const coverage = [
    "syn",
    "ant",
    "family",
    "phrase",
    "collocations",
    "academic",
    "plus",
  ].map((k) => [
    k,
    count((w) => w[k]?.length || w[k] === true || w.senses?.some((x) => x[k])),
  ]);
  console.log(
    all.length,
    JSON.stringify(coverage),
    levels.map((l) => count((w) => w.level === l)),
  );
  expect(new Set(all.map((w) => fold(w.word))).size).toBe(all.length);
  expect(all.length).toBeGreaterThan(9000);
  expect(
    all
      .filter(
        (w) =>
          !w.fa ||
          !w.examples[0] ||
          !levels.includes(w.level) ||
          !w.topics.length ||
          w.topics.some((x) => !tags[x]) ||
          Object.hasOwn(Object.prototype, w.word),
      )
      .map((x) => x.word)
      .slice(0, 10),
  ).toEqual([]);
  expect(
    all.filter(
      (x) => x.plus && x.examples.length >= 2 && x.family && x.phrase && x.syn,
    ).length,
  ).toBeGreaterThanOrEqual(60);
});
it("deduplicates personal cards and preserves schedule on edit", () => {
  const s: any = { cards: {} },
    form = {
      word: " keep   a diary ",
      fa: "یادداشت روزانه نوشتن",
      example: "I keep a diary.",
    };
  const w = custom(s, all, form);
  s.cards[w.word].schedule = schedule;
  custom(s, all, { ...form, word: "Keep a Diary", fa: "دفتر خاطرات داشتن" });
  expect(s.personalWords).toHaveLength(1);
  expect(s.cards[w.word].schedule).toEqual(schedule);
  expect(personalWords(all, s.personalWords).length).toBe(all.length + 1);
  expect(custom(s, all, { ...form, word: "constructor" })).toBeNull();
});
it("prioritises personal then filtered new, respects cap but always serves due reviews", () => {
  const s: any = {
    cards: {},
    wordLimit: 1,
    wordLevel: "C1",
    wordAcademic: true,
  };
  expect(queue(s, all, now).word.academic).toBe(true);
  s.savedOnly = true;
  expect(queue(s, all, now).word).toBeUndefined();
  const w = custom(s, all, {
    word: "keep a diary",
    fa: "خاطره نوشتن",
    example: "",
  });
  const bank = personalWords(all, s.personalWords);
  expect(queue(s, bank, now).word.word).toBe(w.word);
  applyReview(s, w.word, s.cards[w.word], schedule, 3, now);
  expect(queue(s, bank, now).word).toBeUndefined();
  expect(queue(s, bank, now + day).stats.remaining).toBe(1);
  s.wordLimit = 0;
  expect(queue(s, bank, now + day).word.word).toBe(w.word);
});
it("requires distinct days for stability, resets after mistakes, including a spelling error", () => {
  const k = all[0].word,
    s: any = { cards: {}, wordLimit: 0 },
    card = { lex: true };
  for (const i of [0, 0, 1, 2])
    applyReview(s, k, card, schedule, 3, now + i * day);
  expect(queue(s, all, now).mastered).toBe(1);
  applyReview(s, k, card, schedule, 1, now + 3 * day);
  expect(queue(s, all, now).mastered).toBe(0);
  expect(s.wordDays[localDay(now + 3 * day)].again).toBe(1);
  gradeWord(s, all[0], "dictation", "zzzz");
  expect(queue(s, all, Date.now()).word).toBeUndefined();
  expect(queue(s, all, Date.now() + 61000).word.word).toBe(k);
});
it("does not commit failed or stale reviews", async () => {
  const s: any = { cards: {} };
  await expect(
    rateCard(s, "x", { lex: true }, 1, async () => ({})),
  ).rejects.toThrow();
  expect(s.cards).toEqual({});
  await expect(
    rateCard(s, "x", { lex: true }, 1, async () => {
      s.cards.x = { fa: "a" };
      return schedule;
    }),
  ).rejects.toThrow();
  expect(s.cards.x).toEqual({ fa: "a" });
});

it("cross-checks every card, preserves additional senses and attributes the corpus", () => {
  expect(
    all.filter((w) => !w.audit || (!w.audit.profile && !w.estimated)),
  ).toEqual([]);
  expect(all.filter((w) => w.audit.profile).length).toBeGreaterThan(6500);
  expect(all.find((w) => w.word === "significant").level).toBe("B2");
  expect(all.find((w) => w.word === "overall").fa).toContain("در مجموع");
  expect(
    all
      .find((w) => w.word === "overall")
      .senses.some((s) => s.fa.includes("شلوار")),
  ).toBe(true);
  expect(all.find((w) => w.word === "waterfall").audit.refs.OxfordInterm).toBe(
    1,
  );
  expect(all.find((w) => w.word === "dog").fa).toBe("سگ");
  for (const w of all) {
    if (
      [w, ...(w.senses || [])].some((s) =>
        /[\u0590-\u05ff\u0900-\u0fff\u0400-\u04ff\u4e00-\u9fff]/.test(s.fa),
      )
    )
      throw Error(w.word);
    const a = w.audit;
    for (const [id, by, ex] of [
      ...(a.usage || []),
      ...(a.chunks || []).map((x) => x.slice(1)),
    ]) {
      if (
        !by ||
        !Number(id) ||
        !ex.toLowerCase().includes(w.word.toLowerCase())
      )
        throw Error(w.word + " " + ex);
    }
  }
});

import { combinations } from "../../src/components/BookPractice";
it("has original contextual practice with unique answer keys", () => {
  expect(combinations.length).toBe(33);
  expect(new Set(combinations.map((x) => x[1])).size).toBe(33);
  for (const [source, phrase, fa, text] of combinations) {
    expect(text).toContain(phrase);
    expect(fa).toMatch(/[آ-ی]/);
    expect(source).toMatch(/^(17[0-5]|Oxford(Element|Interm|Advan))$/);
  }
});

it("processes both unresolved cohorts and protects the automatic queue", () => {
  const prev = read("public/word-review.json");
  const unresolved = all.filter((w) => !prev[w.word].profile);
  expect(unresolved).toHaveLength(2546);
  expect(unresolved.every((w) => levels.includes(w.audit.local.pred))).toBe(
    true,
  );
  expect(all.filter((w) => !prev[w.word].match)).toHaveLength(4062);
  expect(all.every((w) => Number.isFinite(w.audit.local.semantic))).toBe(true);
  const by = Object.fromEntries(all.map((w) => [w.word, w]));
  expect(by.no.fa).toContain("هیچ");
  expect(by.no.audit.local.hold).toBeUndefined();
  expect(by.behind.fa).toContain("پشت");
  expect(by.battery.fa).toContain("باتری");
  expect(by.marketing.fa).toContain("بازاریابی");
  expect(by["look forward to"].audit.profile).toBe("Oxford Phrase List");
  const held = all.filter((w) => w.audit.local.hold);
  expect(held.length).toBeGreaterThan(0);
  expect(queue({ cards: {} }, held).word).toBeUndefined();
  const w = held[0];
  expect(
    queue({ cards: { [w.word]: { retryAt: 1 } }, wordLimit: 0 }, held).word
      .word,
  ).toBe(w.word);
  expect(
    new Set(all.flatMap((w) => (w.audit.chunks || []).map((x) => x[0]))).size,
  ).toBe(3581);
  for (const x of all.filter((w) => w.audit.local.edit)) {
    expect(x.examples.length).toBe(2);
    expect(
      x.examples.every((s) => s.toLowerCase().includes(x.word.toLowerCase())),
    ).toBe(true);
  }
});
