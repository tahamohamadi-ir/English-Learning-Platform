import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { topics } from "../../src/components/Grammar";
import { lexicon, fold, choices, gradeWord, saveWord } from "../../src/lib/lexicon";
const course = JSON.parse(
  readFileSync("private/course.json", "utf8").replace(/^\uFEFF/, ""),
);
const all = lexicon(course);
it("has six distinct examples of each rule with highlighted target phrases", () => {
  expect(topics.length).toBe(118);
  for (const t of topics) {
    expect(t.examples.length).toBe(6);
    expect(
      new Set(t.examples.map((x) => x.replaceAll("*", ""))).size,
      t.en,
    ).toBe(6);
    for (const example of t.examples.slice(2)) {
      expect(example).toMatch(/\*[^*]+\*/);
      expect(example.split("*").length % 2).toBe(1);
    }
  }
});
it("checks bilingual entries and distinct recall options", () => {
  console.log("Total entries", all.length);
  expect(all.length).toBeGreaterThan(300);
  expect(all.filter((x) => x.pos)).toHaveLength(60);
  for (const w of all) {
    expect(w.fa, w.word).toMatch(/[آ-ی]/);
    expect(w.word).not.toMatch(/[آ-ی*]/);
    expect(w.examples[0], w.word).toMatch(/[a-z]/);
    expect(w.examples[0], w.word).not.toMatch(/[آ-ی]/);
    const opts = choices(all, w);
    expect(new Set(opts.map((x) => fold(x.word))).size).toBe(4);
    expect(opts.filter((x) => x.fa === w.fa)).toEqual([w]);
  }
});
it("preserves spaced repetition, logs and resolves dictation errors", () => {
  const s: any = { cards: {}, day: 1 };
  const w = all[0];
  saveWord(s, w);
  s.cards[w.word].schedule = { due: "2030-01-01" };
  expect(gradeWord(s, w, "dictation", "wrong")).toBe(false);
  expect(s.correctionLog[0].category).toBe("spelling");
  expect(gradeWord(s, w, "dictation", w.word)).toBe(true);
  expect(s.correctionLog[0].fixed).toBeTruthy();
  expect(s.cards[w.word].schedule.due).toBe("2030-01-01");
});
