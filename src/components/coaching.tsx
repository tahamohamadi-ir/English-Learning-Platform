import React from "react";
export const milestones = [
  [
    "Sentence control",
    "Write six linked sentences about a change in your town. Highlight the subject of every verb.",
    "All finite verbs agree with their subjects. Each sentence has a main clause.",
    "سازگاری فعل با هستهٔ فاعل را بررسی کن.",
  ],
  [
    "Past events",
    "Tell a 90-second story. Establish the background, interrupt it with an event and describe what had happened earlier.",
    "The three time relationships are clear without extra explanation.",
    "تفاوت زمان رویداد و اتفاق قبلی را نشان بده.",
  ],
  [
    "Listening detail",
    "Listen to a new clip once. Note the place, people and decision before opening the transcript.",
    "Supply three pieces of evidence and mark any uncertain spelling.",
    "آنچه شنیده‌ای را از حدس‌ها جدا کن.",
  ],
  [
    "Reading accuracy",
    "Write one contradiction and one unsupported claim about a new passage.",
    "Quote evidence for the contradiction and explain what is missing for the other claim.",
    "تضاد را با نبود اطلاعات اشتباه نگیر.",
  ],
  [
    "Reporting data",
    "Write a 150-word report in 20 minutes. Group the largest changes and the stable figures.",
    "Include a clear overview, two accurate comparisons and no invented explanation.",
    "در گزارش علت حدسی اضافه نکن.",
  ],
  [
    "Extended speaking",
    "Use one minute to prepare four keywords and speak for up to two minutes without reading a script.",
    "Include a concrete incident, a consequence and a reflection. Listen back for pauses.",
    "به جای نوشتن متن کامل، چهار کلیدواژه انتخاب کن.",
  ],
  [
    "Argument and evidence",
    "Write two paragraphs defending opposing views of online learning.",
    "Explain each mechanism and support it with one specific example.",
    "هر ادعا را با یک مثال روشن پشتیبانی کن.",
  ],
  [
    "Paraphrasing",
    "Rewrite five academic claims from your recent reading.",
    "Compare the original and new claims for scope, quantity, probability and attribution.",
    "تغییر ساختار نباید قطعیت یا دامنهٔ ادعا را تغییر دهد.",
  ],
  [
    "First mock review",
    "Classify every missed item from Mock 1 as a knowledge, time or instruction error.",
    "Redo five weak items without the answer key and identify a prevention strategy.",
    "برای هر خطا یک راه پیشگیری بنویس.",
  ],
  [
    "Timed essay",
    "Complete a fresh essay in 40 minutes. Reserve five minutes to revise.",
    "Write at least 250 words. Check that the conclusion follows from the introduction.",
    "در پایان ارتباط مقدمه و نتیجه را بسنج.",
  ],
  [
    "Transfer under pressure",
    "Use one unfamiliar topic for a report, a short talk and a follow-up discussion.",
    "Use three precise topic expressions correctly in both written and spoken English.",
    "واژه‌های یک موضوع را در نوشتار و گفتار به کار ببر.",
  ],
  [
    "Readiness review",
    "Compare two unseen assessments and list the two error types still costing the most marks.",
    "Record all four independent bands. Plan one targeted session per weak skill.",
    "اگر نمرهٔ مستقل نداری هنوز نتیجهٔ قطعی نگیر.",
  ],
];
export function Weekly({ s, i, done, draft, Input, Skills, Recorder }) {
  const [title, prompt, pass, fa] = milestones[i],
    id = "milestone" + i;
  return (
    <details className="panel">
      <summary>
        {s.done[id] ? "✓ " : ""}Week {i + 1} · {title}
      </summary>
      <p>{prompt}</p>
      <p dir="rtl">{fa}</p>
      <Skills start={i} />
      {[1, 5, 10].includes(i) && <Recorder id={id} />}
      <Input area id={id} placeholder="Your work and supporting evidence" />
      <h3>Check your work</h3>
      <p>{pass}</p>
      <Input id={id + "plan"} placeholder="What will you change next week?" />
      <button
        disabled={!s.draft[id]?.trim() || !s.draft[id + "plan"]?.trim()}
        onClick={() => done(id)}
      >
        {s.done[id] ? "Reviewed" : "Complete weekly review"}
      </button>
    </details>
  );
}
const axes = [
  [
    "Task achievement",
    "Identify the main pattern or stages. Group information instead of listing every number.",
    "The values rose.",
    "The share nearly doubled overall, with most of the increase occurring in the middle period.",
  ],
  [
    "Task response",
    "Answer every part. State a defensible position and show why the example supports it.",
    "It is good for students.",
    "Pooling laboratory equipment gives smaller schools access to experiments they could not afford individually.",
  ],
  [
    "Coherence and cohesion",
    "Read only the opening sentence of each paragraph. Does the resulting outline make sense?",
    "Moreover, furthermore, it is expensive.",
    "This additional cost is particularly difficult for small schools to absorb.",
  ],
  [
    "Lexical resource",
    "Replace broad nouns with precise ones. Check the usual verb and preposition.",
    "do a survey about people",
    "conduct a survey of commuters",
  ],
  [
    "Grammatical range and accuracy",
    "Underline finite verbs and check agreement, tense, articles and clause boundaries.",
    "Despite it was expensive, they buy it.",
    "Although it was expensive, they bought it.",
  ],
  [
    "Fluency and coherence",
    "Listen for repeated restarts. Practise speaking in groups of related ideas.",
    "It was, it was, you know, good.",
    "The turning point came when we found a quieter route.",
  ],
  [
    "Pronunciation",
    "Replay one sentence. Mark the stressed words, then compare the rhythm of two attempts.",
    "Read every syllable with equal stress.",
    "Stress the contrast in I said Tuesday, not Thursday.",
  ],
];
export function Criteria({ s, id, draft, kind }) {
  const list =
    kind === "speech" ? [5, 3, 4, 6] : [kind === "report" ? 0 : 1, 2, 3, 4];
  return (
    <details>
      <summary>Four assessment criteria · evidence log</summary>
      {list.map((i) => {
        let [name, tip, before, after] = axes[i],
          k = id + "criterion" + i;
        return (
          <div className="question" key={k}>
            <h3>{name}</h3>
            <p>{tip}</p>
            <small>Before</small>
            {before}
            <small>Revision</small>
            {after}
            <select
              aria-label={name}
              value={s.draft[k] || ""}
              onChange={(e) => draft(k, e.target.value)}
            >
              <option value="">Assess your attempt</option>
              <option>Needs work</option>
              <option>Improving</option>
              <option>Consistent</option>
            </select>
            <input
              placeholder="Quote evidence or note a timestamp"
              value={s.draft[k + "note"] || ""}
              onChange={(e) => draft(k + "note", e.target.value)}
            />
          </div>
        );
      })}
      <a
        href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail"
        target="_blank"
        rel="noreferrer"
      >
        Official assessment criteria ↗
      </a>
    </details>
  );
}
