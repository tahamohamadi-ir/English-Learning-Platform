import { it, expect } from "vitest";
import { prepareDeck } from "../../src/components/DeckImport";
import { queue } from "../../src/lib/wordQueue";
it("keeps saved reviews and rejects duplicates and empty fields", () => {
  const s = { cards: { Old: { schedule: { due: "2023-01-01" } } } };
  const before = JSON.stringify(s);
  const batch = prepareDeck(
    [
      ["fa", "word"],
      ["۱", "old"],
      ["۲", "New phrase", "Example"],
      ["۳", "new PHRASE"],
      ["x", "constructor"],
      ["x", ""],
      ["y", "{{c1::a}}"],
    ],
    [1, 0, 2],
    true,
    [],
    s,
  );
  expect(JSON.stringify(s)).toBe(before);
  expect(batch.valid).toHaveLength(1);
  expect(batch.skipped).toHaveLength(5);
  const { card, review } = batch.valid[0];
  expect(card.examples).toEqual(["Example"]);
  expect(queue({ cards: { [card.word]: review } }, [card]).word.word).toBe(
    "New phrase",
  );
});
