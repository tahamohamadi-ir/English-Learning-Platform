import { expect, it } from "vitest";
import { comparisonRows } from "../../src/components/MarkerComparison";
it("reports both directions of error around band seven after rounding", () => {
  const base = { kind: "essay", model: "m", time: 5, teacherBand: 7 };
  const [row] = comparisonRows({
    w: [
      { ...base, average: 6.75, source: "a" },
      { ...base, average: 6.5, source: "b" },
      { ...base, average: 7, teacherBand: 6.5, source: "c" },
    ],
  });
  expect(row).toMatchObject({ n: 3, reached: 2, missed: 1, falsePositive: 1 });
});
it("compares only available criteria and excludes indirect pronunciation", () => {
  const r = {
    kind: "speech",
    model: "m",
    source: "clip",
    marks: [6, 6, 6, 7].map((band) => ({ band })),
    teacherMarks: [null, 8, null, 6],
  };
  const rows = comparisonRows({ s: [r, { ...r, direct: true }] }, true);
  expect(rows).toHaveLength(3);
  expect(rows.filter((x) => x.key.endsWith("Pronunciation"))).toHaveLength(1);
  expect(rows.filter((x) => x.bias === -2)).toHaveLength(2);
});
it("counts each version once per model, uses the latest score and separates direct audio", () => {
  const a = {
    kind: "essay",
    model: "model",
    average: 6.25,
    teacherBand: 7,
    source: "original",
    time: 5,
  };
  const result = comparisonRows({
    task: [
      { ...a, time: 1, average: 3 },
      a,
      { ...a, source: "new", teacherBand: undefined },
      { ...a, model: "other" },
    ],
    other: [{ ...a, average: 8 }],
    interview: [
      { ...a, kind: "speech" },
      { ...a, kind: "speech", direct: true },
    ],
  });
  expect(result.length).toBe(3);
  expect(result.some((x) => x.key.includes("indirect"))).toBe(false);
  expect(result[0]).toMatchObject({ n: 2, close: 1, bias: 0.25, mae: 0.75 });
  expect(result[1].n).toBe(1);
});
it("compares teacher and model means on the same half-band scale", () => {
  const r = {
    kind: "essay",
    model: "m",
    source: "draft",
    average: 6.75,
    teacherMarks: [6, 7, 7, 7],
  };
  expect(comparisonRows({ w: [r] })[0]).toMatchObject({
    n: 1,
    reached: 1,
    mae: 0,
  });
  expect(comparisonRows({ w: [{ ...r, teacherBand: 6 }] })[0]).toMatchObject({
    n: 1,
    falsePositive: 1,
    mae: 1,
  });
  expect(comparisonRows({ w: [{ ...r, teacherMarks: [6, 7, 7] }] })).toEqual(
    [],
  );
});
