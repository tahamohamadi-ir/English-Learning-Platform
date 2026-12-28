import { it, expect } from "vitest";
import { grade, queue, pairs, items } from "../../src/lib/confusions";
it("covers both meanings with distinct prompts", () => {
  expect(pairs.length).toBe(40);
  expect(new Set(items.map((x) => x.task)).size).toBe(160);
  for (const p of pairs) {
    expect(p.examples.length).toBe(4);
    for (const task of p.examples) expect(task.split("___")).toHaveLength(2);
  }
});
it("prioritises lapses, resolves log and prevents early review inflation", () => {
  const s: any = {},
    q = items[0];
  expect(grade(s, q, "effect", 10)).toBe(false);
  expect(s.correctionLog.length).toBe(1);
  expect(queue(s, "", 600009)).not.toContain(q);
  expect(queue(s, "", 600010)[0]).toBe(q);
  expect(grade(s, q, " Affect ", 600010)).toBe(true);
  expect(s.correctionLog[0].fixed).toBe(600010);
  grade(s, q, "affect", 600011);
  expect(s.checked[q.id].stage).toBe(1);
  expect(s.checked[q.id].next).toBe(600010 + 86400000);
});
import { contrastPlan } from "../../src/lib/confusions";
it("counts new sentences once across retries and resets on the local calendar day", () => {
  const now = new Date(2026, 0, 15, 23, 55).getTime(),
    s: any = {};
  const { list } = contrastPlan(s, now);
  expect(list.length).toBe(5);
  expect(new Set(list.map((q) => q.pair.key)).size).toBe(5);
  for (const q of list) grade(s, q, q.word, now);
  grade(s, list[0], "wrong", now + 1);
  grade(s, list[0], list[0].word, now + 2);
  expect(contrastPlan(s, now + 3)).toMatchObject({
    introduced: 5,
    newCount: 0,
    reviewCount: 0,
    next: now + 600001,
  });
  const later = now + 600001;
  const plan = contrastPlan(s, later);
  expect(plan).toMatchObject({ introduced: 0, reviewCount: 1, newCount: 5 });
  expect(plan.list[0]).toBe(list[0]);
  grade(s, list[0], list[0].word, later);
  expect(contrastPlan(s, later).introduced).toBe(0);
});
it("selects a fresh context for a recent lapse and prioritises due errors over new material", () => {
  const s = {},
    now = Date.now();
  grade(s, items[0], "wrong", now);
  const q = contrastPlan(s, now).list[0];
  expect(q.pair).toBe(items[0].pair);
  expect(q.id).not.toBe(items[0].id);
  for (const x of items.slice(4, 16)) grade(s, x, x.word, now - 90000000);
  const plan = contrastPlan(s, now + 600000);
  expect(plan).toMatchObject({ reviewCount: 13, newCount: 0 });
  expect(plan.list.length).toBe(10);
  expect(plan.list[0]).toBe(items[0]);
});
it("finishes all scheduled reviews in a 90-day simulation with initial mistakes", () => {
  const s: any = {};
  let incorrect = 0,
    recovered = 0;
  for (let day = 0; day < 90; day++) {
    const now = new Date(2026, 1, 1 + day, 9).getTime();
    for (const at of [now, now + 600000]) {
      for (let round = 0; round < 30; round++) {
        const plan = contrastPlan(s, at);
        if (!plan.list.length) break;
        for (const q of plan.list) {
          const prev = s.checked?.[q.id];
          const fail = !prev && items.indexOf(q) % 4 === 0;
          if (fail) incorrect++;
          if (prev?.stage === 0) recovered++;
          grade(s, q, fail ? "wrong" : q.word, at);
        }
      }
      expect(contrastPlan(s, at).reviewCount).toBe(0);
      expect(contrastPlan(s, at).introduced).toBeLessThanOrEqual(5);
    }
  }
  expect(incorrect).toBe(40);
  expect(recovered).toBe(incorrect);
  expect(items.every((q) => s.checked[q.id]?.stage >= 5)).toBe(true);
  expect(s.correctionLog.every((x) => x.fixed)).toBe(true);
});
