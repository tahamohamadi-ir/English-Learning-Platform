import { examplesFor, phrasePool, choosePhrase } from "../../src/components/PhrasePractice";
import patterns from "../../data/patterns.json";
import { it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import {
  makeBank,
  personalWords,
  custom,
  levels,
  revisedUsage,
  functionRoles,
  checkedSenses,
} from "../../src/lib/wordData";
import { fold } from "../../src/lib/lexicon";
import { places } from "../../src/lib/wordData";
import { focusSenses, contrasts } from "../../src/lib/wordData";
import { articleProblem } from "../../src/components/PlaceArticles";
import { queue } from "../../src/lib/wordQueue";
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
it("audits the final learner-facing bank including overrides", () => {
  const words = makeBank(
    read("private/course.json"),
    read("public/english-lexicon.json"),
    read("public/word-review.json"),
    read("public/local-review.json"),
  );
  const annotated = words.filter((w) => examplesFor(w).length > 0);
  expect(focusSenses.size).toBe(135);
  expect(contrasts.size).toBe(40);
  for (const [key, sense] of contrasts) {
    const w = words.find((w) => w.word === key);
    expect(w.senses[0]).toEqual(sense);
    expect(sense.example.toLowerCase()).toContain(key);
    expect(sense.pos).not.toBe(w.pos);
  }
  for (const [key, entry] of focusSenses) {
    const w = words.find((w) => w.word === key);
    expect(w, key).toMatchObject({
      estimated: false,
      level: entry.level,
      pos: entry.pos,
      fa: entry.fa,
    });
    expect(w.audit.profile).toBe(entry.profile);
    expect(w.examples[0].toLowerCase()).toContain(entry.phrase.toLowerCase());
    expect(w.examples.every((line) => line.toLowerCase().includes(key))).toBe(
      true,
    );
    expect(w.audit.local.shared).toBeUndefined();
  }
  expect(functionRoles).toHaveLength(18);
  for (const role of functionRoles) {
    const w = words.find((w) => w.word === role.word);
    expect(w.topics).toEqual(["grammar"]);
    expect(w.senses).toContainEqual(role);
    expect(role.example.toLowerCase()).toContain(role.word);
    expect(w.pos).not.toBe(role.pos);
  }
  const geo = words.filter((w) => w.display);
  expect(places.size).toBe(65);
  expect(geo.length).toBe(places.size);
  expect(queue({ cards: {} }, geo).word).toBeUndefined();
  for (const w of geo) {
    const q = articleProblem(w);
    expect(w.word).toBe(w.display.toLowerCase());
    expect(w.examples.every((line) => line.includes(w.display))).toBe(true);
    expect(w.examples[0]).toContain(w.phrase);
    expect(q.source.replace("___ ", q.answer === "the" ? "the " : "")).toBe(
      q.sentence,
    );
    expect(w.estimated).toBe(true);
  }
  expect(queue({ cards: { iran: { retryAt: 1 } } }, geo).word.display).toBe(
    "Iran",
  );
  expect(words.find((w) => w.word === "chile").display).toBeUndefined();
  expect(checkedSenses.size).toBe(14);
  for (const [key, entry] of checkedSenses) {
    const word = words.find((w) => w.word === key);
    expect(word, key).toMatchObject({ ...entry, estimated: false });
    expect(word.audit.senseUrl).toBe(
      "https://dictionary.cambridge.org/dictionary/english/" + key,
    );
    expect(new Set(entry.examples).size).toBe(2);
    expect(entry.examples.join(" ").toLowerCase()).toContain(
      entry.phrase.toLowerCase(),
    );
  }
  expect(annotated.length).toBe(Object.keys(patterns).length);
  for (const w of annotated) {
    expect(examplesFor(w), w.word).toHaveLength(patterns[w.word].length);
    for (const entry of examplesFor(w)) {
      expect(entry.hits).toHaveLength(3);
      expect(entry.hits.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
      expect(w.audit?.local?.hold).toBeFalsy();
    }
  }
  const pool = phrasePool(words);
  const verified = new Set(
    Object.values(patterns)
      .flat()
      .filter((p) => p.hits.some(Boolean))
      .map((p) => p.phrase),
  );
  expect(pool.length).toBe(verified.size);
  expect(
    pool.every((x) => verified.has(x.phrase) && x.example.includes(x.phrase)),
  ).toBe(true);
  expect(choosePhrase(pool, { [pool[1].phrase]: { due: 7 } }, "", 8)).toEqual(
    pool[1],
  );
  for (const [key, row] of revisedUsage) {
    const w = words.find((x) => x.word === key);
    expect(w?.examples, key).toEqual(row.examples);
    expect(new Set(row.examples).size, key).toBe(2);
    expect(
      row.examples.every((x) => x.length > 25 && /[.?]$/.test(x)),
      key,
    ).toBe(true);
    expect(row.examples.join(" ").toLowerCase(), key).toContain(
      row.phrase.toLowerCase(),
    );
    expect(w?.search, key).toContain(fold(row.phrase));
  }
  if (process.env.AUDIT_BANK)
    writeFileSync(
      "private/lex/current.json",
      JSON.stringify(
        words
          .filter((w) => !w.audit?.local?.hold)
          .map((w) => ({
            word: w.word,
            examples: w.examples,
            forms: w.forms,
            excluded: [
              w.phrase,
              ...(w.collocations || []).map((x) => x[0]),
              ...(w.audit?.chunks || []).map((x) => x[0]),
            ].filter(Boolean),
          })),
      ),
    );
  const flags = words.map((w) => {
    const tags = [
      w.estimated && "estimated",
      !w.audit?.match && "unmatched",
      w.audit?.local?.hold && "hold",
      !/[آ-ی]/.test(w.fa) && "translation",
      !w.examples.filter(Boolean).length && "no_example",
      !w.phrase &&
        !w.collocations?.length &&
        !w.audit?.chunks?.length &&
        "no_phrase",
      w.examples.some((x) =>
        /\b(the the|to to|a an|an a|a a|undefined)\b/i.test(x),
      ) && "repeat",
      (w.audit?.local?.semantic ?? 1) < 0.25 && "semantic",
      w.syn && w.ant && fold(w.syn) === fold(w.ant) && "opposites",
    ].filter(Boolean);
    return {
      word: w.word,
      level: w.level,
      fa: w.fa,
      ex: w.examples[0],
      phrase: w.phrase,
      semantic: w.audit?.local?.semantic,
      tags,
    };
  });
  const counts = Object.fromEntries(
    [...new Set(flags.flatMap((x) => x.tags))].map((t) => [
      t,
      flags.filter((x) => x.tags.includes(t)).length,
    ]),
  );
  console.log(words.length, counts);
  if (process.env.AUDIT_BANK)
    writeFileSync(
      "private/bank-issues.json",
      JSON.stringify(flags.filter((x) => x.tags.length)),
    );
  expect(new Set(words.map((w) => fold(w.word))).size).toBe(words.length);
  expect(
    words.filter((w) => !levels.includes(w.level) || !w.fa.trim()),
  ).toEqual([]);
}, 60000);

it("keeps imported and unverified levels provisional", () => {
  const s: any = { cards: {} };
  custom(s, [], { word: "test phrase", fa: "آزمون", example: "" });
  expect(personalWords([], s.personalWords)[0].estimated).toBe(true);
});
