import { it, expect } from "vitest";
import { topics, alternatives } from "../../src/components/Grammar";
import { subjects, patterns, verbs, conjugate, normalize } from "../../src/lib/forms";
import { dialogues } from "../../src/lib/answers";
it("covers every lesson and includes a complete worked answer to every gap", () => {
  expect(new Set(topics.map((t) => t.lesson)).size).toBe(33);
  expect(new Set(topics.map((t) => t.en)).size).toBe(topics.length);
  expect(new Set(topics.map((t) => t.ask)).size).toBe(topics.length);
  for (const t of topics) {
    expect(t.ask.split("___"), t.en).toHaveLength(2);
    expect(t.solution, t.en).toContain(t.key);
    expect(t.rule.length, t.en).toBeGreaterThan(30);
    for (const x of [t.one, t.two, t.solution])
      expect(x, t.en).not.toMatch(/\?$|___|undefined/);
  }
  for (const d of dialogues) {
    expect(d).toHaveLength(5);
    expect(d[3].length).toBeGreaterThan(15);
  }
});
it("checks subjects, tense chains, finite verbs, contractions and question order", () => {
  for (let p = 0; p < patterns.length; p++)
    for (let i = 0; i < subjects.length; i++)
      for (let v = 0; v < verbs.length; v++) {
        const { rows } = conjugate(p, i, v);
        const forms = rows.map((r) => r[2]);
        if (
          forms.some((x) =>
            /undefined|\b(V|PP|ING)\b|  |does (?:he|she|it) (?:has|studies)|did (?:she|they) went|amn't|willn't|doesn't has/i.test(
              x,
            ),
          )
        )
          throw Error(forms.join(" "));
        for (const k of [3, 4, 5])
          if (!forms[k].endsWith("?")) throw Error(forms[k]);
      }
  const get = (p, i, v = 1) => conjugate(p, i, v).rows.map((r) => r[2]);
  expect(get(2, 3)[0]).toBe("She writes reports every day.");
  expect(get(2, 7)[3]).toBe("Do they write reports every day?");
  expect(get(0, 0)[4]).toBe("Aren't I ready now?");
  expect(get(1, 1)[6]).toBe("Yes, I was.");
  expect(get(2, 6)[6]).toBe("Yes, we do.");
  expect(get(4, 3)[1]).toBe("She did not write reports yesterday.");
  expect(get(6, 3)[0]).toBe("She has written reports so far this week.");
  expect(get(15, 3)[4]).toBe("Didn't she use to write reports after lunch?");
  expect(get(19, 3)[0]).toBe("She has to write reports today.");
  expect(get(19, 3)[3]).toBe("Does she have to write reports today?");
  expect(get(22, 9)[3]).toBe("Are the students being monitored right now?");
  expect(get(23, 8)[3]).toBe("Has the student been monitored this week?");
  expect(get(25, 1)[7]).toBe("No, I need not.");
  expect(alternatives(conjugate(2, 8, 1).rows, 7)).toContain(
    "No, she doesn't.",
  );
  expect(get(14, 9, 4)[0]).toBe(
    "The students will have been running tests for two hours by noon.",
  );
  expect(alternatives(conjugate(2, 3, 0).rows, 7).map(normalize)).toContain(
    normalize("No, she doesn’t."),
  );
});

import { spokenExample } from "../../src/lib/speakingGuide";
import { interviewReplies, interviewQuestions } from "../../src/lib/mockReplies";

import { dailySpeech } from "../../src/lib/daily";
it("covers every day and every mock speaking turn", () => {
  for (let day = 1; day <= 90; day++) {
    const samples = spokenExample(day);
    expect(samples).toHaveLength(3);
    for (const s of samples) {
      expect(s.length).toBeGreaterThan(45);
      expect(s).not.toContain("undefined");
    }
  }
  expect(dailySpeech(1, "libraries")[0]).toContain("are libraries");
  expect(dailySpeech(2, "food waste")[0]).toContain("is food waste");
  expect(interviewReplies).toHaveLength(4);
  for (const [i, set] of interviewReplies.entries()) {
    expect(set).toHaveLength(11);
    expect(interviewQuestions[i]).toHaveLength(3);
    expect(set[5].split(/\s+/).length).toBeGreaterThan(135);
  }
});
it("keeps passive tense, modal scope and agreement in questions and answers", () => {
  const forms = (name: string, person: number) =>
    conjugate(
      patterns.findIndex((p) => p[1] === name),
      person,
      0,
    ).rows.map((r) => r[2]);
  expect(forms("Past continuous passive", 8)[3]).toBe(
    "Was the student being monitored when the alarm sounded?",
  );
  expect(forms("Past continuous passive", 9)[1]).toBe(
    "The students were not being monitored when the alarm sounded.",
  );
  expect(forms("Passive · obligation", 1)[7]).toBe("No, I need not.");
  expect(forms("Passive · past advice", 3)[4]).toBe(
    "Shouldn't she have been monitored during the first hour?",
  );
  expect(forms("Future perfect passive", 7)[3]).toBe(
    "Will they have been monitored for a full week by Friday?",
  );
});
