import { ChartReview } from "./ChartReview";
import { MarkerComparison, ComparisonHistory } from "./MarkerComparison";
import { Voice as ReferenceVoice } from "./Voice";
import {
  PauseReview,
  indirectSpeech,
  practiceFocus,
  trendValue,
} from "./PauseReview";
import React, { useState } from "react";
import { providerLabel } from "../lib/providers";
import { estimateRange, ratingEvidence } from "../lib/ratingEvidence";
import { estimate } from "../lib/edition";
import { band } from "../lib/study";
const writing = [
  "Coherence and cohesion",
  "Lexical resource",
  "Grammatical range and accuracy",
];
const speaking = [
  "Fluency and coherence",
  "Lexical resource",
  "Grammatical range and accuracy",
  "Pronunciation",
];
export function sourceKey(s, id, clips) {
  return clips
    ? clips.map((k) => s.clips[k] || "").join("|")
    : s.draft[id] || "";
}
export function latest(s, id, clips?) {
  const source = sourceKey(s, id, clips);
  return s.assessed?.[id]?.find((a) => a.source === source);
}
const inFlight = new Set();
export function Assessment({
  s,
  api,
  save,
  id,
  task,
  kind,
  clips = undefined,
}: any) {
  const [error, E] = useState(""),
    [audio, A] = useState(false),
    [second, allowSecond] = useState(false),
    [selected, S] = useState(0);
  const source = sourceKey(s, id, clips);
  const speech = kind === "speech",
    paid = s.mode === "paid";
  const files = clips?.map((k) => s.clips[k]) || [];
  const all = s.assessed?.[id] || [];
  const current = latest(s, id, clips);
  const report = selected ? all.find((a) => a.time === selected) : current;
  const model = paid
    ? speech && audio
      ? "gpt-audio-1.5"
      : s.paid || "gpt-4.1-mini"
    : s.model;
  const names = speech
    ? speaking
    : [kind === "essay" ? "Task response" : "Task achievement", ...writing];
  const busy = inFlight.has(id);
  const missing = speech ? files.some((f) => !f) : !source.trim();
  const fa = s.day < 31 || !!s.fa;
  const provider = s.provider || "openai";
  const label = providerLabel(provider);
  async function run() {
    if (missing || inFlight.has(id)) return;
    const direct = paid && speech && audio && provider === "openai";
    if (
      paid &&
      !confirm(
        "Paid assessment with " +
          model +
          " (" +
          label +
          "). Send " +
          (speech
            ? direct
              ? "the selected audio recordings, transcripts and acoustic summaries"
              : "only transcripts and acoustic summaries, without recordings"
            : "your writing") +
          " and the task to " +
          label +
          "? API fees apply." +
          (second
            ? " Authorize one additional paid assessment of the same data if flagged?"
            : ""),
      )
    )
      return;
    E("");
    inFlight.add(id);
    save();
    try {
      const result = await api("assess", {
        mode: s.mode,
        provider,
        model,
        kind,
        task,
        answer: speech ? "" : source,
        clips: files,
        fa,
        consent: paid,
        audioConsent: direct,
        reviewConsent: paid && second,
      });
      s.assessed ??= {};
      s.assessed[id] = [
        {
          ...result,
          time: Date.now(),
          source,
          teacherBand: current?.teacherBand,
          teacherMarks: current?.teacherMarks,
        },
        ...(s.assessed[id] || []),
      ].slice(0, 5);
      S(0);
    } catch (e) {
      E(e.message);
    } finally {
      inFlight.delete(id);
      save(true);
    }
  }
  return (
    <div className="rating">
      <div className="eyebrow">
        AI examiner ·{" "}
        {speech ? "Speaking" : kind === "essay" ? "Writing 2" : "Writing 1"}
      </div>
      {kind === "report" && (!id.startsWith("placement-") || current) && (
        <ChartReview task={task} answer={source} />
      )}
      {s.mode === "off" ? (
        <p>Enable a model in Settings for practice scores.</p>
      ) : (
        <>
          {paid && (
            <label>
              <input
                type="checkbox"
                checked={second}
                onChange={(e) => allowSecond(e.target.checked)}
              />{" "}
              Allow one extra paid check if flagged
            </label>
          )}
          {paid && speech && provider === "openai" && (
            <label>
              <input
                type="checkbox"
                checked={audio}
                onChange={(e) => A(e.target.checked)}
              />{" "}
              Include original speech for direct audio assessment
            </label>
          )}
          <button
            type="button"
            disabled={busy || missing || !task}
            onClick={run}
          >
            {busy ? "Assessing…" : current ? "Assess again" : "Assess response"}
          </button>
          <small>
            {paid ? "Paid" : "Local"} · {model}
          </small>
          {missing && (
            <p>
              {speech
                ? files.length > 1
                  ? "Record all three parts to assess the interview."
                  : "Record your answer first."
                : "Write an answer first."}
            </p>
          )}
          {speech && (
            <p dir="rtl">
              ارزیابی محلی از متن، مکث‌ها، تغییرات زیر‌وبمی و نمونه‌های واجی
              استفاده می‌کند. اختلاف با الگوی واژه ممکن است به لهجه یا خطای
              رونویسی مربوط باشد.
            </p>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {all.length > 0 && (
        <select
          aria-label="Rating history"
          value={selected}
          onChange={(e) => S(+e.target.value)}
        >
          <option value={0}>Current response</option>
          {all.map((a) => (
            <option key={a.time} value={a.time}>
              {new Date(a.time).toLocaleString()} · {a.model} · {trendValue(a)}
            </option>
          ))}
        </select>
      )}
      {all.length > 0 && !report && (
        <p>Response changed. Previous results are in history.</p>
      )}
      {report && (() => {
        const range = estimateRange(report);
        return (
        <div className="rated" key={report.time}>
          <details>
            <summary>How reliable is this rating?</summary>
            <p dir="rtl">
              این نمره تخمین تمرینی است. ارجاع به جمله از متن پاسخ می‌آید، اما
              تفسیر مدل ممکن است اشتباه باشد. نتیجه را با نمونهٔ رسمی و نظر مدرس
              مقایسه کن.
            </p>
            {report.calibration && (
              <>
                <p dir="rtl">
                  مدل برای مقایسه از خلاصهٔ نظر مصحح استفاده کرده. نمره‌ها برای
                  کل نمونه‌اند. ترتیب از نزدیک‌ترین نمره است و شباهت پاسخ را
                  تضمین نمی‌کند.
                </p>
                {speech ? (
                  <p dir="rtl">
                    صحت نمرهٔ گفتاری با صدای اصلی این داوطلب‌ها سنجیده نشده است.
                    تلفظ غیرمستقیم را با بازشنوی بررسی کن.
                  </p>
                ) : report.calibration.version === "ielts-examples-1" &&
                  report.mode === "local" &&
                  ["qwen3.5:4b", "qwen3.5:9b"].includes(report.model) ? (
                  <p dir="rtl">
                    روی همین چهار نمونه با بازخورد انگلیسی، میانگین اختلاف مطلق
                    نمرهٔ گرد‌شده و بیشترین اختلاف به‌ترتیب{" "}
                    {report.model === "qwen3.5:4b"
                      ? "۰٫۸۷۵ و ۱٫۵"
                      : "۱٫۱۲۵ و ۲٫۵"}{" "}
                    بود. این آزمایش مستقل نیست.
                  </p>
                ) : (
                  <p dir="rtl">
                    برای این مدل اندازه‌گیری مستقلی از خطای نمره در دسترس نیست.
                  </p>
                )}
                {report.calibration.examples.map((x) => (
                  <p key={x.url}>
                    <a href={x.url} target="_blank" rel="noreferrer">
                      {x.name} · Band {x.band} ↗
                    </a>{" "}
                    {x.note}
                  </p>
                ))}
              </>
            )}
            <a
              target="_blank"
              rel="noreferrer"
              href={
                speech
                  ? "https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf"
                  : "https://cdn.ielts.org/Guides/ielts-writing-band-descriptors.pdf"
              }
            >
              IELTS band descriptors ↗
            </a>
          </details>
          <h3>
            {report.source !== source
              ? "Earlier response"
              : "Practice estimate"}{" "}
            {indirectSpeech(report)
              ? " · Speaking feedback"
              : " · " + Math.round(report.average * 2) / 2 + " / 9"}
          </h3>
          {indirectSpeech(report) && (
            <p dir="rtl">
              مدل به متن و شاخص‌های صوتی دسترسی داشته است. برای نمرهٔ کلی گفتار و
              ارزیابی تلفظ، شنیدن مستقیم صدا لازم است. در بخش Recording مکث‌ها
              را بازشنوی کن.
            </p>
          )}
          <small>
            {report.model} · {report.words} words ·{" "}
            {speech
              ? report.direct
                ? "Direct audio"
                : "Transcript and acoustic indicators"
              : "Task mean " + report.average}{" "}
            · Unofficial
          </small>
          {range && range.low !== null && range.high !== null && range.level !== "teacher" && (
            <p dir="rtl">
              دامنهٔ احتمالی نمره: {range.low} تا {range.high} · {range.labelFa}{" "}
              ({range.labelEn})
            </p>
          )}
          {range?.level === "unmeasured" && (
            <p dir="rtl">
              {range.labelFa} ({range.labelEn})
            </p>
          )}
          {report.calibration?.version === "ielts-examples-1" &&
            !speech &&
            report.model === "qwen3.5:4b" && (
              <p dir="rtl">
                در آزمون ۱۲ پاسخ دست‌نویس با بازخورد انگلیسی فقط دو نمره حداکثر
                نیم نمره با مصحح اختلاف داشتند. میانگین اختلاف مطلق برای تکلیف
                اول ۱٫۲۹ و برای تکلیف دوم ۱٫۹ بود. تشخیص دست‌خط و خواندن تقریبی
                نمودارها هم می‌تواند خطا ایجاد کند. برای تصمیم دربارهٔ آمادگی
                آزمون به این نمره تکیه نکن.{" "}
                <a
                  target="_blank"
                  rel="noreferrer"
                  href="https://cdn.ielts.org/Sample-tests/ielts-academic-writing-sample-tasks-2023.pdf#page=9"
                >
                  نمونه‌های رسمی و نظر مصحح
                </a>
              </p>
            )}
          {report.calibration && !speech && report.model === "qwen3.5:9b" && (
            <p dir="rtl">
              در ارزیابی ۱۲ پاسخ دست‌نویس با بازخورد انگلیسی فقط ۳ پاسخ حداکثر
              نیم نمره با مصحح اختلاف داشتند. میانگین اختلاف مطلق برای تکلیف اول
              ۱٫۰۷ و تکلیف دوم ۱٫۷ بود. تبدیل دست‌خط هم می‌تواند خطا ایجاد کند.
              برای تصمیم‌گیری نظر مدرس را هم بگیر.
            </p>
          )}
          {report.limited && (
            <p dir="rtl">
              {speech
                ? "نمونه کوتاه یا بخشی از مصاحبه است. نتیجه را با آزمون کامل مقایسه نکن."
                : "پاسخ کوتاه‌تر از حداقل " +
                  report.minimum +
                  " کلمه است. شواهد ارزیابی محدود است."}
            </p>
          )}
          {report.source !== source && !speech && (
            <details>
              <summary>Scored text</summary>
              <p>{report.source}</p>
            </details>
          )}
          {report.review && (
            <section dir="rtl">
              <strong>
                اتکاپذیری شواهد ·{" "}
                {
                  { low: "کم", limited: "محدود", standard: "معمولی" }[
                    report.review.confidence
                  ]
                }
              </strong>
              <p>
                این برچسب نشان‌دهندهٔ کیفیت شواهد است و احتمال درست بودن نمره را
                اندازه نمی‌گیرد.
              </p>
              {report.review.flags.map((f) => (
                <p key={f}>
                  {
                    {
                      short: "نمونه کوتاه است یا بخش‌هایی از مصاحبه را ندارد.",
                      indirect: "مدل صدا را مستقیم نشنیده است.",
                      spread:
                        "بین بالاترین و پایین‌ترین معیار دست‌کم سه نمره فاصله است.",
                      narrow:
                        "مدل برای تمام معیارها به یک جمله ارجاع داده است.",
                      quotation: "نقل‌قول تأییدنشده از توضیح پنهان شد.",
                    }[f]
                  }
                </p>
              ))}
              {report.review.status !== "single" && (
                <p>
                  {
                    {
                      close:
                        "نمرات بازبینی نزدیک‌اند. دو ارزیابی با همان مدل انجام شده‌اند.",
                      disagree:
                        "دو ارزیابی اختلاف دارند. پیش از اتکا به نمره، نظر مدرس را بگیر.",
                      unavailable:
                        "بازبینی نتیجهٔ معتبر نداد. فقط نمرهٔ نخست نمایش داده شده.",
                      manual:
                        "برای بازبینی، ارزیابی دوباره را با تأیید هزینه اجرا کن.",
                    }[report.review.status]
                  }
                </p>
              )}
              {report.review.second && (
                <details>
                  <summary>
                    مقایسهٔ معیارها{" "}
                    {!indirectSpeech(report) &&
                      " · میانگین دوم " + report.review.secondMean}
                  </summary>
                  {report.review.second
                    .slice(0, indirectSpeech(report) ? 3 : 4)
                    .map((b, i) => (
                      <p key={i} dir="ltr">
                        {names[i]} · {report.marks[i].band} → {b}
                      </p>
                    ))}
                  <p>
                    نمرهٔ اول در گزارش حفظ شده است. این مقایسه جای نظر مصحح مستقل
                    را نمی‌گیرد.
                  </p>
                </details>
              )}
            </section>
          )}
          {report.marks.map((m, i) => (
            <details key={i} open={i === practiceFocus(report)}>
              <summary>
                {names[i]} ·{" "}
                {i === 3 && indirectSpeech(report) ? "Listen back" : m.band}
              </summary>
              {m.evidence && <blockquote>{m.evidence}</blockquote>}
              <p dir="auto">{m.reason}</p>
              <p dir="auto">{m.improve}</p>
            </details>
          ))}
          <MarkerComparison
            report={report}
            ratings={all}
            names={names}
            save={save}
          />
          <strong>Next exercise</strong>
          <p dir="auto">{report.exercise}</p>
          {report.stats.map((a, i) => (
            <details key={report.time + "-" + i}>
              <summary>
                Recording {i + 1} · {a.seconds}s · {a.wpm} wpm
              </summary>
              <p>{a.transcript}</p>
              <small>
                Pauses ≥1.5s ·{" "}
                {a.pause_count ??
                  (a.pauses.length === 18 ? "18+" : a.pauses.length)}{" "}
                / Pitch P90–P10 · {a.pitch_span} semitones / {a.phones_sampled}{" "}
                phones sampled
              </small>
              {report.source === source && (
                <PauseReview stats={a} clip={files[i]} save={save} />
              )}
              {report.source === source && !!a.replay?.length && (
                <p dir="rtl">
                  این کلمات برای بازشنوی پیشنهاد شده‌اند. تفاوت لهجه، نویز و
                  خطای تبدیل گفتار به متن هم می‌تواند باعث انتخاب آن‌ها شود.
                  صدای خودت را در جمله گوش بده، سپس تلفظ نمونه را مقایسه کن. این
                  انتخاب‌ها نمره را تغییر نمی‌دهند.
                </p>
              )}
              {report.source === source &&
                a.replay?.map((w) => (
                  <div className="wordReplay" key={w.word}>
                    <p>
                      Listen back · <b>{w.word}</b> · {w.at}s
                    </p>
                    <audio
                      preload="none"
                      controls
                      src={
                        "/api/clip/" +
                        files[i] +
                        "#t=" +
                        Math.max(0, w.at - 0.6) +
                        "," +
                        (w.at + 1.5)
                      }
                    />
                    <ReferenceVoice text={w.word} paid={paid} />
                    <div className="row" dir="rtl">
                      {Object.entries({
                        practice: "تمرین بیشتر",
                        clear: "واضح بود",
                        asr: "واژه اشتباه تشخیص داده شد",
                      }).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={w.review === id}
                          className={w.review === id ? "selected" : ""}
                          onClick={() => {
                            if (w.review === id) delete w.review;
                            else w.review = id;
                            w.reviewedAt = Date.now();
                            save(true);
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {w.review === "practice" && (
                      <p dir="rtl">
                        واژه را یک بار به‌تنهایی و دو بار در جملهٔ خودت با سرعت
                        طبیعی بگو. دوباره ضبط کن و وضوح واژه را در هر دو اجرا
                        مقایسه کن.
                      </p>
                    )}
                    {w.review === "asr" && (
                      <p dir="rtl">
                        این مورد را برای قضاوت دربارهٔ تلفظ کنار بگذار. اگر معنی
                        جمله عوض شده، متن ارزیابی را هم با صدای اصلی مقایسه کن.
                      </p>
                    )}
                  </div>
                ))}
            </details>
          ))}
          {all.length > 1 && (
            <p>
              Recent task means ·{" "}
              {all.slice().reverse().map(trendValue).join(" → ")}
            </p>
          )}
          <button
            className="link"
            onClick={() => {
              s.assessed[id] = all.filter((a) => a.time !== report.time);
              S(0);
              save(true);
            }}
          >
            Remove rating
          </button>
        </div>
        );
      })()}
    </div>
  );
}
export function Combined({ s, prefix, talk = prefix, raw = undefined }: any) {
  const a = latest(s, prefix + "w0"),
    b = latest(s, prefix + "w1"),
    c = latest(
      s,
      talk + "interview",
      [0, 1, 2].map((n) => talk + "s" + n),
    );
  const evidence = [a, b, c].map(ratingEvidence);
  const [first, second, spoken] = evidence.map((r) => r.used);
  const w =
    first && second ? Math.round(((first + 2 * second) * 2) / 3) / 2 : null;
  const sp = spoken ? Math.round(spoken * 2) / 2 : null;
  const total = raw
    ? band([estimate(raw[0], 0), estimate(raw[1], 1), w, sp])
    : null;
  return (
    <div className="rating">
      <strong>Practice bands</strong>
      {evidence.some((r) => r.teacher) && (
        <p>
          Teacher scores used for{" "}
          {evidence
            .map((r, i) =>
              r.teacher ? ["Task 1", "Task 2", "Speaking"][i] : "",
            )
            .filter(Boolean)
            .join(", ")}
          .
        </p>
      )}
      {evidence.some((r) => r.tentative) && (
        <p dir="rtl">
          نتیجه تمرینی است. نمرات کم‌اطمینان، نمونه‌های محدود و گفتار بدون بررسی
          مستقیم صدا فقط با نمرهٔ مدرس در جمع وارد می‌شوند. مدل‌های محلی
          آزمایش‌شده در تشخیص سطح ۷ به بالا خطا داشته‌اند.
        </p>
      )}
      {[a, b, c].some((r) => r?.review?.confidence === "low") && (
        <p>
          Low confidence · review flagged responses before relying on these
          bands.
        </p>
      )}
      <p>
        Writing {w || "—"} · Speaking {sp || "—"}{" "}
        {raw && " · Overall " + (total || "—")}
      </p>
      <small>
        Task 2 counts twice. Rate both texts and the three-part interview.
        Independent marks are unchanged.
      </small>
      {c && !c.direct && <p>Pronunciation uses indirect acoustic evidence.</p>}
      {[a, b, c].some((t) => t?.limited) && (
        <p>Limited sample · interpret cautiously.</p>
      )}
    </div>
  );
}

export function reviewWords(all: any[]): string[] {
  const words = new Map<string, string>();
  const ratings = all
    .filter((r) => r.kind === "speech")
    .flatMap((r) => (r.stats || []).flatMap((a) => a.replay || []))
    .filter((w) => w.review && w.word)
    .sort((a, b) => b.reviewedAt - a.reviewedAt);
  for (const w of ratings) if (!words.has(w.word)) words.set(w.word, w.review);
  return [...words].filter(([, r]) => r === "practice").map(([term]) => term);
}
export function RatingTrends({ s }) {
  const all = Object.values<any>(s.assessed || {})
    .flat()
    .sort((a, b) => b.time - a.time);
  if (!all.length) return null;
  const practiceWords = reviewWords(all);
  return (
    <section>
      <h3>AI feedback · recent practice</h3>
      {!!practiceWords.length && (
        <details>
          <summary>Pronunciation practice · {practiceWords.length}</summary>
          <p dir="rtl">
            کلماتی که در بازشنوی برای تمرین بیشتر انتخاب کردی. آخرین نظر ثبت‌شده
            برای هر واژه در تاریخچه اعمال می‌شود.
          </p>
          {practiceWords.map((w) => (
            <details key={w}>
              <summary>{w}</summary>
              <ReferenceVoice text={w} paid={s.mode === "paid"} />
            </details>
          ))}
        </details>
      )}
      <ComparisonHistory assessed={s.assessed} />
      {["report", "essay", "speech"].map((kind, j) => {
        const row = all.filter((a) => a.kind === kind).slice(0, 5);
        if (!row.length) return null;
        const first = row[0];
        const labels =
          j === 2
            ? speaking
            : [j ? "Task response" : "Task achievement", ...writing];
        const weakest = practiceFocus(first);
        return (
          <div key={kind} className="rating">
            <strong>
              {["Writing 1", "Writing 2", "Speaking"][j]} ·{" "}
              {row.map(trendValue).reverse().join(" → ")}
            </strong>
            <p>
              {first.model} · Focus on {labels[weakest]}
            </p>
            <p dir="auto">{first.marks[weakest].improve}</p>
            <p dir="auto">{first.exercise}</p>
          </div>
        );
      })}
      <p>
        Task means include revisions and short samples. Model judgements may
        differ.
      </p>
    </section>
  );
}

export function MockBatch({ s, prefix, task, api, save }) {
  const [status, setStatus] = useState("");
  const [busy, B] = useState(false);
  if (s.mode !== "local") return null;
  const ids = [0, 1, 2].map((n) => prefix + "s" + n);
  const jobs = [
    {
      id: prefix + "w0",
      kind: "report",
      task: s.tasks?.[prefix + "w0"],
      clips: undefined,
    },
    {
      id: prefix + "w1",
      kind: "essay",
      task: s.tasks?.[prefix + "w1"],
      clips: undefined,
    },
    { id: prefix + "interview", kind: "speech", task, clips: ids },
  ].filter(
    (j) =>
      j.task &&
      (j.clips ? j.clips.every((k) => s.clips[k]) : s.draft[j.id]?.trim()) &&
      !latest(s, j.id, j.clips) &&
      !inFlight.has(j.id),
  );
  const run = async () => {
    if (!jobs.length || busy) return;
    B(true);
    const errors = [];
    const selected = s.model;
    for (const [i, j] of jobs.entries()) {
      if (s.mode !== "local") break;
      if (inFlight.has(j.id) || latest(s, j.id, j.clips)) continue;
      setStatus(i + 1 + " / " + jobs.length + " · " + j.kind);
      const source = sourceKey(s, j.id, j.clips);
      inFlight.add(j.id);
      try {
        const result = await api("assess", {
          mode: "local",
          model: selected,
          kind: j.kind,
          task: j.task,
          answer: j.clips ? "" : source,
          clips: j.clips?.map((k) => s.clips[k]) || [],
          fa: s.day < 31 || !!s.fa,
        });
        if (source === sourceKey(s, j.id, j.clips)) {
          s.assessed ??= {};
          s.assessed[j.id] = [
            { ...result, time: Date.now(), source },
            ...(s.assessed[j.id] || []),
          ].slice(0, 5);
        }
      } catch (e) {
        errors.push(j.kind + " · " + e.message);
      } finally {
        inFlight.delete(j.id);
        save(true);
      }
    }
    B(false);
    setStatus(
      errors.join(" / ") || "Scoring complete. Open each task for feedback.",
    );
  };
  return (
    <div>
      {(jobs.length > 0 || busy) && (
        <button disabled={busy} onClick={run}>
          Assess submitted work locally
        </button>
      )}
      <p role="status">{status}</p>
    </div>
  );
}
