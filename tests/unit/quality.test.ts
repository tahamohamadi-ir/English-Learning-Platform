import { it, expect } from "vitest";
import { categories } from "../../src/lib/checking";
import {
  fresh,
  compose,
  difficulty,
  pool,
  historyFor,
  pattern,
} from "../../src/lib/quality";
import examples from "../../data/lessonPairs.txt?raw";
it("has a distinct explained revision for every lesson", () => {
  const pairs = examples
    .trim()
    .split(/\r?\n/)
    .map((x) => x.split("|"));
  expect(pairs).toHaveLength(75);
  expect(new Set(pairs.map((x) => x[1])).size).toBe(75);
  for (const x of pairs) {
    expect(x.length).toBe(3);
    expect(x[0]).not.toBe(x[1]);
    expect(x[2]).toMatch(/[آ-ی]/);
  }
});
it("sets a practice target from completed mock marks without manufacturing a band", () => {
  for (const cat of ["listening", "reading"]) {
    for (const [mark, target] of [
      [15, 5],
      [22, 5],
      [23, 6],
      [29, 6],
      [30, 7],
      [39, 7],
    ]) {
      expect(difficulty({ cat, level: 0 }, { raw: [mark, mark] }).target).toBe(
        target,
      );
    }
  }
  expect(difficulty({ cat: "tense", level: 4 }, null).target).toBe(7);
});
it("rejects recycled names, punctuation, numbers, editing labels and stale exact repeats", () => {
  expect(fresh("Omar counted 12 boxes.", ["Maya counted 14 boxes!"])).toBe(
    false,
  );
  expect(
    fresh("Choose the correct completion: It ___ here.", [
      "IT ___ here?",
      "a",
      "b",
      "c",
    ]),
  ).toBe(false);
  expect(
    fresh("It ___ here.", ["It ___ here?", ...Array(20).fill("unrelated")]),
  ).toBe(false);
});
it("provides at least eight successive fresh items per category and target, with distinct choices", () => {
  for (const cat of Object.keys(categories))
    for (const target of [5, 6, 7]) {
      const s = { drillSeen: [] };
      for (let tries = 0; tries < 8; tries++) {
        const f = { cat, target, tries, key: cat, example: "", seen: [] };
        const past = historyFor(s, f);
        const candidates = pool(s, f);
        expect(
          candidates.length,
          cat + " " + target + " " + tries,
        ).toBeGreaterThan(0);
        for (const [frame, { data }] of candidates.entries()) {
          for (const d of [
            data,
            compose(
              candidates,
              { frame, form: "editing", setting: "work" },
              f,
              past,
            ),
          ]) {
            expect(
              new Set(
                [d.answer, d.wrong1, d.wrong2].map((x) =>
                  x.trim().toLowerCase(),
                ),
              ).size,
              d.question,
            ).toBe(3);
            if (cat === "reading" && !d.question.includes("True, False"))
              expect(
                new Set(
                  [d.answer, d.wrong1, d.wrong2, d.wrong3].filter(Boolean),
                ).size,
                d.question,
              ).toBe(4);
            else expect(d.wrong3).toBeUndefined();
            expect(fresh(d.question, past), d.question).toBe(true);
            expect(d.why).toMatch(/[آ-ی]/);
            if (["reading", "listening"].includes(cat))
              expect(d.context.length).toBeGreaterThan(80);
          }
        }
        s.drillSeen.push({ cat, question: candidates[0].data.question });
      }
    }
});

import { quizCategory } from "../../src/lib/quality";
it("maps quiz tags and prevents duplicating a recently skipped task across skills", () => {
  expect(
    quizCategory(
      { tags: ["grammar-articles-and-determiners"] },
      { chapter: "grammar" },
      32,
    ),
  ).toBe("articles");
  const s = {
    drillSeen: [
      {
        cat: "reading",
        question: "Where will the second Woodhaven team begin?",
      },
    ],
  };
  expect(
    fresh(
      "Where will the second Kingsford team begin?",
      historyFor(s, { cat: "listening", key: "listening:" }),
    ),
  ).toBe(false);
});
