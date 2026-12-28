import { it, expect } from "vitest";
import { papers, match } from "../../src/lib/papers";
it("validates full-length reading papers, keys and evidence", () => {
  expect(papers).toHaveLength(12);
  for (let i = 0; i < 4; i++) {
    let section = papers.slice(i * 3, i * 3 + 3);
    const words = section
      .flatMap((x) => x.paragraphs)
      .join(" ")
      .match(/[A-Za-z0-9]+(?:['’-][a-z]+)*/g).length;
    console.log(i + 1, words);
    expect.soft(words).toBeGreaterThanOrEqual(2150);
    expect.soft(words).toBeLessThanOrEqual(2750);
    expect(section.flatMap((t) => t.items)).toHaveLength(40);
    for (const { items, paragraphs } of section)
      for (const q of items) {
        expect(match(" " + q.key.toUpperCase(), q.key)).toBe(true);
        if (!q.options.length)
          expect
            .soft(paragraphs[q.source].toLowerCase(), q.prompt)
            .toContain(q.key.toLowerCase());
      }
  }
});
import { bank } from "../../src/lib/listenBank";
import { rawScore, clock } from "../../src/components/Mock";
import fs from "node:fs";
it("scores 160 listening and 160 reading items, accepts alternative spellings and rejects blanks", () => {
  expect(bank).toHaveLength(16);
  for (let i = 0; i < 16; i++) {
    const t = bank[i];
    expect(t.items).toHaveLength(10);
    expect(fs.statSync("public/papers/" + i + ".mp3").size).toBeGreaterThan(
      3000000,
    );
    t.items.forEach((q) => {
      expect(q.at).toBeGreaterThan(0);
      expect(q.at).toBeLessThan(405);
      expect(q.quote.length).toBeGreaterThan(90);
    });
  }
  for (let i = 0; i < 4; i++) {
    const groups = [
      bank.slice(i * 4, i * 4 + 4),
      papers.slice(i * 3, i * 3 + 3),
    ];
    groups.forEach((g, k) => {
      const responses = {};
      expect(rawScore({ responses }, g, k)).toBe(0);
      g.flatMap((x) => x.items).forEach(
        (q, j) => (responses[k + "-" + (j + 1)] = q.key.split("/")[0]),
      );
      expect(rawScore({ responses }, g, k)).toBe(40);
    });
  }
  expect(clock(3600)).toBe("60:00");
  expect(clock(3)).toBe("0:03");
});
import { examples } from "../../src/lib/examples";
it("protects unseen content and writing word limits", () => {
  expect(new Set(examples.flat()).size).toBe(12);
  for (const [report, essay, speaking] of examples) {
    expect(report.split(/\s+/).length).toBeGreaterThanOrEqual(150);
    expect(essay.split(/\s+/).length).toBeGreaterThanOrEqual(250);
    expect(speaking.split(/\s+/).length).toBeGreaterThanOrEqual(140);
  }
});
