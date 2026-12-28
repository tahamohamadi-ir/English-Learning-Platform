import { it, expect } from "vitest";
import { extractTerms, selectedTerm } from "../../src/components/TextCards";
import { custom } from "../../src/lib/wordData";
it("keeps lexical ambiguity and surface examples without guessing suffixes", () => {
  const bank = [
    ["see", ["saw", "seen"]],
    ["saw", ["saws"]],
    ["good", ["better"]],
    ["well", ["better"]],
    ["child", ["children"]],
    ["be", ["is"]],
  ].map(([word, forms]) => ({
    word,
    forms,
    fa: "نمونه",
    lesson: 1,
    examples: [],
  })) as any;
  const hits = extractTerms("I saw children. The saw is better. Childs.", bank);
  const saw = hits.find((x) => x.word === "saw");
  expect(saw.entry.word).toBe("saw");
  expect(saw.bases.map((b) => b.word)).toEqual(["see"]);
  expect(saw.examples).toHaveLength(2);
  expect(hits.find((x) => x.word === "better").bases).toHaveLength(2);
  expect(hits.find((x) => x.word === "is").bases[0].word).toBe("be");
  expect(hits.find((x) => x.word === "children").bases[0].word).toBe("child");
  expect(hits.find((x) => x.word === "childs").bases).toHaveLength(0);
});
it("counts whole terms and phrases without crossing punctuation", () => {
  const bank = ["risk", "at risk", "worker's"].map((word) => ({
    word,
    fa: "نمونه",
    lesson: 1,
    examples: [],
  }));
  const items = extractTerms(
    "At risk again. At risk again. At, risk. Risky worker’s job.",
    bank,
  );
  expect(items.find((x) => x.word === "at risk")).toMatchObject({
    count: 2,
    examples: ["At risk again."],
  });
  expect(items.find((x) => x.word === "risk").count).toBe(3);
  expect(items.find((x) => x.word === "worker's").entry).toBe(bank[2]);
  expect(items.find((x) => x.word === "risky").entry).toBeUndefined();
});
it("keeps context local to the selected sentence and preserves review dates", () => {
  const text = "No. We face an unusual risk. More.";
  const start = text.indexOf("unusual");
  const item = selectedTerm(text, start, start + 12);
  expect(item).toEqual({
    word: "unusual risk",
    examples: ["We face an unusual risk."],
  });
  expect(selectedTerm(text, 0, text.length)).toBeNull();
  const s: any = {
    cards: { "unusual risk": { schedule: { due: "2027-01-02" } } },
  };
  custom(s, [], {
    word: item.word,
    fa: "خطر غیرمعمول",
    example: item.examples[0],
  });
  expect(s.cards[item.word].schedule.due).toBe("2027-01-02");
  expect(s.cards[item.word].back).toBe(item.examples[0]);
});
