import raw from "../../data/confusable.txt?raw";
import { storeResult } from "./checking";
export const groups = {
  academic: "زبان دانشگاهی",
  data: "آمار و نمودار",
  grammar: "واژه‌های دستوری",
  usage: "کاربرد روزمره",
};
export const pairs = raw
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const [group, a, b, why, ...examples] = line.split("|");
    return { group, a, b, why, examples, key: a + "-" + b };
  });
export const items = pairs.flatMap((pair) =>
  pair.examples.map((task, i) => {
    const word = i < 2 ? pair.a : pair.b;
    const full = task
      .replace("___", word)
      .replace(/^./, (c) => c.toUpperCase());
    return { pair, task, word, full, id: "contrast:" + pair.key + ":" + i };
  }),
);
export function due(s, q, now = Date.now()) {
  return (s.checked?.[q.id]?.next ?? 0) <= now;
}
export function queue(s, filter = "", now = Date.now()) {
  const history = s.checked || {};
  return items
    .filter(
      (q) =>
        (!filter || [q.pair.group, q.pair.key].includes(filter)) &&
        due(s, q, now),
    )
    .map((q) => ({ q, t: history[q.id]?.next ?? Infinity, r: Math.random() }))
    .sort((a, b) => a.t - b.t || a.r - b.r)
    .map((x) => x.q);
}
export function grade(s, q, answer, now = Date.now()) {
  const ok = answer.trim().toLowerCase() === q.word;
  const prev = s.checked?.[q.id];
  const stage = ok
    ? Math.min(6, (prev?.stage || 0) + Number(due(s, q, now)))
    : 0;
  const next =
    ok && prev && !due(s, q, now)
      ? prev.next
      : now + 60000 * [10, 1440, 4320, 10080, 20160, 43200, 86400][stage];
  const why = q.pair.why;
  storeResult(
    s,
    {
      id: q.id,
      kind: "fixed",
      task: q.task,
      reference: q.word,
      topic: q.pair.a + " / " + q.pair.b,
      rule: why,
    },
    answer.trim(),
    {
      verdict: ok ? "correct" : "wrong",
      category: ok ? "none" : "vocabulary",
      correction: q.full,
      why,
      model: "contrast",
      firstAt: prev?.firstAt ?? prev?.at ?? now,
      stage,
      next,
    },
    now,
  );
  return ok;
}

// Count first encounters on the device's calendar day, including free practice.
export function contrastPlan(s, now = Date.now()) {
  const history = s.checked || {};
  const date = new Date(now);
  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const fresh = [],
    reviews = [],
    weak = new Set(),
    seenPairs = new Set();
  let introduced = 0,
    next = Infinity;
  for (const q of items) {
    const h = history[q.id];
    if (!h) {
      fresh.push(q);
      continue;
    }
    if ((h.firstAt ?? h.at) >= start) introduced++;
    if (h.stage === 0) weak.add(q.pair.key);
    if (due(s, q, now)) reviews.push(q);
    else next = Math.min(next, h.next);
  }
  reviews.sort(
    (a, b) =>
      Number(history[b.id].stage === 0) - Number(history[a.id].stage === 0) ||
      history[a.id].next - history[b.id].next,
  );
  for (const q of reviews) seenPairs.add(q.pair.key);
  const list = reviews.slice(0, 10);
  const limit = Math.min(10, list.length + Math.max(0, 5 - introduced));
  // Rotate examples so fresh sessions do not always start with the first answer.
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
  );
  const rank = (q) => (items.indexOf(q) * 37 + day * 19) % items.length;
  fresh.sort(
    (a, b) =>
      Number(weak.has(b.pair.key)) - Number(weak.has(a.pair.key)) ||
      rank(a) - rank(b),
  );
  for (const q of fresh) {
    if (list.length >= limit) break;
    if (seenPairs.has(q.pair.key)) continue;
    list.push(q);
    seenPairs.add(q.pair.key);
  }
  return {
    list,
    reviewCount: reviews.length,
    newCount: list.length - Math.min(10, reviews.length),
    introduced,
    next,
  };
}
