import { it, expect } from "vitest";
import { exercises } from "../../src/components/TranslationLab";
import { categories, localCheck, storeResult } from "../../src/lib/checking";
it("accepts alternatives and records only verified mistakes across all units", () => {
  expect(new Set(exercises.map((x) => x.spec.id)).size).toBe(106);
  expect(new Set(exercises.map((x) => x.spec.lesson)).size).toBe(33);
  const s: any = { day: 1 };
  for (const { spec, error, alt } of exercises) {
    expect(categories[spec.trap.category]).toBeTruthy();
    expect(localCheck(spec, error)?.verdict, spec.id).toBe("wrong");
    expect(localCheck(spec, spec.reference)?.verdict).toBe("correct");
    expect(localCheck(spec, alt)?.verdict).toBe("correct");
    expect(localCheck(spec, "Another translation may be possible.")).toBeNull();
    storeResult(s, spec, error, localCheck(spec, error), 1);
    storeResult(s, spec, alt, localCheck(spec, alt), 2);
  }
  expect(s.correctionLog.length).toBe(106);
  expect(s.correctionLog.every((x) => x.fixed === 2)).toBe(true);
});

it("accepts standard contractions and UK or US spelling without weakening meaning constraints", () => {
  const check = (unit: number, answer: string) =>
    localCheck(exercises[unit * 2].spec, answer)?.verdict;
  expect(check(3, "I don't know what this word means.")).toBe("correct");
  expect(check(22, "She suggested traveling by train.")).toBe("correct");
  expect(check(27, "Only after the test did I realize my mistake.")).toBe(
    "correct",
  );
  expect(check(20, "You must not pay the tuition fee today.")).toBe("wrong");
});
