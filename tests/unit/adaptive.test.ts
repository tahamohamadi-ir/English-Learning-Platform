import { it, expect } from "vitest";
import { categories } from "../../src/lib/checking";
import { bank } from "../../src/lib/practiceBank";
import { schedule } from "../../src/lib/study";
import {
  makeItem,
  markTraining,
  focusList,
  dayMs,
  dailyPlan,
  payload,
} from "../../src/lib/adaptive";
const start = 1700000000000;
function setup(): any {
  return {
    day: 1,
    correctionLog: [
      { category: "agreement", spec: { task: "Test", topic: "Be" }, at: start },
    ],
  };
}
function act(s, now, ok) {
  const f = focusList(s, now)[0];
  const card = (s.dailyDrill = makeItem(f, bank(f), "Offline"));
  const result = markTraining(s, card, ok ? card.answer : card.wrong1, now);
  expect(markTraining(s, card, card.answer, now)).toBeUndefined();
  return result;
}
it("requires five independent due successes, maintains, and reopens after relapse", () => {
  const s = setup();
  let now = start;
  for (const [i, d] of [1, 3, 7, 14, 30].entries()) {
    const r = act(s, now, true);
    expect(r.level).toBe(i + 1);
    expect(r.due).toBe(now + d * dayMs);
    now = r.due;
  }
  expect(act(s, now, true).level).toBe(5);
  s.correctionLog.push({ ...s.correctionLog[0], at: now + 1 });
  expect(focusList(s, now + 1)[0]).toMatchObject({ level: 0, ready: true });
});
it("doesn't advance on course-day change or preview and retries lapses in 10 minutes", () => {
  const s = setup();
  const first = act(s, start, true);
  s.day = 90;
  expect(act(s, start + 1, true)).toMatchObject({
    valid: false,
    level: 1,
    due: first.due,
  });
  expect(act(s, first.due, false)).toMatchObject({
    level: 0,
    due: first.due + 600000,
  });
  expect(focusList(s, first.due)).toHaveLength(1);
  expect(s.correctionLog).toHaveLength(2);
  expect(act(s, first.due + 600000, true).level).toBe(1);
});
it("retains exam days and the daily budget", () => {
  const f = focusList(setup());
  for (let i = 1; i <= 90; i++) {
    const a = schedule(i),
      b = dailyPlan(a, f);
    const total = (x) => x.reduce((n, r) => n + r[2], 0);
    expect(total(a)).toBe(total(b));
    if (a[0][0] === "exam") expect(a).toEqual(b);
    else expect(b[0][2]).toBe(25);
  }
});
it("uses low mock scores and latest weak rubric", () => {
  const list = focusList({
    mocks: { m: { part: 4, finished: start, scores: [7, 5, 8, 7] } },
    assessed: {
      w: [
        {
          time: start,
          kind: "essay",
          marks: [
            { band: 7 },
            { band: 7 },
            { band: 5, improve: "Use precise words" },
          ],
        },
      ],
    },
  });
  expect(list.map((x) => x.cat).sort()).toEqual(["reading", "vocabulary"]);
  expect(
    payload(
      list.find((x) => x.cat === "vocabulary"),
      "local",
      "x",
    ).example,
  ).toBe("Use precise words");
});
it("keeps all categories usable offline with distinct keys and variations", () => {
  for (const cat of Object.keys(categories)) {
    const questions = new Set();
    for (let tries = 0; tries < 8; tries++) {
      const d = bank({ tries, cat });
      expect(new Set([d.answer, d.wrong1, d.wrong2]).size).toBe(3);
      expect(d.why.length).toBeGreaterThan(10);
      questions.add(d.question);
    }
    expect(questions.size, cat).toBeGreaterThanOrEqual(7);
  }
});
it("accepts verified typed paraphrases, ignores uncertain marks and does not credit a preview after the deadline", () => {
  const s = setup();
  let f = focusList(s, start)[0];
  const card = (s.dailyDrill = makeItem(f, bank(f), "Offline"));
  expect(
    markTraining(s, card, "different", start, { verdict: "uncertain" }),
  ).toBeUndefined();
  const result = markTraining(s, card, "different", start, {
    verdict: "correct",
  });
  expect(result.level).toBe(1);
  f = focusList(s, start + 1)[0];
  const preview = (s.dailyDrill = makeItem(f, bank(f), "Offline"));
  expect(markTraining(s, preview, preview.answer, result.due + 1).level).toBe(
    1,
  );
});
it("uses actual mock marks without requiring a self rating and ignores unfinished tests", () => {
  const mock = {
    part: 4,
    finished: start,
    scores: [0, 0, 0, 0],
    raw: [20, 31],
  };
  expect(focusList({ mocks: { m: mock } }).map((f) => f.cat)).toEqual([
    "listening",
  ]);
  expect(focusList({ mockArchive: { m: [mock] } })[0].topic).toContain("20/40");
  expect(focusList({ mocks: { m: { ...mock, part: 3 } } })).toEqual([]);
});
