import { it, expect } from "vitest";
import { bank, diagnose } from "../../src/lib/placementData";
import { latest } from "../../src/components/Assessment";
const answers = bank.map((group) => group.map((q) => q[4]));
it("uses independent teacher evidence without assigning a whole speaking band", () => {
  const c = { ...rated(8), direct: false, teacherMarks: [null, 7, 9, 5] };
  const d = diagnose(answers, [
    { ...rated(5), teacherMarks: [7, 7, 7, 7] },
    rated(8),
    c,
  ]);
  expect(d.means[1]).toBeNull();
  expect(d.gaps).toHaveLength(1);
  expect(d.gaps[0]).toMatchObject({ priority: 2, tentative: false });
  expect(d.gaps[0].area).toContain("Pronunciation (5/9) · Teacher");
});
const rated = (average) => ({
  average,
  marks: Array.from({ length: 4 }, () => ({
    band: average,
    improve: "Try again",
  })),
});
it("checks all keys and keeps omissions unscored", () => {
  expect(new Set(bank.flat().map((q) => q[2])).size).toBe(40);
  for (const [lesson, , , opts, n] of bank.flat()) {
    expect(new Set(opts.split("|")).size).toBe(3);
    expect(opts.split("|")[n]).toBeTruthy();
    expect(lesson).toBeLessThan(75);
  }
  const r = diagnose([[null, 99]], []);
  expect(r.scores[0].attempted).toBe(0);
  expect(r.means).toEqual([null, null]);
  expect(r.gaps).toHaveLength(0);
  expect(r.objective).toBe(false);
});
it("weights writing, separates pronunciation and ranks repeated gaps", () => {
  const a = structuredClone(answers);
  a[2] = a[2].map((n) => (n + 1) % 3);
  const r = diagnose(a, [rated(5), rated(8), { ...rated(6), direct: true }]);
  expect(r.picks[0]).toBe(68);
  expect(r.complete).toBe(true);
  expect(r.means).toEqual([7, 6]);
  expect(r.gaps.some((g) => g.area.includes("Pronunciation"))).toBe(true);
  expect(diagnose(answers, [rated(9)]).means[0]).toBeNull();
  expect(diagnose(answers, [rated(8), rated(8), rated(8)]).gaps).toEqual([]);
});
it("keeps unreliable estimates out of totals and never infers pronunciation from text", () => {
  const r = diagnose(answers, [
    { ...rated(4), limited: true },
    rated(7),
    rated(5),
  ]);
  expect(r.means).toEqual([null, null]);
  expect(r.gaps).toHaveLength(7);
  expect(r.gaps.every((g) => g.tentative && g.priority < 1)).toBe(true);
  expect(r.gaps.some((g) => g.area.includes("Pronunciation"))).toBe(false);
  expect(
    diagnose(answers, [
      rated(8),
      { ...rated(5), review: { confidence: "low" }, teacherBand: 7.2 },
    ]).means[0],
  ).toBeNull();
});
it("uses valid teacher bands without inventing teacher criterion marks", () => {
  const r = diagnose(answers, [
    { ...rated(4), teacherBand: 6 },
    { ...rated(5), teacherBand: 7.5 },
    { ...rated(6), teacherBand: 7 },
  ]);
  expect(r.means).toEqual([7, 7]);
  expect(r.gaps.every((g) => g.tentative)).toBe(true);
  expect(
    diagnose(answers, [{ ...rated(5), model: "qwen3.5:9b" }]).bands[0]
      ?.tentative,
  ).toBe(true);
});
it("excludes stale ratings after editing text or replacing a recording", () => {
  const s = {
    draft: { a: "old" },
    clips: { k: "file" },
    assessed: { a: [{ source: "old" }], b: [{ source: "file" }] },
  };
  expect(latest(s, "b", ["k"])).toBeTruthy();
  s.draft.a = "new";
  s.clips.k = "next";
  expect(latest(s, "a")).toBeUndefined();
  expect(latest(s, "b", ["k"])).toBeUndefined();
});
it("uses complete teacher rubrics without premature rounding or inferred audio", () => {
  const a = { ...rated(4), teacherMarks: [6, 7, 7, 7] };
  const b = { ...rated(5), teacherMarks: [8, 7, 7, 7] };
  const c = { ...rated(4), direct: false, teacherMarks: [7, 7, 7, 7] };
  expect(diagnose(answers, [a, b, c]).means).toEqual([
    (6.75 + 2 * 7.25) / 3,
    7,
  ]);
  expect(diagnose(answers, [a, b, { ...c, teacherBand: 6 }]).means[1]).toBe(6);
  expect(
    diagnose(answers, [a, b, { ...c, teacherMarks: [7, 7, 7, 9.5] }]).means[1],
  ).toBeNull();
});
