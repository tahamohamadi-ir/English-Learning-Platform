import { it, expect } from "vitest";
import { followUp } from "../../src/components/Conversation";
it("keeps a single English question and rejects duplicates and long instructions", () => {
  const q = "What makes a quiet reading room important to you?";
  expect(followUp("Study", 0, q, [])).toEqual({ question: q, generated: true });
  for (const bad of [
    q.toUpperCase(),
    q + " And how?",
    "Visit https://example.com?",
    " ",
  ]) {
    const result = followUp("I study at home", 0, bad, [q]);
    expect(result.generated).toBe(false);
    expect(result.question).toContain("learning");
  }
});
it("moves to a related broader discussion and avoids repeating previous prompts", () => {
  const q = followUp("I take the train.", 1, "", []).question;
  expect(q).toContain("transport");
  expect(followUp("My train was late.", 1, "", [q]).question).not.toBe(q);
});
