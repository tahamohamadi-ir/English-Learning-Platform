import { it, expect } from "vitest";
import {
  sections,
  marking,
  rawScore,
  estimate,
  rubricBands,
  option,
  listeningV2,
  readingV2,
} from "../../src/lib/edition";
import { bank } from "../../src/lib/listenBank";
import { papers } from "../../src/lib/papers";
import { breakdown } from "../../src/components/Insights";
import { band } from "../../src/lib/study";
it("keeps historical answers mapped to their original questions", () => {
  expect(sections(0, {})[0][0]).toBe(bank[0]);
  expect(sections(0, {})[1][0]).toBe(papers[0]);
  expect(sections(0, { edition: 2 })[1][0]).not.toBe(papers[0]);
});
it("checks official anchors, step boundaries, weighting and published rounding examples", () => {
  for (const part of [0, 1]) {
    expect(
      [10, 11, 13, 16, 18, 23, 26, 30, 32, 35, 37, 39, 40].map((n) =>
        estimate(n, part),
      ),
    ).toEqual([null, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9]);
    for (let i = 12; i <= 40; i++)
      expect(estimate(i, part)).toBeGreaterThanOrEqual(estimate(i - 1, part));
  }
  expect(estimate(15, 1)).toBe(5);
  expect(estimate(15, 0)).toBe(4.5);
  expect(() => estimate(41, 0)).toThrow();
  expect(rubricBands([5, 5, 5, 5, 8, 8, 8, 8, 6, 7, 7, 7])).toEqual([7, 7]);
  expect(rubricBands([0, 5, 5, 5, 8, 8, 8, 8])).toEqual([null, null]);
  expect(band([6.5, 6.5, 5, 7])).toBe(6.5);
  expect(band([4, 3.5, 4, 4])).toBe(4);
  expect(band([6.5, 6.5, 5.5, 6])).toBe(6);
});
it("checks every answer control, evidence, paired credit and report in edition 2", () => {
  for (let i = 0; i < 4; i++)
    sections(i, { edition: 2 }).forEach((groups, part) => {
      const x = { responses: {} };
      let n = 0;
      for (const g of groups)
        for (const q of g.items) {
          const k = part + "-" + ++n;
          const key = q.key.split("/")[0];
          x.responses[k] = key;
          if (q.options.length)
            expect
              .soft(
                q.options.map((_, j) => option(q, j)),
                q.prompt,
              )
              .toContain(key);
          else {
            const norm = (t) => t.toLowerCase().replaceAll("-", " ");
            const evidence = norm(part ? g.paragraphs[q.source] : q.quote);
            expect
              .soft(
                q.key
                  .split("/")
                  .some(
                    (w) =>
                      evidence.includes(norm(w)) ||
                      (w === "6:30" && evidence.includes("six thirty")),
                  ),
                q.prompt + " " + q.key,
              )
              .toBe(true);
          }
          if (q.pair?.length === 3 && !q.offset) {
            for (const permutation of [
              "012",
              "021",
              "102",
              "120",
              "201",
              "210",
              "000",
              "112",
              "102",
            ]) {
              const answers = Object.fromEntries(
                [...permutation].map((j, i) => [
                  part + "-" + (n + i),
                  q.pair[+j],
                ]),
              );
              const marks = [0, 1, 2].map((i) =>
                marking(g.items[g.items.indexOf(q) + i], answers, part, n + i),
              );
              expect(marks.filter((m) => m.ok)).toHaveLength(
                new Set(permutation).size,
              );
              expect(new Set(marks.map((m) => m.key)).size).toBe(3);
            }
          }
          if (q.pair?.length === 2 && !q.offset) {
            const next = part + "-" + (n + 1);
            for (const [a, b, count] of [
              [key, key, 1],
              [q.pair[1], key, 2],
              ["", key, 1],
              ["Z", "", 0],
              [q.pair[1], q.pair[1], 1],
            ]) {
              const answers = { [k]: a, [next]: b };
              const marks = [
                marking(q, answers, part, n),
                marking(g.items[g.items.indexOf(q) + 1], answers, part, n + 1),
              ];
              expect(marks.filter((m) => m.ok)).toHaveLength(Number(count));
            }
          }
        }
      expect(n).toBe(40);
      expect(rawScore(x, groups, part)).toBe(40);
      expect(rawScore({ responses: {} }, groups, part)).toBe(0);
      expect(breakdown(x, groups, part).reduce((a, r) => a + r.right, 0)).toBe(
        40,
      );
    });
});
it("retains the range of published task families across the four forms", () => {
  const types = (g) => [
    ...new Set(g.flatMap((s) => s.items.map((q) => q.kind))),
  ];
  const common = [
    "Choose one letter",
    "Multiple choice · TWO",
    "Multiple choice · THREE",
    "Note completion",
    "Table completion",
    "Sentence completion",
    "Short answer",
    "Diagram labels",
  ];
  expect(types(readingV2)).toEqual(
    expect.arrayContaining([
      ...common,
      "Matching headings",
      "Matching features",
      "Matching sentence endings",
      "Summary · word bank",
      "Summary completion",
      "Flow-chart completion",
      "Match paragraph",
      "True / False / Not Given",
      "Yes / No / Not Given",
    ]),
  );
  expect(types(listeningV2)).toEqual(
    expect.arrayContaining([
      ...common,
      "Matching",
      "Map labelling",
      "Plan labelling",
      "Summary completion",
      "Flow-chart · word bank",
      "Form completion",
    ]),
  );
});
