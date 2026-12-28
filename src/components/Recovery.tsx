import React, { useState } from "react";
import { sections, option, marking } from "../lib/edition";
import { examAnswer } from "../lib/examAnswers";
import { Figure } from "./Insights";
import { examNotes, examples } from "../lib/examples";
import { Voice } from "./Voice";

export function problems(s) {
  const mistakes = [];
  for (const [which, x] of Object.entries<any>(s.mocks || {})) {
    if (x.part !== 4) continue;
    const i = +which;
    const groups = sections(i, x);
    groups.forEach((g, part) => {
      let num = 0;
      for (const set of g) {
        for (const q of set.items) {
          const k = part + "-" + ++num,
            id =
              "retry" +
              i +
              "-" +
              (x.attempt ? "run" + x.attempt + "-" : "") +
              k;
          const result = marking(q, x.responses, part, num);
          if (!result.ok && !s.done[id])
            mistakes.push({
              id,
              q: {
                ...q,
                ...result,
                others: q.pair
                  ? [...q.pair].filter((key) => key !== result.key)
                  : [],
              },
              part,
              num,
              i,
              set,
              old: x.responses[k],
            });
        }
      }
    });
  }
  return mistakes;
}
export function Repair({ s, done, go }) {
  const pending = problems(s);
  const [focus, F] = useState("");
  const types = [
    ...new Set(
      pending.map((m) => (m.part ? "Reading" : "Listening") + " · " + m.q.kind),
    ),
  ];
  const active = types.includes(focus) ? focus : "";
  const all = active
    ? pending.filter(
        (m) => (m.part ? "Reading" : "Listening") + " · " + m.q.kind === active,
      )
    : pending;
  const [cursor, C] = useState(0),
    [choice, V] = useState(""),
    [hint, H] = useState(false);
  if (!all.length) return null;
  const { id, q, part, num, i, set, old } = all[cursor % all.length],
    select = q.kind === "Choose one letter";
  function next() {
    V("");
    H(false);
    C((cursor + 1) % all.length);
  }
  return (
    <div className="panel">
      <div className="eyebrow">Targeted revision · {all.length} pending</div>
      <select
        aria-label="Practise question type"
        value={active}
        onChange={(e) => {
          F(e.target.value);
          C(0);
          V("");
          H(false);
        }}
      >
        <option value="">All missed questions</option>
        {types.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <h2>
        Mock {i + 1} · {part ? "Reading" : "Listening"} · {num}
      </h2>
      <p>
        {set.title} · {q.kind}
      </p>
      {part ? (
        <details>
          <summary>Read the passage</summary>
          {set.paragraphs.map((t, i) => (
            <p key={i}>
              {"ABCDEFGH"[i]}　{t}
            </p>
          ))}
        </details>
      ) : (
        <audio
          key={id}
          controls
          src={
            "/papers/" +
            q.track +
            ".mp3#t=" +
            Math.max(0, (q.pair ? q.evidence[0].at : q.at) - 1) +
            "," +
            ((q.pair ? q.evidence.at(-1).at : q.at) + 42)
          }
        />
      )}
      <Figure q={q} force />
      <small>{q.limit}</small>
      <p>
        {q.prompt}{" "}
        {q.pair && "· Find the remaining choice besides " + q.others.join(", ")}
      </p>
      {q.evidenceText && (
        <ol type="A" dir="ltr">
          {q.options.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ol>
      )}
      {q.options.length ? (
        <select value={choice} onChange={(e) => V(e.target.value)}>
          <option value="">Choose…</option>
          {q.options.map((o, j) => (
            <option key={o} value={option(q, j)}>
              {select ? option(q, j) + ". " + o : o}
            </option>
          ))}
        </select>
      ) : (
        <input
          value={choice}
          placeholder="New answer"
          onChange={(e) => V(e.target.value)}
        />
      )}
      <button
        disabled={!choice.trim()}
        onClick={() => {
          if (examAnswer(q, choice, part).ok) {
            done(id);
            H(false);
            V("");
          } else H(true);
        }}
      >
        Check again
      </button>
      <button onClick={next}>Skip</button>
      {hint && (
        <p dir="rtl">{q.explanation || examAnswer(q, choice, part).reason}</p>
      )}
      {hint && (
        <p>
          First attempt · {old || "blank"}.{" "}
          {part
            ? q.key === "Not Given"
              ? "Look for evidence before choosing a side."
              : "Check paragraph " + "ABCDEFGH"[q.source]
            : q.quote}
        </p>
      )}
      <button className="link" onClick={() => go("lesson", part ? 68 : 69)}>
        Study the technique →
      </button>
    </div>
  );
}
export function ResponseLab({
  s,
  index,
  prefix,
  Coach,
  Input,
  Recorder,
  Rate,
}) {
  const [active, A] = useState(0);
  const id = prefix + "rewrite" + active;
  return (
    <div className="panel">
      <h2>Compare & improve</h2>
      <p>Original teaching examples · no official band assigned</p>
      {["Report", "Essay", "Long turn"].map((l, i) => (
        <button
          key={i}
          className={active === i ? "selected" : ""}
          onClick={() => A(i)}
        >
          {l}
        </button>
      ))}
      <div key={id}>
        {active < 2 ? (
          <>
            <p>{s.tasks?.[prefix + "w" + active]}</p>
            <h3>Your submission</h3>
            <p>{s.draft[prefix + "w" + active] || "No submission"}</p>
          </>
        ) : (
          s.clips[prefix + "s1"] && (
            <audio controls src={"/api/clip/" + s.clips[prefix + "s1"]} />
          )
        )}
        <details>
          <summary>
            Study an example ·{" "}
            {examples[index][active].trim().split(/\s+/).length} words
          </summary>
          {examples[index][active].split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <Voice text={examples[index][active]} paid={s.mode === "paid"} />
        </details>
        <p>{examNotes[index][active]}</p>
        {active === 2 && <Recorder id={id} />}
        <Input
          area
          id={id}
          placeholder="Try a second version without changing the original."
        />
        <Rate
          id={id}
          kind={["report", "essay", "speech"][active]}
          task={
            active === 2
              ? s.tasks?.[prefix + "interview"] || "Academic long turn"
              : s.tasks?.[prefix + "w" + active]
          }
          clips={active === 2 ? [id] : undefined}
        />
        <Coach
          prompt={
            "Review this second attempt. " +
            (s.tasks?.[prefix + "w" + active] ||
              "Speaking Part 2. Discuss fluency only from observable evidence.") +
            " First response: " +
            (s.draft[prefix + "w" + active] || "").slice(0, 1700)
          }
          text={s.draft[id]}
        />
      </div>
    </div>
  );
}
