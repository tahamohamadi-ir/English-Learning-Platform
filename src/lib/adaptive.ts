import { categories, storeResult } from "./checking";
import { difficulty, canonical } from "./quality";
import { topics } from "./study";

export const dayMs = 86400000;
export const intervals = [1, 3, 7, 14, 30];
export const today = (now: number) => new Date(now).toLocaleDateString("sv-SE");
export function focusList(s: any, now = Date.now()) {
  const sources = new Map<string, any>();
  for (const e of s.correctionLog || []) {
    if (e.spec.focus) continue;
    const cat = Object.hasOwn(categories, e.category) ? e.category : "other";
    const key =
      cat +
      ":" +
      (e.spec.grammarId?.startsWith("form:")
        ? e.spec.topic
        : e.spec.grammarId || (e.spec.quiz ? e.spec.topic : ""));
    const old = sources.get(key);
    sources.set(key, {
      key,
      cat,
      topic: e.spec.topic,
      example: e.spec.task,
      correction: e.correction || e.spec.reference,
      at: e.at,
      total: (old?.total || 0) + 1,
      open: (old?.open || 0) + Number(!e.fixed),
    });
  }
  const mock = [
    ...Object.values<any>(s.mocks || {}),
    ...Object.values<any>(s.mockArchive || {}).flat(),
  ]
    .filter((m) => m.part === 4)
    .sort((a, b) => b.finished - a.finished)[0];
  if (mock)
    [0, 1, 2, 3].forEach((i) => {
      const v = mock.scores?.[i];
      const raw = i < 2 ? mock.raw?.[i] : null;
      const useRaw = Number.isInteger(raw) && raw >= 0 && raw <= 40;
      if (useRaw ? raw >= 30 : !(v > 0 && v < 7)) return;
      const cat = ["listening", "reading", "task", "vocabulary"][i];
      const key = cat + ":mock";
      sources.set(key, {
        key,
        cat,
        topic:
          [
            "Listening",
            "Academic reading",
            "Writing task response",
            "Speaking vocabulary",
          ][i] +
          " · " +
          (useRaw ? raw + "/40" : v),
        example: [
          "Identify a corrected detail",
          "Infer the writer's view",
          "Identify the most relevant thesis statement",
          "Select a natural spoken collocation",
        ][i],
        correction: "",
        at: mock.finished || 0,
        total: 1,
        open: useRaw ? (30 - raw) / 4 : 7 - v,
      });
    });
  const reports = Object.values<any>(s.assessed || {})
    .flat()
    .sort((a, b) => b.time - a.time);
  for (const kind of ["report", "essay", "speech"]) {
    const report = reports.find((r) => r.kind === kind);
    const weak = report?.marks
      ?.map((m, index) => ({ ...m, index }))
      .filter(
        (m) => m.band > 0 && m.band < 7 && (kind !== "speech" || m.index !== 3),
      )
      .sort((a, b) => a.band - b.band)[0];
    if (!weak) continue;
    const cat = (
      kind === "speech"
        ? ["meaning", "vocabulary", "wordform"]
        : ["task", "order", "vocabulary", "wordform"]
    )[weak.index];
    if (!cat) continue;
    const key = cat + ":rating:" + kind;
    sources.set(key, {
      key,
      cat,
      topic:
        (kind === "speech"
          ? "Speaking"
          : kind === "essay"
            ? "Writing 2"
            : "Writing 1") +
        " · " +
        weak.band,
      example: weak.improve || cat,
      correction: "",
      at: report.time,
      total: 1,
      open: 7 - weak.band,
    });
  }
  for (const [key, record] of Object.entries<any>(s.training || {}))
    if (!sources.has(key) && record.source) sources.set(key, record.source);
  return [...sources.values()]
    .map((source) => {
      const r = s.training?.[source.key];
      const reset = !r || source.at > r.last;
      const due = reset ? source.at : r.due;
      const level = reset ? 0 : r.level;
      const priority =
        Math.min(14, (now - due) / dayMs) +
        Math.min(5, source.open) * 2 +
        Math.min(6, source.total) +
        5 -
        level;
      return {
        ...source,
        source,
        level,
        ...difficulty({ ...source, level }, mock),
        due,
        priority,
        ready: due <= now,
        seen: r?.seen || [],
        tries: r?.tries || 0,
        correct: r?.correct || 0,
      };
    })
    .sort(
      (a, b) =>
        Number(b.ready) - Number(a.ready) ||
        (a.ready ? b.priority - a.priority : a.due - b.due),
    );
}

