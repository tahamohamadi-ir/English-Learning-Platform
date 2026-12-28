import { it, expect } from "vitest";
import { sections, marking, rawScore } from "../../src/lib/edition";
import { examAnswer } from "../../src/lib/examAnswers";

it("scores all 960 slots and checks authored word limits in all versions", () => {
  let count = 0;
  for (const edition of [1, 2, 3])
    for (let i = 0; i < 4; i++)
      sections(i, { edition }).forEach((groups, part) => {
        const responses = {};
        const items = groups.flatMap((g) => g.items);
        expect(items.length).toBe(40);
        items.forEach((q, j) => {
          count++;
          responses[part + "-" + (j + 1)] = q.key.split("/")[0];
          if (!q.options.length) {
            for (const answer of q.key.split("/")) {
              expect(examAnswer(q, answer, part).ok, q.prompt).toBe(true);
              expect(answer.trim().split(/\s+/).length, q.prompt).toBe(1);
              if (/one word only/i.test(q.limit || q.kind))
                expect(answer).not.toMatch(/\d/);
            }
            if (!part && edition >= 2 && /^\d/.test(q.key))
              expect(
                examAnswer(q, "wrong", part).reason,
                q.prompt,
              ).not.toContain("املای پاسخ");
          }
        });
        expect(rawScore({ responses }, groups, part)).toBe(40);
        expect(rawScore({ responses: {} }, groups, part)).toBe(0);
      });
  expect(count).toBe(960);
});
it("accepts equivalent audio formats only within the right question", () => {
  const items = [0, 1, 2, 3].flatMap((i) =>
    sections(i, { edition: 2 }).flatMap((g) => g.flatMap((s) => s.items)),
  );
  const check = (prompt, value) =>
    marking(
      items.find((q) => q.prompt === prompt),
      { "0-1": value },
      0,
      1,
    ).ok;
  for (const s of ["6.30", "06:30", "6:30 p.m.", "18:30"])
    expect(check("Starting time", s)).toBe(true);
  for (const s of ["6:03", "06:30 AM", "18:30 pm", "6:30 or 7"])
    expect(check("Starting time", s)).toBe(false);
  expect(check("Date in May", "18th May")).toBe(true);
  expect(check("Date in May", "11th May")).toBe(false);
  expect(check("Deposit per traveller in pounds", "£45.00")).toBe(true);
  expect(check("Minutes included per journey", "£45.00")).toBe(false);
  expect(check("Deposit per traveller in pounds", "forty‑five")).toBe(true);
  expect(check("Deposit per traveller in pounds", "forty five")).toBe(false);
  const q = items.find((x) => x.key === "fifteen");
  expect(examAnswer(q, "15", 1).ok).toBe(false);
});

it("checks each four-option reading item against its own passage and preserves prior papers", () => {
  const keys = [];
  for (let i = 0; i < 4; i++) {
    const [ls, rs] = sections(i, { edition: 3 });
    const old = sections(i, { edition: 2 })[1];
    const text = rs.flatMap((g) => g.paragraphs).join(" ");
    const count = text.match(/[A-Za-z0-9]+(?:['’-][a-z]+)*/g).length;
    expect(count).toBeGreaterThanOrEqual(2150);
    expect(count).toBeLessThanOrEqual(2750);
    for (const set of ls)
      for (const q of set.items)
        if (q.kind === "Choose one letter") expect(q.options).toHaveLength(3);
    rs.forEach((g, j) =>
      g.items.forEach((q, k) => {
        if (q.kind !== "Choose one letter") return;
        expect(old[j].items[k].options).toHaveLength(3);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.explanation.length).toBeGreaterThan(45);
        expect(g.paragraphs[q.source], q.prompt).toContain(q.evidenceText);
        keys.push(q.key);
        for (const answer of "ABCD")
          expect(examAnswer(q, answer, 1).ok).toBe(answer === q.key);
      }),
    );
  }
  expect(keys).toHaveLength(13);
  for (const letter of "ABCD")
    expect(keys.filter((k) => k === letter).length).toBeGreaterThanOrEqual(3);
});
