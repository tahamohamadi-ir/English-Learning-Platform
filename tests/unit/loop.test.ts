import { it, expect } from "vitest";
import { compareWords, segments } from "../../src/components/LoopPractice";
import { readFileSync, readdirSync } from "node:fs";
it("aligns omitted, inserted and changed words without cascading errors", () => {
  expect(compareWords("It's six thirty.", "IT’S six thirty")).toEqual([]);
  expect(compareWords("we went to school", "we go school now")).toEqual([
    "go → went",
    "+ to",
    "− now",
  ]);
});
it("preserves every timed word across local tracks", () => {
  for (const name of readdirSync("private/speak").filter((n) =>
    n.endsWith(".json"),
  )) {
    const words = JSON.parse(readFileSync("private/speak/" + name, "utf8"));
    const chunks = segments(words);
    expect(chunks.map((x) => x.text).join(" "), name).toEqual(
      words.map((x) => x[2]).join(" "),
    );
    expect(
      chunks.every((x) => x.start >= 0 && x.end > x.start),
      name,
    ).toBe(true);
  }
});
