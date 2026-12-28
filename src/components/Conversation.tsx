import React, { useEffect, useRef, useState } from "react";
import { Voice } from "./Voice";
import { providerLabel } from "../lib/providers";

const cues = [
  [
    /\b(study|learn|class|university|school|training)\w*/i,
    "Which part of learning has been most difficult for you?",
    "How should education change to meet future needs?",
  ],
  [
    /\b(work|job|office|career|business)\w*/i,
    "What would you change about your working routine?",
    "How could employers help people manage their time?",
  ],
  [
    /\b(bus|train|traffic|car|bike|travel|cycl)\w*/i,
    "How does travelling that way affect your day?",
    "How should cities decide which transport projects to fund?",
  ],
  [
    /\b(app|internet|computer|phone|online|technology)\w*/i,
    "Can you describe a time when technology let you down?",
    "How might unequal access to technology affect society?",
  ],
  [
    /\b(friends?|family|parents?|people)\b/i,
    "How have other people influenced your choices?",
    "How might different generations approach that situation?",
  ],
  [
    /\b(park|nature|trees?|garden|weather|outdoor)\w*/i,
    "How does spending time outdoors affect you?",
    "How should cities balance green spaces and new housing?",
  ],
] as const;
export function followUp(
  answer: string,
  stage: number,
  candidate: string,
  history: string[],
) {
  const q = candidate?.trim() || "";
  const normalize = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (
    /^[A-Z][a-zA-Z ,.'’–-]{12,210}\?$/.test(q) &&
    !history.some((h) => normalize(h) === normalize(q))
  )
    return { question: q, generated: true };
  const match = cues.find(([pattern]) => pattern.test(answer));
  const options = [
    match?.[stage === 0 ? 1 : 2],
    stage === 0
      ? "Could you give me a specific example from your own life?"
      : "How might that change over the next ten years?",
    "Why might someone else see this differently?",
    "What would make that easier for you?",
  ];
  return {
    question: options.find((x) => x && !history.includes(x)),
    generated: false,
  };
}

export function Conversation({ s, api, save, Recorder, Rate, opening }: any) {
  const [active, start] = useState(false),
    [busy, B] = useState(""),
    [msg, M] = useState("");
  const [recording, setRecording] = useState(false);
  const [auto, autoRead] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const day = s.day;
  const key = "dialogue" + day;
  const session = s.dialogues?.[key] || {
    round: 1,
    turns: [],
    initial: opening.split("?")[0] + "?",
  };
  const i = session.turns.length;
  const prefix = key + "-" + session.round + "-";
  const id = prefix + i;
  const question = i ? session.turns[i - 1].next : session.initial;
  const answer = (s.draft[id] || "").trim();
  const mode = s.mode;
  const paid = mode === "paid";
  const history = session.turns.map((t) => t.question);
  function persist(data) {
    s.dialogues ??= {};
    s.dialogues[key] = data;
    save(true);
  }
  async function transcribe(name) {
    s.draft[id] = "";
    save(true);
    B("Transcribing locally…");
    try {
      const info = await api("fluency/" + name, {});
      if (s.clips[id] === name && !s.draft[id]) {
        s.results["speech" + name] = info;
        s.draft[id] = info.text;
        save(true);
      }
    } catch {
      M("بازشناسی صدا موفق نبود. دوباره ضبط کن یا متن را بنویس.");
    } finally {
      B("");
    }
  }
  async function submit(useAI: boolean) {
    if (!answer || busy) return;
    M("");
    let suggestion = "",
      feedback = "",
      warning = "";
    const provider = s.provider || "openai";
    const label = providerLabel(provider);
    const model = paid ? s.paid || "gpt-4.1-mini" : s.model;
    if (
      useAI &&
      paid &&
      !confirm(
        "Send this answer and interview questions as text to " +
          label +
          " using " +
          model +
          "? API charges apply. No audio is sent.",
      )
    )
      return;
    B("Preparing feedback…");
    try {
      if (useAI) {
        try {
          const reply = await api("tutor", {
            mode,
            provider,
            model,
            task:
              "IELTS speaking practice. Give one short piece of feedback. " +
              (i === 0
                ? "Ask one personal follow-up about a concrete detail from this answer."
                : "Ask one broader question about a social implication of this answer.") +
              " Put just the English question in next_exercise. Avoid repeating these questions: " +
              [...history, question].join(" "),
            answer,
            fa: false,
          });
          suggestion = reply.next_exercise;
          feedback = reply.feedback;
        } catch {
          warning = "مدل پاسخ نداد. تمرین بدون مدل ادامه پیدا کرد.";
        }
      }
      if (
        !alive.current ||
        s.day !== day ||
        s.mode !== mode ||
        answer !== s.draft[id]?.trim() ||
        (s.dialogues?.[key] && s.dialogues[key] !== session)
      )
        return;
      const pick = followUp(answer, i, suggestion, [...history, question]);
      const turn = {
        question,
        answer,
        feedback,
        model: feedback ? model : "",
        next: i === 2 ? "" : pick.question,
        generated: pick.generated,
      };
      persist({ ...session, turns: [...session.turns, turn] });
      M(warning);
    } finally {
      B("");
    }
  }
  if (!active)
    return (
      <button className="item" onClick={() => start(true)}>
        Interactive interview · گفت‌وگوی تعاملی ({i}/3)
      </button>
    );
  return (
    <section className="panel conversation">
      <h2>Interactive interview · {i}/3</h2>
      <p dir="rtl">
        سه نوبت تمرین کوتاه. سؤال را گوش کن و پاسخ بده. متن ضبط‌شده را قبل از
        ادامه بررسی کن. برای دریافت سؤال بعدی بدون مصرف API گزینهٔ آفلاین را
        انتخاب کن. این تمرین جای آزمون کامل را نمی‌گیرد.
      </p>
      {session.turns.map((t, n) => (
        <details key={n} open={i === 3}>
          <summary>
            {n + 1}. {t.question}
          </summary>
          <p>{t.answer}</p>
          {s.clips[prefix + n] && (
            <audio
              style={{ maxWidth: "100%" }}
              controls
              src={"/api/clip/" + s.clips[prefix + n]}
            />
          )}
          {t.feedback && (
            <>
              <small>{t.model}</small>
              <p>{t.feedback}</p>
            </>
          )}
        </details>
      ))}
      {i < 3 ? (
        <div key={id}>
          <small>
            {i
              ? session.turns[i - 1].generated
                ? "AI follow-up"
                : "Offline follow-up"
              : "Opening question"}
          </small>
          <h3>{question}</h3>
          <label>
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => autoRead(e.target.checked)}
            />{" "}
            Read questions aloud locally
          </label>
          {!recording && (
            <Voice text={question} paid={paid} autoLocal={auto && !answer} />
          )}
          <Recorder
            id={id}
            recordingChanged={setRecording}
            onClip={transcribe}
            locked={!!busy}
          />
          <textarea
            dir="ltr"
            aria-label="Interview answer"
            value={s.draft[id] || ""}
            disabled={!!busy}
            maxLength={3000}
            onChange={(e) => {
              s.draft[id] = e.target.value;
              save();
            }}
          />
          <div className="row">
            {mode !== "off" && (
              <button
                className="primary"
                disabled={!answer || !!busy || recording}
                onClick={() => submit(true)}
              >
                {paid ? "Paid" : "Local"} ·{" "}
                {i === 2 ? "Finish with feedback" : "Ask follow-up"}
              </button>
            )}
            <button
              disabled={!answer || !!busy || recording}
              onClick={() => submit(false)}
            >
              {i === 2 ? "Finish offline" : "Continue offline"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p dir="rtl">
            ارزیابی گفتاری از سه فایل اصلی استفاده می‌کند. پاسخ تایپی در نمرهٔ
            گفتاری وارد نمی‌شود.
          </p>
          <Rate
            kind="speech"
            id={prefix + "summary"}
            clips={[0, 1, 2].map((n) => prefix + n)}
            task={"Short practice conversation. " + history.join(" ")}
          />
          <button
            onClick={() => {
              if (
                confirm(
                  "Start a new interview? This replaces the visible conversation.",
                )
              ) {
                persist({
                  round: session.round + 1,
                  turns: [],
                  initial: opening.split("?")[0] + "?",
                });
                M("");
              }
            }}
          >
            New interview
          </button>
        </>
      )}
      <p role="status">{busy || msg}</p>
      <button disabled={!!busy || recording} onClick={() => start(false)}>
        Close interview
      </button>
    </section>
  );
}
