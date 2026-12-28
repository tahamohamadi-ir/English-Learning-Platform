const canonical = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const intervals = [0, 1, 3, 7, 14, 30, 60];
export function updateProduction(
  old: any,
  answer: string,
  examples: string[],
  ok: boolean,
  now: number,
) {
  const key = canonical(answer);
  const seen: string[] = old?.seen || [];
  if (!ok) return { seen, stage: 0, failed: true, due: now + 600000 };
  if (!key || examples.some((x) => canonical(x) === key) || seen.includes(key))
    return { ...old, duplicate: true };
  const stage = Math.min(
    6,
    (old?.stage || 0) + Number(!old?.stage || now >= old.due),
  );
  const due =
    stage === old?.stage && now < old.due
      ? old.due
      : now + intervals[stage] * 86400000;
  return { seen: [...seen, key].slice(-12), stage, due, failed: false };
}
export function productionQueue(s: any, words: any[], now = Date.now()) {
  const active = [],
    pending = [],
    due = [];
  for (const w of words) {
    if (!w.personal && w.audit?.local?.hold) continue;
    const p = s.checked?.["lex:" + w.word]?.production;
    if (p?.stage) active.push(w);
    else if (s.wordStats?.[w.word]?.meaning || p?.failed) pending.push(w);
    else continue;
    if (!(p?.due > now)) due.push(w);
  }
  const priority = (w) =>
    s.checked?.["lex:" + w.word]?.production?.due ?? Infinity;
  due.sort((a, b) => priority(a) - priority(b));
  return { active, pending, due };
}