export function dailyPlan(plan: any[][], list: any[]) {
  const due = list.filter((f) => f.ready);
  if (!due.length || plan.some(([p]) => p === "exam")) return plan;
  const minutes = Math.min(10, 5 * due.length);
  const out = plan.map((row) => [...row]);
  const recall = out.find(([p]) => p === "review"),
    practice = out.find(([p]) => p === "practice");
  if (!recall || !practice) return plan;
  recall[1] = "Targeted recall · " + categories[due[0].cat];
  recall[2] += minutes;
  practice[2] -= minutes;
  const target = due[0].topic?.startsWith("Speaking")
    ? "speaking"
    : due[0].topic?.startsWith("Writing")
      ? "writing"
      : (
          {
            reading: "reading",
            listening: "listening",
            vocabulary: "vocabulary",
            meaning: "reading",
            task: "writing",
          } as any
        )[due[0].cat] || "grammar";
  const i = out.findIndex(([p]) => p === target);
  if (i > 1) out.splice(1, 0, ...out.splice(i, 1));
  return out;
}

export function payload(f, mode, model, provider = "openai") {
  const style = ["reading", "listening"].includes(f.cat)
    ? f.cat
    : ["gap", "revision", "transfer"][f.tries % 3];
  return {
    mode,
    provider,
    model,
    consent: mode === "paid",
    style,
    level: f.level,
    target: f.target || 5,
    category: f.cat,
    topic: String(f.topic || "").slice(0, 140),
    example: String(f.example || "").slice(0, 400),
    correction: String(f.correction || "").slice(0, 300),
    theme: topics[(f.tries * 7 + f.key.length) % topics.length],
    avoid: f.seen.slice(-6),
  };
}

export function markTraining(
  s,
  item,
  answer,
  now = Date.now(),
  evaluation?: any,
) {
  if (
    item.result ||
    (evaluation
      ? !["correct", "wrong"].includes(evaluation.verdict)
      : !item.options.includes(answer)) ||
    s.dailyDrill !== item
  )
    return;
  const f = focusList(s, now).find((x) => x.key === item.key);
  if (!f) return;
  const ok = evaluation
    ? evaluation.verdict === "correct"
    : answer === item.answer;
  const valid =
    f.ready &&
    item.sourceAt === f.at &&
    !f.seen.some((q) => canonical(q) === canonical(item.question)) &&
    !item.preview;
  const level = valid ? (ok ? Math.min(5, f.level + 1) : 0) : f.level;
  const due = valid
    ? now + (ok ? intervals[level - 1] * dayMs : 600000)
    : f.due;
  s.training ??= {};
  s.training[f.key] = {
    source: f.source,
    level,
    due,
    last: now,
    tries: f.tries + 1,
    correct: f.correct + Number(ok),
    seen: [...f.seen, item.question],
  };
  item.result = { ok, answer, due, level, valid, at: now, evaluation };
  const spec = {
    kind: "fixed" as const,
    id: "training:" + f.key + ":" + f.tries,
    topic: f.topic,
    task: [item.context, item.question].filter(Boolean).join(" "),
    reference: item.answer,
    rule: item.why,
    focus: f.key,
    choices: item.options,
  };
  if (!ok)
    storeResult(
      s,
      spec,
      answer,
      {
        verdict: "wrong",
        category: f.cat,
        why: evaluation?.why || item.why,
        correction: evaluation?.correction || item.answer,
        model: item.model,
      },
      now,
    );
  s.trainingHistory ??= [];
  s.trainingHistory.push({
    key: f.key,
    day: today(now),
    question: item.question,
    target: item.target || f.target,
    model: item.model,
    ...item.result,
  });
  return item.result;
}

export function makeItem(f, data, model) {
  const options = [
    data.answer,
    data.wrong1,
    data.wrong2,
    ...(data.wrong3 ? [data.wrong3] : []),
  ];
  for (let i = options.length - 1; i >= 1; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    ...data,
    target: f.target,
    canType:
      (data.question.includes("___") && !data.answer.includes(" ")) ||
      ["listening", "reading"].includes(f.cat),
    recall: f.level >= 2,
    preview: !f.ready,
    key: f.key,
    topic: f.topic,
    cat: f.cat,
    sourceAt: f.at,
    model,
    options,
  };
}
