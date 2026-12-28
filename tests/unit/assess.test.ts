import { it, expect } from "vitest";
import { dailyEssay, dailySpeech } from "../../src/lib/daily";
import { topics } from "../../src/lib/study";
import { latest, sourceKey } from "../../src/components/Assessment";
import { estimateRange } from "../../src/lib/ratingEvidence";
it("keeps all 90 prompts distinct with three speaking parts", () => {
  const days = Array.from({ length: 90 }, (_, i) => i);
  expect(new Set(days.map(dailyEssay)).size).toBe(90);
  for (const i of days) {
    const parts = dailySpeech(i, topics[i % 30]);
    expect(parts.length).toBe(3);
    expect([...parts, dailyEssay(i)].join(" ")).not.toContain("undefined");
  }
});
it("does not present a stale draft or recording score after a revision", () => {
  const s = {
    draft: { text: "one" },
    clips: { a: "before", b: "two" },
    assessed: { text: [{ source: "one" }], talk: [{ source: "before|two" }] },
  };
  expect(latest(s, "text")).toBeTruthy();
  expect(latest(s, "talk", ["a", "b"])).toBeTruthy();
  s.draft.text = "other";
  s.clips.a = "after";
  expect(latest(s, "text")).toBeUndefined();
  expect(latest(s, "talk", ["a", "b"])).toBeUndefined();
});

it("computes conservative probable band ranges and confidence levels", () => {
  expect(
    estimateRange({
      mode: "local",
      model: "qwen3.5:4b",
      kind: "report",
      average: 6,
    }),
  ).toMatchObject({ low: 4.5, high: 7.5, level: "low" });
  expect(
    estimateRange({
      mode: "local",
      model: "qwen3.5:4b",
      kind: "essay",
      average: 6,
    }),
  ).toMatchObject({ low: 4, high: 8, level: "low" });
  expect(
    estimateRange({
      mode: "local",
      model: "qwen3.5:9b",
      kind: "report",
      average: 6.5,
    }),
  ).toMatchObject({ low: 5.5, high: 7.5, level: "moderate" });
  expect(
    estimateRange({
      mode: "local",
      model: "qwen3.5:9b",
      kind: "report",
      average: 6.5,
      limited: true,
    }),
  ).toMatchObject({ low: 5, high: 8, level: "low" });
  expect(
    estimateRange({
      mode: "local",
      model: "qwen3.5:4b",
      kind: "speech",
      direct: false,
      average: 6,
    }),
  ).toBeNull();
  expect(
    estimateRange({
      mode: "local",
      model: "qwen3.5:4b",
      kind: "essay",
      average: 6,
      teacherBand: 7,
    }),
  ).toMatchObject({ low: 7, high: 7, level: "teacher" });
  expect(
    estimateRange({
      mode: "paid",
      model: "gpt-4.1-mini",
      kind: "essay",
      average: 7,
    }),
  ).toMatchObject({ low: null, high: null, level: "unmeasured" });
});
