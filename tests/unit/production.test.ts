import { it, expect } from "vitest";
import { storeResult } from "../../src/lib/checking";
import { productionQueue } from "../../src/lib/production";

it("separates recognition, dictation and spaced independent production", () => {
  const s: any = {
    wordStats: { risk: { meaning: true }, run: { dictation: true } },
  };
  const words = [{ word: "risk" }, { word: "run" }];
  const queue = (now: number) => productionQueue(s, words, now);
  const submit = (answer: string, now: number, verdict = "correct") =>
    storeResult(
      s,
      {
        id: "lex:risk",
        word: "risk",
        kind: "exercise",
        topic: "risk",
        rule: "",
        task: "",
        reference: "There is a risk.",
        examples: ["A risk exists."],
      },
      answer,
      { verdict },
      now,
    );
  expect(queue(0).due).toEqual([words[0]]);
  submit("A RISK exists!", 0);
  expect(queue(1).active).toHaveLength(0);
  submit("The risk is small.", 10);
  expect(queue(11).active).toHaveLength(1);
  submit("He took a risk.", 20);
  expect(queue(86400010).due).toHaveLength(1);
  submit("He took a risk.", 86400011);
  expect(queue(86400012).due).toHaveLength(1);
  submit("I understand the risk.", 86400013);
  expect(queue(86400013 + 2 * 86400000).due).toHaveLength(0);
  expect(queue(86400013 + 3 * 86400000).due).toHaveLength(1);
  submit("Risk are small.", 400000000, "wrong");
  expect(queue(400000000).active).toHaveLength(0);
  expect(queue(400599999).due).toHaveLength(0);
  expect(queue(400600000).due).toHaveLength(1);
  submit("The risk is considerable.", 400600001, "uncertain");
  expect(queue(400600002).active).toHaveLength(0);
});
