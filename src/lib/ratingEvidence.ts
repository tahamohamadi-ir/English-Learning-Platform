export function ratingEvidence(r: any, i: number) {
  if (!r)
    return { teacher: false, indirect: false, tentative: false, used: null };
  const { reference: ref } = teacherReference(r);
  const teacher = ref !== null;
  const indirect = i === 2 && !r.direct;
  const uncertain = !!r.limited || r.review?.confidence === "low" || indirect;
  const disagreement = teacher && Math.abs(ref - r.average) > 0.5;
  const tentative =
    uncertain ||
    disagreement ||
    (!teacher && /qwen3\.5:(4|9)b/i.test(r.model || ""));
  const valid =
    r.marks?.length === 4 &&
    r.marks.every(
      (m) => Number.isInteger(m.band) && m.band >= 1 && m.band <= 9,
    );
  const mean = valid ? r.marks.reduce((sum, m) => sum + m.band, 0) / 4 : null;
  return {
    teacher,
    indirect,
    tentative,
    used: teacher ? ref : uncertain ? null : mean,
  };
}
export function teacherCriterion(r: any, i: number): number | null {
  const n = r?.teacherMarks?.[i];
  return Number.isInteger(n) && n >= 1 && n <= 9 ? n : null;
}

export function teacherReference(r: any) {
  const marks = [0, 1, 2, 3].map((i) => teacherCriterion(r, i));
  const mean = marks.every((x) => x !== null)
    ? marks.reduce((a, b) => a + b, 0) / 4
    : null;
  const n = r?.teacherBand;
  const explicit =
    Number.isFinite(n) && n >= 1 && n <= 9 && Number.isInteger(2 * n);
  return {
    mean,
    explicit,
    reference: explicit ? n : mean,
    conflict: explicit && mean !== null && Math.abs(n - mean) > 0.25,
  };
}

export function estimateRange(r: any) {
  if (!r || (r.kind === "speech" && !r.direct) || !Number.isFinite(r.average))
    return null;
  const { reference: ref } = teacherReference(r);
  if (ref !== null)
    return {
      low: ref,
      high: ref,
      level: "teacher",
      labelEn: "Teacher reference",
      labelFa: "نمرهٔ مرجع مدرس",
    };
  const point = Math.round(r.average * 2) / 2;
  if (r.mode === "local" && r.kind !== "speech") {
    let base: number | null = null;
    let level: "low" | "moderate" = "low";
    if (r.model === "qwen3.5:4b") {
      base = r.kind === "report" ? 1.5 : 2.0;
      level = "low";
    } else if (r.model === "qwen3.5:9b") {
      base = r.kind === "report" ? 1.0 : 1.5;
      level = r.kind === "report" ? "moderate" : "low";
    }
    if (base !== null) {
      const widened = !!(r.limited || r.review?.confidence === "low");
      const halfWidth = base + (widened ? 0.5 : 0);
      const finalLevel = widened ? "low" : level;
      const low = Math.max(1, Math.round((point - halfWidth) * 2) / 2);
      const high = Math.min(9, Math.round((point + halfWidth) * 2) / 2);
      return {
        low,
        high,
        level: finalLevel,
        labelEn:
          finalLevel === "low" ? "Low confidence" : "Low–moderate confidence",
        labelFa:
          finalLevel === "low" ? "اطمینان پایین" : "اطمینان پایین تا متوسط",
      };
    }
  }
  return {
    low: null,
    high: null,
    level: "unmeasured",
    labelEn: "Unmeasured error margin",
    labelFa: "خطای مستقل اندازه‌گیری نشده",
  };
}
