import { it, expect } from "vitest";
import { pairs, nextPair, recordPair } from "../../src/components/SoundPairs";
it("prioritises missed contrasts when due and respects the selected group", () => {
  const log = { [pairs[7].key]: recordPair(null, false, 1000) };
  expect(nextPair(log, -1, -1, 61000)).toBe(7);
  expect(nextPair(log, -1, 7, 62000)).not.toBe(7);
  expect(nextPair(log, 0, -1, 62000)).toBe(0);
  expect(recordPair(log[pairs[7].key], true, 70000)).toMatchObject({
    attempts: 2,
    missed: 1,
    streak: 1,
    due: 86470000,
  });
  expect(new Set(pairs.map((x) => x.key)).size).toBe(48);
});
