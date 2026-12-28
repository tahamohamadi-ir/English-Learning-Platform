import type { Word } from "./lexicon";
export const localDay = (now = Date.now()) =>
  new Date(now).toLocaleDateString("sv-SE");
export const when = (card: any) =>
  card.retryAt ?? (card.schedule?.due ? Date.parse(card.schedule.due) : 0);
export function todayWords(s, now = Date.now()) {
  const day = localDay(now),
    log = s.wordDays?.[day] || { added: 0, reviews: 0, again: 0 };
  const limit = s.wordLimit ?? 10;
  return { ...log, limit, remaining: Math.max(0, limit - log.added), day };
}
export function queue(s, all: Word[], now = Date.now()) {
  const stats = todayWords(s, now);
  const known = new Map(all.map((w) => [w.word, w]));
  const cards = Object.keys(s.cards).filter((k) => known.has(k));
  const pending = cards
    .filter((k) => s.cards[k].schedule || s.cards[k].retryAt)
    .sort((a, b) => when(s.cards[a]) - when(s.cards[b]));
  const due = pending.filter((k) => when(s.cards[k]) <= now);
  const next = pending.find((k) => when(s.cards[k]) > now);
  const manual = cards
    .filter((k) => !s.cards[k].schedule && !s.cards[k].retryAt)
    .sort(
      (a, b) =>
        Number(!!known.get(b).personal) - Number(!!known.get(a).personal),
    );
  const fresh = s.savedOnly
    ? []
    : all.filter(
        (w) =>
          !Object.hasOwn(s.cards, w.word) &&
          (w.personal || !w.audit?.local?.hold) &&
          (!s.wordLevel || w.level === s.wordLevel) &&
          (!s.wordTopic || w.topics.includes(s.wordTopic)) &&
          (!s.wordAcademic || w.academic),
      );
  if (s.wordAcademic) fresh.sort((a, b) => Number(!!b.plus) - Number(!!a.plus));
  const key = due[0] || (stats.remaining && (manual[0] || fresh[0]?.word));
  const mastered = cards.filter(
    (k) =>
      s.cards[k].successDays >= 3 &&
      !s.cards[k].retryAt &&
      s.cards[k].schedule?.state === 2,
  ).length;
  return {
    stats,
    word: known.get(key),
    due: due.length,
    next: next && when(s.cards[next]),
    newCount: Math.min(stats.remaining, manual.length + fresh.length),
    mastered,
  };
}
export function applyReview(s, k, card, schedule, score, now = Date.now()) {
  const previous = !!card.schedule;
  const day = localDay(now);
  if (card.lex) {
    s.wordDays ??= {};
    const log = (s.wordDays[day] ??= { added: 0, reviews: 0, again: 0 });
    if (!previous) log.added++;
    log.reviews++;
    if (score === 1) {
      log.again++;
      card.successDays = 0;
    } else if (score >= 3 && card.lastDay !== day)
      card.successDays = (card.successDays || 0) + 1;
    card.lastDay = day;
    card.lastRating = score;
  }
  card.schedule = schedule;
  delete card.retryAt;
  s.cards[k] = card;
}
export async function rateCard(s, k, card, score, api) {
  const old = s.cards[k];
  const snapshot = JSON.stringify(old);
  const schedule = await api("review/" + score, card.schedule || {});
  if (
    !Number.isFinite(Date.parse(schedule?.due)) ||
    JSON.stringify(s.cards[k]) !== snapshot
  )
    throw Error("کارت تغییر کرده یا زمان‌بندی دریافت نشد. دوباره تلاش کن.");
  applyReview(s, k, card, schedule, score);
  return schedule;
}
