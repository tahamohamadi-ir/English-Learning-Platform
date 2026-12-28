import { it, expect } from "vitest";
import { statSync } from "node:fs";
import { details, checkDetail } from "../../src/components/ListeningDetails";
it("validates every key, distractor, script and audio asset", () => {
  expect(new Set(details.map((x) => x.id)).size).toBe(24);
  for (const d of details) {
    expect(statSync("public" + d.src).size).toBeGreaterThan(15000);
    expect(d.tip.length).toBeGreaterThan(25);
    expect(d.script.length).toBeGreaterThan(45);
    for (const a of d.answers)
      expect(checkDetail(d, a).verdict, d.id).toBe("correct");
    for (const a of d.traps)
      expect(checkDetail(d, a).verdict, d.id).toBe("wrong");
  }
});
it("keeps dates, times and spelling precise", () => {
  for (const [key, value, correct] of [
    ["entry", "08.45 a.m.", true],
    ["entry", "8:45 PM", false],
    ["train", "9:5", false],
    ["flight", "02 Aug.", true],
    ["visit", "20th April", false],
    ["green", "GREENE", true],
    ["cost", "24.500", true],
    ["fee", "1.5", false],
  ] as const)
    expect(
      checkDetail(
        details.find((x) => x.id.endsWith("-" + key)),
        value,
      ).verdict,
      value,
    ).toBe(correct ? "correct" : "wrong");
});
