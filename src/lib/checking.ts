import { normalize } from "./forms";
import { updateProduction } from "./production";
import { providerLabel } from "./providers";

export const categories = {
  agreement: "تطابق فاعل و فعل",
  tense: "زمان و نمود فعل",
  auxiliary: "فعل کمکی و پرسش",
  order: "ترتیب واژگان",
  articles: "حرف تعریف",
  number: "مفرد، جمع و شمارش",
  preposition: "حرف اضافه",
  wordform: "شکل واژه و فعل",
  vocabulary: "واژگان و ترکیب‌ها",
  spelling: "املا",
  punctuation: "نشانه‌گذاری",
  meaning: "معنی و مفهوم",
  task: "رعایت دستور سؤال",
  reading: "درک متن",
  listening: "شنیداری",
  other: "سایر موارد",
};
export type Prompt = {
  id: string;
  kind:
    | "transform"
    | "gap"
    | "exercise"
    | "reply"
    | "workshop"
    | "writing"
    | "fixed";
  task: string;
  reference: string;
  rule: string;
  topic: string;
  accept?: string[];
  trap?: { answer: string; category: string };
  lesson?: number;
  grammarId?: string;
  quiz?: string;
  source?: string;
  skill?: number;
  word?: string;
  wordMode?: string;
  examples?: string[];
};
export function localCheck(spec: Prompt, answer: string) {
  const simplified = normalize(answer);
  const hit = (spec.accept || [])
    .concat(spec.reference)
    .some((a) => a && normalize(a) === simplified);
  const common = { model: "Answer key", fragment: "", tip: spec.rule };
  if (hit && spec.kind !== "reply" && spec.kind !== "writing")
    return {
      ...common,
      verdict: "correct",
      why: "پاسخت با یکی از صورت‌های درست تمرین مطابقت دارد.",
      correction: "",
      category: "none",
    };
  const failure = (category, why) => ({
    ...common,
    category,
    why,
    fragment: answer,
    correction: spec.reference,
    verdict: "wrong",
  });
  if (spec.trap && simplified === normalize(spec.trap.answer))
    return failure(spec.trap.category, spec.rule);
  const root = spec.task.match(/\(([a-z]+)\)\s*$/i)?.[1]?.toLowerCase();
  if (
    spec.kind === "gap" &&
    root &&
    /(ch|sh|ss|x|z)$/.test(root) &&
    spec.accept?.includes(root + "es") &&
    [root + "s", root, root + "es'"].includes(simplified)
  )
    return failure(
      "number",
      "در این جمله به جمع نیاز داری. برای جمع بستن " +
        root +
        " پسوند es را اضافه کن تا " +
        root +
        "es ساخته شود.",
    );
  if (
    spec.kind === "transform" &&
    /^(yes|no),? (they|we|you|i) does(n't| not)?$/i.test(simplified) &&
    /\bdo(n't| not)?\./i.test(spec.reference)
  )
    return failure(
      "agreement",
      "با they، we، you و I در حال ساده از do یا don’t استفاده کن. does برای سوم شخص مفرد است.",
    );
  if (
    spec.kind === "transform" &&
    /^(does|did) /.test(simplified) &&
    normalize(spec.reference).startsWith(simplified.split(" ")[0] + " ")
  ) {
    const words = normalize(spec.reference).split(" ");
    const pos = words[1] === "the" ? 3 : 2;
    const submitted = simplified.split(" ");
    if (
      words.length === submitted.length &&
      words.every((w, i) => i === pos || w === submitted[i]) &&
      submitted[pos] !== words[pos] &&
      [
        words[pos] + "s",
        words[pos] + "es",
        words[pos] + "d",
        words[pos] + "ed",
      ].includes(submitted[pos])
    )
      return {
        ...failure(
          "auxiliary",
          "زمان و شخص را فعل کمکی نشان می‌دهد. بعد از فاعل، فعل اصلی را بدون پسوند به صورت " +
            words[pos] +
            " بیاور.",
        ),
        fragment: submitted[pos],
      };
  }
  if (spec.kind === "fixed") return failure("task", spec.rule);
  return null;
}

export function storeResult(
  s: any,
  spec: Prompt,
  answer: string,
  result: any,
  now = Date.now(),
) {
  if (!["correct", "wrong"].includes(result.verdict)) return;
  const id = spec.id;
  const previous = s.checked?.[id];
  const same =
    previous?.answer === answer &&
    previous.verdict === result.verdict &&
    previous.category === result.category;
  const ok = result.verdict === "correct";
  s.checked ??= {};
  s.checked[id] = { ...result, answer, at: now };
  if (spec.word && id === "lex:" + spec.word)
    s.checked[id].production = updateProduction(previous?.production,answer,
      [spec.reference,...(spec.examples || [])],ok,now);
  s.correctionLog ??= [];
  if (ok) {
    for (const entry of s.correctionLog)
      if (entry.spec.id === id && !entry.fixed) {
        entry.fixed = now;
        entry.fixedAnswer = answer;
      }
  } else if (!same) {
    s.correctionLog.push({
      spec: { ...spec },
      answer,
      ...result,
      at: now,
      day: s.day,
    });
  }
  if (spec.grammarId) {
    s.grammar ??= {};
    const old = s.grammar[spec.grammarId];
    s.grammar[spec.grammarId] = {
      passed: ok,
      tries: (old?.tries || 0) + Number(!same),
      last: ok ? "yes" : "no",
    };
  }
}
export function groups(s) {
  const by = new Map<string, any>();
  for (const entry of s.correctionLog || []) {
    const key = entry.category;
    if (!by.has(key)) by.set(key, { key, total: 0, open: new Set(), list: [] });
    const g = by.get(key);
    g.total++;
    g.list.push(entry);
    if (!entry.fixed) g.open.add(entry.spec.id);
  }
  return [...by.values()].sort(
    (a, b) => b.open.size - a.open.size || b.total - a.total,
  );
}
export async function evaluate(
  s,
  spec: Prompt,
  answer: string,
  ask = window.confirm.bind(window),
  send = fetch,
) {
  const auto = localCheck(spec, answer);
  if (auto) return auto;
  if (s.mode === "off")
    return {
      verdict: "uncertain",
      why: "این پاسخ با نمونه متفاوت است. برای بررسی معنی مدل را در تنظیمات فعال کن یا با نمونه مقایسه کن.",
    };
  const paid = s.mode === "paid";
  const provider = s.provider || "openai";
  const label = providerLabel(provider);
  const model = paid ? s.paid || "gpt-4.1-mini" : s.model;
  if (
    paid &&
    !ask(
      "ارسال پاسخ، صورت سؤال، نمونه و راهنمای همین تمرین به " +
        label +
        " با مدل " +
        model +
        " هزینه دارد. ارسال شود؟",
    )
  )
    return null;
  const { task, kind, reference, rule } = spec;
  const response = await send("/api/correct", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      task,
      kind,
      reference,
      rule,
      answer,
      mode: s.mode,
      provider,
      model,
      consent: paid,
    }),
  });
  const result = await response.json();
  if (!response.ok)
    throw Error(
      typeof result.detail === "string"
        ? result.detail
        : "متن یا پاسخ خارج از محدودهٔ مجاز است.",
    );
  return result;
}
