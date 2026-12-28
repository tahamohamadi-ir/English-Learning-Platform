export type Row = {
  name: string;
  labels: string[];
  values: number[];
  timeline: boolean;
};
export function chartRows(task: string): Row[] {
  if (!task) return [];
  const row = (
    name: string,
    labels: string[],
    values: number[],
    timeline = true,
  ) => ({ name, labels, values, timeline });
  const nums = (s: string) =>
    s.split(/[,/]/).map((x) => Number(x.replace("%", "").trim()));
  const survey = task.match(
    /Compare key features\. ([\d, ]+) percent \(2010, 2015, 2020, 2025\)/,
  );
  if (survey && nums(survey[1]).length === 4)
    return [row("Survey", ["2010", "2015", "2020", "2025"], nums(survey[1]))];
  const ages = task.match(
    /2010 and 2025 percentages: ([\d, ]+) versus ([\d, ]+)/,
  );
  if (ages && [ages[1], ages[2]].every((x) => nums(x).length === 4))
    return ["18–24", "25–39", "40–59", "60+"].map((name, i) =>
      row(name, ["2010", "2025"], [nums(ages[1])[i], nums(ages[2])[i]]),
    );
  const urban = task.match(/Urban: ([\d%, ]+)\. Rural: ([\d%, ]+)\./);
  if (urban)
    return ["Urban", "Rural"].map((name, i) =>
      row(name, ["2010", "2015", "2020"], nums(urban[i + 1])),
    );
  const line = task.match(/public transport in two cities.*?(\{"years":.*\})$/);
  if (line) {
    try {
      const { years, series } = JSON.parse(line[1]);
      if (
        years.length === 5 &&
        series.length === 2 &&
        series.every((x) => x.length === 5 && x.every(Number.isFinite))
      )
        return series.map((values, i) =>
          row(i ? "City B" : "City A", years.map(String), values),
        );
    } catch {
      return [];
    }
  }
  const pie = task.match(
    /Roads\/Rail\/Cycling in Westport ([\d/]+)%, Eastport ([\d/]+)%/,
  );
  if (pie)
    return ["Westport", "Eastport"].map((name, i) =>
      row(name, ["Roads", "Rail", "Cycling"], nums(pie[i + 1]), false),
    );
  const campus = task.match(/2010\/15\/20 enrolment [\d/]+, campus ([\d/]+)%/);
  if (campus) return [row("Campus", ["2010", "2015", "2020"], nums(campus[1]))];
  return [];
}
export function change(start: number, end: number) {
  return {
    points: Number((end - start).toFixed(2)),
    relative:
      start === 0 ? null : Number(((100 * (end - start)) / start).toFixed(1)),
  };
}
export function checkChart(rows: Row[], answer: string) {
  const findings: { quote: string; note: string }[] = [];
  if (!rows.length) return findings;
  for (const sentence of answer.split(/(?<=[.!?])\s+|\n/)) {
    const named = rows.filter((r) =>
      new RegExp(
        "(?<![a-z0-9])" +
          r.name.replace("+", "[+]").replace("–", "[–-]") +
          "(?![a-z0-9])",
        "i",
      ).test(sentence),
    );
    const candidates = named.length === 1 ? named : rows;
    for (const m of sentence.matchAll(
      /\b(rose|increased|grew|climbed|fell|decreased|declined|dropped) from (\d+(?:\.\d+)?)\s*%(?: in (\d{4}))? to (\d+(?:\.\d+)?)\s*%(?: in (\d{4}))?/gi,
    )) {
      if (!rows[0].timeline) {
        findings.push({
          quote: m[0],
          note: "این نمودار دو شهر را در یک سال مقایسه می‌کند. به جای فعل تغییر در زمان، سهم هر شهر را با ساختار compared with مقایسه کن.",
        });
        continue;
      }
      const [, verb, a, y1, b, y2] = m;
      const { points, relative } = change(+a, +b);
      const up = /^(rose|increased|grew|climbed)$/i.test(verb);
      if (points === 0 || up !== points > 0)
        findings.push({
          quote: m[0],
          note:
            points === 0
              ? "دو مقدار برابرند. برای این دو نقطه از remained unchanged استفاده کن."
              : points > 0
                ? "عدد دوم بزرگ‌تر است. از rose یا increased استفاده کن."
                : "عدد دوم کوچک‌تر است. از fell یا decreased استفاده کن.",
        });
      findings.push({
        quote: m[0],
        note:
          "تغییر برحسب واحد درصد (percentage points) برابر " +
          points.toLocaleString("fa-IR") +
          " است. " +
          (relative === null
            ? "با مقدار آغازین صفر، درصد تغییر نسبی تعریف نمی‌شود."
            : "تغییر نسبی نسبت به مقدار اول " +
              relative.toLocaleString("fa-IR") +
              "٪ است."),
      });
      if (y1 && y2 && candidates.length === 1 && candidates[0].timeline) {
        const r = candidates[0],
          i = r.labels.indexOf(y1),
          j = r.labels.indexOf(y2);
        if (i >= 0 && j >= 0 && (r.values[i] !== +a || r.values[j] !== +b))
          findings.push({
            quote: m[0],
            note:
              "مقادیر دقیق " +
              r.name +
              " برای این دو سال به‌ترتیب " +
              r.values[i] +
              "٪ و " +
              r.values[j] +
              "٪ هستند. اگر عدد را گرد کرده‌ای، آن را با approximately مشخص کن.",
          });
      }
    }
  }
  return findings;
}
