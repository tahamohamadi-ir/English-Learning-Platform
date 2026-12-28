import { interviewQuestions, interviewReplies } from "../lib/mockReplies";
import { mockWritingModels } from "../lib/mockWritingModels";
import { Combined, MockBatch } from "./Assessment";
import React, { useEffect, useRef, useState } from "react";
import { Voice } from "./Voice";
import { ResponseLab } from "./Recovery";
import { sections, marking, option, rawScore } from "../lib/edition";
import { Figure, Insights } from "./Insights";
export { rawScore } from "../lib/edition";
import { band, ready, examDays, rubric, speech } from "../lib/study";
const titles = ["Listening", "Reading", "Writing", "Speaking"];
const minutes = [30, 60, 60, 14];
export function clock(n: number) {
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
function RunAudio({ x, groups, save }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [error, E] = useState(false);
  const seq = groups.flatMap((p, i) => p.nums.map((n, j) => ({ n, i, j })));
  const pos = x.position || 0,
    current = seq[pos];
  const play = () => {
    const el = ref.current;
    if (el) {
      el.currentTime = x.offset || 0;
      el.play()
        .then(() => E(false))
        .catch(() => E(true));
    }
  };
  useEffect(() => {
    if (!current) return;
    const el = ref.current;
    const handle = setTimeout(play, Math.max(0, x.wait - Date.now()));
    return () => {
      clearTimeout(handle);
      el?.pause();
    };
  }, [pos, x.started]);
  if (!current)
    return <p>Audio complete · check your answers before time runs out.</p>;
  const wait = Math.ceil((x.wait - Date.now()) / 1000);
  return (
    <div className="audioRun">
      Part {current.i + 1} ·{" "}
      {wait > 0 ? "Read the questions · " + wait + "s" : "Single playback"}{" "}
      {error && <button onClick={play}>Resume audio</button>}
      <audio
        key={current.n}
        ref={ref}
        src={"/papers/" + current.n + ".mp3"}
        preload="auto"
        onError={() => E(true)}
        onTimeUpdate={(e) => {
          let v = e.currentTarget.currentTime;
          if (v - (x.offset || 0) >= 4) {
            x.offset = v;
            save(true);
          }
        }}
        onEnded={() => {
          x.position = pos + 1;
          x.offset = 0;
          document
            .querySelectorAll(".question")
            [(pos + 1) * 10]?.scrollIntoView({ block: "center" });
          x.wait = Date.now() + (seq[pos + 1]?.j === 0 ? 15000 : 5000);
          save(true);
        }}
      />
    </div>
  );
}
function QuestionSheet({ groups, x, save, review = false, part }) {
  const read = part === 1;
  let counter = 0;
  const entries = groups.map((g, i) =>
    g.items.map((q) => ({ ...q, num: ++counter, group: i })),
  );
  const id = (q) => part + "-" + q.num;
  const questions = entries.flat();
  const jump = (q) =>
    document
      .getElementById("question" + id(q))
      ?.scrollIntoView({ block: "center" });
  return (
    <>
      <div className="navigator">
        {questions.map((q) => (
          <button
            key={id(q)}
            aria-label={"Question " + q.num}
            className={
              x.flags[id(q)] ? "flagged" : x.responses[id(q)] ? "answered" : ""
            }
            onClick={() => jump(q)}
          >
            {q.num}
          </button>
        ))}
      </div>
      {groups.map((g, i) => (
        <div className={"panel " + (read ? "split" : "")} key={i}>
          <div className="paper">
            <div className="eyebrow">
              {read ? "Passage" : "Part"} {i + 1} · {entries[i][0].num}–
              {entries[i].at(-1).num}
            </div>
            <h2>{g.title}</h2>
            <details>
              <summary>My notes</summary>
              <textarea
                aria-label={"Notes " + part + "-" + i}
                value={x.notes?.[part + "-" + i] || ""}
                maxLength={3000}
                onChange={(e) => {
                  x.notes ??= {};
                  x.notes[part + "-" + i] = e.target.value;
                  save();
                }}
              />
            </details>
            {read &&
              g.paragraphs.map((p, j) => (
                <p
                  key={j}
                  className={x.highlights?.[i + "-" + j] ? "marked" : ""}
                >
                  <button
                    className="link"
                    aria-label={"Highlight paragraph " + "ABCDEFGH"[j]}
                    aria-pressed={!!x.highlights?.[i + "-" + j]}
                    onClick={() => {
                      x.highlights ??= {};
                      x.highlights[i + "-" + j] = !x.highlights[i + "-" + j];
                      save();
                    }}
                  >
                    {"ABCDEFGH"[j]} ✎
                  </button>
                  {p}
                </p>
              ))}
          </div>
          <div>
            {entries[i].map((q, j) => {
              const k = id(q),
                v = x.responses[k] || "",
                result = marking(q, x.responses, part, q.num),
                ok = result.ok;
              return (
                <div className="question" key={k} id={"question" + k}>
                  <small>
                    {q.num} · {q.kind}
                    <button
                      className="link"
                      aria-label="Flag question"
                      onClick={() => {
                        x.flags[k] = !x.flags[k];
                        save();
                      }}
                    >
                      {x.flags[k] ? "★" : "☆"}
                    </button>
                  </small>
                  <Figure q={q} />
                  {q.limit && <div className="instruction">{q.limit}</div>}
                  {q.labels?.length > 0 && q.first && !q.visual && (
                    <div className="wordBank">
                      {q.options.map((o) => (
                        <div key={o}>{o}</div>
                      ))}
                    </div>
                  )}
                  <label htmlFor={k}>
                    {q.prompt}{" "}
                    {q.pair && " · " + (1 + q.offset) + "/" + q.pair.length}
                  </label>
                  {q.evidenceText && (
                    <ol type="A" dir="ltr">
                      {q.options.map((o, l) => (
                        <li
                          key={o}
                          style={{
                            whiteSpace: "normal",
                            overflowWrap: "anywhere",
                            fontWeight: v === option(q, l) ? 700 : 400,
                          }}
                        >
                          {o}
                        </li>
                      ))}
                    </ol>
                  )}
                  {q.pair &&
                    v &&
                    result.selections.filter((a) => a === v).length > 1 && (
                      <small>Choose distinct letters.</small>
                    )}
                  {q.options.length ? (
                    <select
                      id={k}
                      value={v}
                      disabled={review}
                      onChange={(e) => {
                        x.responses[k] = e.target.value;
                        save();
                      }}
                    >
                      <option value="">Select…</option>
                      {q.options.map((o, l) => (
                        <option key={l} value={option(q, l)}>
                          {q.kind === "Choose one letter"
                            ? option(q, l) + ". "
                            : ""}
                          {o}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={k}
                      autoComplete="off"
                      spellCheck={false}
                      value={v}
                      disabled={review}
                      onChange={(e) => {
                        x.responses[k] = e.target.value;
                        save();
                      }}
                    />
                  )}
                  {review && (
                    <div className={ok ? "correct" : "miss"}>
                      {ok ? "✓ Correct" : "Correct answer · " + result.key}
                      {q.evidenceText && (
                        <blockquote dir="ltr">{q.evidenceText}</blockquote>
                      )}
                      {(q.explanation || result.reason) && (
                        <p dir="rtl">{q.explanation || result.reason}</p>
                      )}
                      {read ? (
                        <p>
                          {q.key === "Not Given"
                            ? "The claim is neither confirmed nor contradicted."
                            : "Evidence · paragraph " +
                              "ABCDEFGH"[result.source]}
                        </p>
                      ) : (
                        <details>
                          <summary>
                            Evidence · {clock(Math.floor(result.at))}
                          </summary>
                          <p>
                            {q.pair
                              ? q.evidence.map((e) => e.quote).join(" … ")
                              : result.quote}
                          </p>
                          <audio
                            controls
                            preload="none"
                            src={
                              "/papers/" +
                              q.track +
                              ".mp3#t=" +
                              Math.max(0, result.at - 1) +
                              "," +
                              (result.at + 42)
                            }
                          />
                        </details>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
const followups = [
  [
    "Tell me about a typical working day.",
    "Do you use paper calendars or a phone?",
    "What happens when somebody is late?",
    "Did you have a regular routine as a child?",
    "Which jobs require everyone to be present at the same time?",
    "Can flexible work create unfairness?",
    "How might automation change work schedules?",
  ],
  [
    "When did you last give somebody a present?",
    "Do you enjoy wrapping gifts?",
    "How do children choose presents?",
    "Do you keep old photographs?",
    "Should public funds support private collections?",
    "Is a digital copy as valuable as an original?",
    "Why do communities disagree about what to keep?",
  ],
  [
    "What do you do at weekends?",
    "Do you work better alone or in a group?",
    "Did you like school?",
    "How do you learn new skills?",
    "What can older people learn from children?",
    "Should employers pay for training?",
    "What skills cannot be learnt online?",
  ],
  [
    "Where is your favourite place to relax?",
    "Are there parks near your home?",
    "What was your first home like?",
    "Would you like to move?",
    "Who should pay to maintain historic buildings?",
    "Can a city grow without losing its identity?",
    "How could planning rules affect the cost of housing?",
  ],
];
const links = [
  "Would you plan differently next time?",
  "Would you ever give this object away?",
  "Do you still help this person today?",
  "Who would you take with you?",
];
export function Interview({
  index,
  remaining,
  questions,
  Recorder,
  Input,
  prefix,
}) {
  const elapsed = 840 - remaining,
    stage = elapsed < 300 ? 0 : elapsed < 540 ? 1 : 2;
  const [cursor, setCursor] = useState(0);
  const wrap = elapsed >= 480 && elapsed < 540;
  useEffect(() => setCursor(0), [stage, wrap]);
  const label =
    elapsed < 300
      ? "Interview"
      : elapsed < 360
        ? "Prepare · 1 minute"
        : elapsed < 480
          ? "Long turn · 2 minutes"
          : wrap
            ? "Follow-up"
            : "Discussion";
  const cap =
    elapsed < 300
      ? 300
      : elapsed < 360
        ? 360
        : elapsed < 480
          ? 480
          : wrap
            ? 540
            : 840;
  const prompts =
    stage === 1
      ? [wrap ? links[index] : questions[1]]
      : [
          questions[stage],
          ...followups[index].slice(stage === 0 ? 0 : 4, stage === 0 ? 4 : 7),
        ];
  return (
    <div className="panel">
      <div className="eyebrow">
        Part {stage + 1} · {label} · {clock(cap - elapsed)}
      </div>
      <h3>{prompts[cursor] || prompts[0]}</h3>
      <Voice text={prompts[cursor] || prompts[0]} />
      {prompts.length > 1 && (
        <div className="row">
          <small>
            Prompt {cursor + 1} of {prompts.length}
          </small>
          <button
            disabled={cursor === prompts.length - 1}
            onClick={() =>
              setCursor((n) => Math.min(n + 1, prompts.length - 1))
            }
          >
            Next prompt →
          </button>
        </div>
      )}
      {stage === 1 && !wrap && (
        <Input
          id={prefix + "notes"}
          area
          disabled={elapsed >= 360}
          placeholder="Make notes during preparation"
        />
      )}
      <p>
        Record your answers. Each part saves separately when its time ends.
        Start the microphone again for the next part.
      </p>
      <Recorder exam key={stage} id={prefix + "s" + stage} />
    </div>
  );
}

export default function Mock({
  s,
  index,
  tracks,
  save,
  choose,
  done,
  Writing,
  Speaking,
  Coach,
  Rate,
  api,
  Input,
  Recorder,
}) {
  const [, tick] = useState(0),
    [review, R] = useState(-1);
  const [history, H] = useState(-1);
  const archive = s.mockArchive?.[index] || [];
  const x = archive[history] ?? s.mocks?.[index],
    part = x?.part ?? 0;
  const groups = sections(index, x);
  const finished = part === 4;
  const rem = x ? Math.max(0, Math.ceil((x.end - Date.now()) / 1000)) : 0;
  const prefix =
    "simulation" + index + "-" + (x?.attempt ? "run" + x.attempt + "-" : "");
  function advance() {
    if (part >= 4 || x.part !== part) return;
    x.part++;
    x.end = Math.min(x.end, Date.now()) + (minutes[x.part] || 0) * 60000;
    if (x.part === 4) {
      x.finished = Date.now();
      x.raw = groups.map((g, i) => rawScore(x, g, i));
      s.picks = [
        ...(x.raw[0] < 30 ? [69] : []),
        ...(x.raw[1] < 30 ? [68] : []),
        ...(s.picks || []),
        71,
        72,
        73,
      ]
        .filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, 3);
      done(examDays[index] + "exam");
    }
    save(true);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (x && part < 4 && rem === 0) advance();
  }, [rem, part, index]);
  return (
    <>
      <div className="eyebrow">IELTS Academic · Unofficial</div>
      <h1>Exam center</h1>
      {[0, 1, 2, 3].map((i) => (
        <button
          key={i}
          className={i === index ? "selected" : ""}
          onClick={() => {
            R(-1);
            H(-1);
            choose(i);
          }}
        >
          Mock {i + 1}
          {s.mocks?.[i]?.part === 4 ? " ✓" : ""}
        </button>
      ))}
      {archive.length > 0 &&
        (!s.mocks?.[index] || s.mocks[index].part === 4) && (
          <p>
            <select
              aria-label="Attempt history"
              value={history}
              onChange={(e) => {
                R(-1);
                H(+e.target.value);
              }}
            >
              <option value={-1}>Current attempt</option>
              {archive.map((a, j) => (
                <option value={j} key={j}>
                  Attempt {j + 1} · {new Date(a.started).toLocaleString()}
                </option>
              ))}
            </select>
          </p>
        )}
      {!x ? (
        <div className="panel">
          <h2>Full-length timed practice</h2>
          <p>
            Listening · 4 parts, 40 questions, 30 minutes. Two dialogues and two
            talks, produced locally with synthetic voices. Audio plays once.
          </p>
          <p>
            Reading · 3 passages, 40 questions, 60 minutes. Match the writer’s
            position with Yes / No / Not Given and factual statements with True
            / False / Not Given.
          </p>
          <p>
            Writing · 60 minutes for both tasks. Allow about 20 minutes for the
            report and 40 for the essay. Task 2 carries twice the weight.
          </p>
          <p>
            Speaking · 14 minutes. Enable your microphone before beginning. The
            clock moves on automatically. Leaving does not pause it.
          </p>
          <button
            className="primary"
            onClick={() => {
              s.mocks ??= {};
              s.mocks[index] = {
                edition: 3,
                attempt: archive.length,
                part: 0,
                started: Date.now(),
                wait: Date.now() + 15000,
                end: Date.now() + 1800000,
                flags: {},
                responses: {},
                scores: [0, 0, 0, 0],
              };
              save(true);
            }}
          >
            Begin mock
          </button>
          <p>
            <a
              href="https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test"
              target="_blank"
              rel="noreferrer"
            >
              Official IELTS sample questions ↗
            </a>
          </p>
        </div>
      ) : finished ? (
        <>
          <div className="panel">
            <h2>Review your attempt</h2>
            <small>
              {x.edition >= 2 ? "Edition " + x.edition : "Original edition"} ·
              Attempt {(x.attempt || 0) + 1}
            </small>
            {history === -1 && (
              <button
                className="link"
                onClick={() => {
                  if (
                    !confirm(
                      "Archive this attempt and prepare a fresh timer? You can still review the original answers. Only the latest attempt feeds targeted revision.",
                    )
                  )
                    return;
                  s.mockArchive ??= {};
                  s.mockArchive[index] = [...archive, x];
                  delete s.mocks[index];
                  R(-1);
                  save(true);
                }}
              >
                Archive & retake
              </button>
            )}
            {groups.map((g, i) => (
              <button
                key={i}
                className={review === i ? "selected" : ""}
                onClick={() => R(review === i ? -1 : i)}
              >
                {titles[i]} · {rawScore(x, g, i)} / 40
              </button>
            ))}
            <p>
              Open a section to see your answers. Missed questions are queued in
              Review. Practice marks are not official band scores. Review the
              evidence, then try the weakest question type in the Academy.
            </p>
            <Insights
              groups={groups}
              x={x}
              save={save}
              open={(i, n) => {
                R(i);
                requestAnimationFrame(() =>
                  document
                    .getElementById("question" + i + "-" + n)
                    ?.scrollIntoView({ block: "center" }),
                );
              }}
            />
            {x.raw && groups.some((g, i) => rawScore(x, g, i) !== x.raw[i]) && (
              <p dir="rtl">
                با کلید فعلی نتیجه تغییر کرده است. نمرهٔ اولیهٔ ذخیره‌شده برای
                شنیداری {x.raw[0]} و برای خواندن {x.raw[1]} از ۴۰ بود. مرور و
                برآورد زیر از کلید فعلی استفاده می‌کنند.
              </p>
            )}
            <Combined
              s={s}
              prefix={prefix}
              raw={groups.map((g, i) => rawScore(x, g, i))}
            />
            <MockBatch
              key={prefix}
              {...{ s, prefix, save, api }}
              task={[
                s.tasks?.[prefix + "interview"] || "Academic interview",
                ...followups[index],
              ].join(" / ")}
            />
            <h3>Independent assessment</h3>
            {titles.map((t, i) => (
              <label key={i}>
                {t}{" "}
                <select
                  value={x.scores[i]}
                  onChange={(e) => {
                    x.scores[i] = +e.target.value;
                    save();
                  }}
                >
                  {Array.from({ length: 19 }, (_, j) => (
                    <option key={j} value={j / 2}>
                      {j ? j / 2 : "—"}
                    </option>
                  ))}
                </select>{" "}
              </label>
            ))}
            <p>
              Overall {band(x.scores) || "—"} ·{" "}
              {ready(x.scores)
                ? "Target met"
                : "Aim for 7 with no band below 6.5"}
            </p>
            {[0, 1].map((n) => (
              <details key={n}>
                <summary>Writing task {n + 1}</summary>
                <p>{s.draft[prefix + "w" + n]}</p>
                <ul>
                  {rubric.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <details className="gReveal">
                  <summary>Model response · پاسخ نمونه و تحلیل فارسی</summary>
                  <small>
                    {mockWritingModels[index][n].model.match(/\S+/g)?.length || 0}{" "}
                    words · Band 7+ reference
                  </small>
                  {mockWritingModels[index][n].model
                    .split("\n\n")
                    .map((paragraph, k) => (
                      <p dir="ltr" key={k}>
                        {paragraph}
                      </p>
                    ))}
                  <ul>
                    {mockWritingModels[index][n].phrases.map(([en, fa]) => (
                      <li key={en}>
                        <bdi>{en}</bdi> — <bdi dir="rtl">{fa}</bdi>
                      </li>
                    ))}
                  </ul>
                  <p dir="rtl">{mockWritingModels[index][n].notesFa}</p>
                </details>
                <Rate
                  key={prefix + n}
                  id={prefix + "w" + n}
                  kind={n ? "essay" : "report"}
                  task={s.tasks?.[prefix + "w" + n]}
                />
                <Coach
                  prompt={s.tasks?.[prefix + "w" + n] || "Review the writing"}
                  text={s.draft[prefix + "w" + n]}
                />
              </details>
            ))}
            <details>
              <summary>Speaking review</summary>
              <details className="gReveal">
                <summary>
                  All interview questions & sample replies · پاسخ‌های نمونه
                </summary>
                <p dir="rtl">
                  در بخش اول پاسخ روشن و یک جزئیات بده. در بخش دوم روایت را با
                  ترتیب زمانی ادامه بده. در بخش سوم نظر، دلیل، مثال و در صورت
                  نیاز محدودیت را اضافه کن. این نمونه‌ها را با تجربهٔ خودت
                  بازنویسی کن.
                </p>
                {[
                  interviewQuestions[index][0],
                  ...followups[index].slice(0, 4),
                  interviewQuestions[index][1],
                  links[index],
                  interviewQuestions[index][2],
                  ...followups[index].slice(4),
                ].map((q, j) => (
                  <div className="gKey" key={j}>
                    <small>Part {j < 5 ? 1 : j < 7 ? 2 : 3}</small>
                    <strong>{q}</strong>
                    <p>{interviewReplies[index][j]}</p>
                  </div>
                ))}
              </details>
              <Rate
                key={prefix}
                id={prefix + "interview"}
                kind="speech"
                clips={[0, 1, 2].map((n) => prefix + "s" + n)}
                task={[
                  s.tasks?.[prefix + "interview"] || "Academic interview",
                  ...followups[index],
                ].join(" / ")}
              />
              {speech.map((t) => (
                <p key={t}>{t}</p>
              ))}
              {[0, 1, 2].map((n) => {
                const file = s.clips[prefix + "s" + n];
                return file ? (
                  <audio key={n} controls src={"/api/clip/" + file} />
                ) : (
                  <p key={n}>Part {n + 1} · no recording</p>
                );
              })}
            </details>
          </div>
          {review === -1 && (
            <ResponseLab
              key={prefix}
              {...{ s, index, prefix, Coach, Input, Recorder, Rate }}
            />
          )}
          {review >= 0 && (
            <QuestionSheet
              key={history + "-" + review}
              groups={groups[review]}
              part={review}
              x={x}
              save={save}
              review
            />
          )}
        </>
      ) : (
        <>
          <div className="panel sticky">
            <div className="row">
              <strong>
                {titles[part]} · {clock(rem)}
              </strong>
              {part < 2 && (
                <small>
                  {
                    Object.entries(x.responses).filter(
                      ([k, v]) => k.startsWith(part + "-") && v,
                    ).length
                  }
                  /40 answered
                </small>
              )}
              <button
                onClick={() => {
                  if (confirm("Submit this section permanently?")) advance();
                }}
              >
                Submit section
              </button>
            </div>
            {part === 0 && <RunAudio groups={groups[0]} x={x} save={save} />}
          </div>
          {part < 2 ? (
            <QuestionSheet
              key={part}
              groups={groups[part]}
              part={part}
              x={x}
              save={save}
              review={false}
            />
          ) : part === 2 ? (
            <Writing test prefix={prefix} />
          ) : (
            <Speaking test prefix={prefix} remaining={rem} />
          )}
        </>
      )}
    </>
  );
}
