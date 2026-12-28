import { it, expect } from "vitest";
import { schedule, band, ready, gaps, reserved, examDays } from "../../src/lib/study";
import { passage } from "../../src/lib/reading";
import { readFileSync as file } from "node:fs";
it("schedules 90 days within time budget", () => {
  let taught = new Set();
  for (let day = 1; day <= 90; day++) {
    const list = schedule(day),
      m = list.reduce((v, r) => v + Number(r[2]), 0);
    expect(m).toBeGreaterThanOrEqual(240);
    expect(m).toBeLessThanOrEqual(300);
    list
      .filter((x) =>
        ["grammar", "vocabulary", "practice"].includes(x[0] as string),
      )
      .forEach((x) => taught.add(x[3]));
  }
  expect(taught.size).toBe(75);
});
it("enforces band minimum and rounding", () => {
  expect(band([6, 7, 7, 7])).toBe(7);
  expect(ready([6, 7, 7, 7])).toBe(false);
  expect(ready([6.5, 7, 7, 7])).toBe(true);
  expect(band([0, 8, 7, 7])).toBe(0);
});
it("checks all bilingual exercises and flashcards", () => {
  const lessons = JSON.parse(file("private/course.json", "utf8")),
    ids = new Set();
  expect(lessons.length).toBe(75);
  for (let lesson of lessons) {
    const qs = lesson.fa.blocks.filter((x) => x.id);
    expect(lesson.en.blocks.filter((x) => x.id).map((x) => x.id)).toEqual(
      qs.map((x) => x.id),
    );
    expect(lesson.fa.cards.length).toBe(lesson.en.cards.length);
    for (let x of qs) {
      ids.add(x.id);
      if (x.type !== "text") expect(x.answer).toBeDefined();
    }
  }
  expect(ids.size).toBe(311);
});
it("has four independent sets of 40 + 40 questions", () => {
  expect(new Set(reserved).size).toBe(16);
  for (let i = 0; i < 4; i++) {
    expect([0, 1, 2].flatMap((n) => passage(3 * i + n).q).length).toBe(40);
    for (let n of reserved.slice(i * 4, i * 4 + 4))
      expect(
        gaps(
          JSON.parse(
            file(
              "private/speak/Track " + String(n).padStart(3, "0") + ".json",
              "utf8",
            ),
          ),
        ).length,
      ).toBe(10);
  }
});
