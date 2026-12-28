import { it, expect, vi } from "vitest";
import { localCheck, groups, evaluate, storeResult, Prompt } from "../../src/lib/checking";
const spec: Prompt = {
  id: "grammar:q",
  grammarId: "q",
  task: "Ask a question",
  reference: "Does she write?",
  rule: "Use the base form.",
  kind: "transform",
  topic: "Questions",
};
it("checks auxiliary and contractions without a model", () => {
  expect(localCheck(spec, "Does she writes?")?.category).toBe("auxiliary");
  expect(
    localCheck({ ...spec, reference: "No, they don't." }, "No, they doesn’t.")
      ?.category,
  ).toBe("agreement");
  expect(
    localCheck({ ...spec, reference: "No, they don't." }, "No, they don’t.")
      ?.verdict,
  ).toBe("correct");
  expect(localCheck(spec, "Does she compose?")).toBeNull();
});
it("retains corrected history and ignores duplicate clicks and uncertainty", () => {
  const s: any = { day: 1 };
  const wrong = { verdict: "wrong", category: "agreement" };
  storeResult(s, spec, "a", wrong, 1);
  storeResult(s, spec, "a", wrong, 2);
  storeResult(s, spec, "b", wrong, 3);
  storeResult(s, spec, "c", { verdict: "uncertain" }, 4);
  expect(groups(s)[0].total).toBe(2);
  expect(groups(s)[0].open.size).toBe(1);
  storeResult(s, spec, "d", { verdict: "correct" }, 5);
  expect(s.grammar.q).toMatchObject({ passed: true, tries: 3 });
  expect(groups(s)[0].open.size).toBe(0);
  expect(s.correctionLog[0]).toMatchObject({ fixed: 5, fixedAnswer: "d" });
});
it("does not transmit on a key match, refusal, or off mode", async () => {
  const send = vi.fn(),
    ask = vi.fn(() => false);
  expect(
    (await evaluate({ mode: "paid" }, spec, spec.reference, ask, send)).verdict,
  ).toBe("correct");
  expect(ask).not.toHaveBeenCalled();
  expect(await evaluate({ mode: "paid" }, spec, "abc", ask, send)).toBeNull();
  expect(
    (await evaluate({ mode: "off" }, spec, "abc", ask, send)).verdict,
  ).toBe("uncertain");
  expect(send).not.toHaveBeenCalled();
});
it("sends only this exercise after confirmation", async () => {
  const send = vi.fn(async (...args: any[]) =>
    Response.json({ verdict: "correct" }),
  );
  await evaluate(
    { mode: "paid", paid: "example-model", draft: { other: "secret" } },
    spec,
    "abc",
    () => true,
    send,
  );
  const body = JSON.parse(send.mock.calls[0][1].body);
  expect(body).toMatchObject({
    model: "example-model",
    answer: "abc",
    consent: true,
  });
  expect(JSON.stringify(body)).not.toContain("secret");
});
