import { introductions } from "./introductions";
import { cases } from "./cases";
// Original teaching cases. Fields describe different studies, never real research claims.
const rows = [
  "Shade at the school gate|pupils|heat|trees|six|May|playground|thermometers|temperature|fell|rainfall|indoor",
  "Night buses and shift work|nurses|delays|buses|four|June|hospital|diaries|punctuality|improved|roadworks|rural",
  "Opening the archives|students|access|scanners|eight|April|library|logs|attendance|rose|examinations|online",
  "Restoring a wetland|ecologists|erosion|reeds|three|March|estuary|cameras|erosion|declined|storms|upstream",
  "Quiet hours|readers|noise|partitions|nine|January|library|meters|noise|fell|construction|outdoor",
  "The last mile|couriers|congestion|bicycles|seven|October|depot|trackers|speed|increased|traffic|suburban",
  "Community gardens|residents|isolation|allotments|five|February|park|interviews|participation|grew|festivals|private",
  "Cooling the market|traders|spoilage|awnings|eight|July|market|receipts|waste|decreased|prices|wholesale",
  "Listening to rivers|volunteers|pollution|filters|three|May|bridge|sensors|turbidity|declined|rainfall|coastal",
  "The reading break|teachers|distraction|books|five|September|school|questionnaires|concentration|improved|holidays|secondary",
  "Beyond the tourist trail|guides|crowding|signs|eleven|August|museum|counters|congestion|fell|weather|evening",
  "Rethinking lunch|chefs|waste|scales|four|November|canteen|records|waste|fell|attendance|weekend",
  "Repair stations|cyclists|breakdowns|tools|six|March|station|surveys|confidence|rose|training|remote",
  "Window gardens|tenants|heat|planters|ten|June|tower|probes|temperature|dropped|wind|basement",
  "Teaching through play|tutors|anxiety|games|four|April|college|interviews|confidence|increased|exams|online",
  "Light after dark|walkers|visibility|lamps|seven|December|promenade|surveys|visibility|improved|fog|residential",
  "Water on demand|farmers|shortages|tanks|nine|April|valley|meters|consumption|dropped|drought|urban",
  "Borrowing equipment|artists|cost|lockers|five|November|studio|invoices|expenditure|declined|inflation|commercial",
  "Learning outdoors|children|inactivity|benches|four|May|garden|observations|activity|rose|sunshine|winter",
  "Making music together|musicians|isolation|workshops|eight|July|theatre|diaries|collaboration|grew|tourism|professional",
  "Packaging returns|shoppers|litter|bins|twelve|March|mall|photographs|litter|fell|sales|rural",
  "The repaired pier|fishers|access|ramps|six|August|harbour|logs|attendance|rose|tides|industrial",
  "A cleaner commute|commuters|pollution|trams|ten|September|terminal|monitors|pollution|decreased|wind|rural",
  "Saving electricity|engineers|demand|timers|nine|March|factory|meters|demand|fell|output|domestic",
];
export function passage(i: number) {
  const [
    title,
    people,
    issue,
    action,
    weeks,
    month,
    site,
    method,
    metric,
    result,
    confound,
    excluded,
  ] = rows[i % rows.length].split("|");
  const paragraphs = [
    "When local " +
      people +
      " were asked to identify a problem, " +
      issue +
      " emerged as a priority. The team initially considered a permanent change. Instead, it introduced " +
      action +
      " on a trial basis. The aim was to learn whether a larger investment could be justified.",
    "Fieldwork began in " +
      month +
      " and continued for " +
      weeks +
      " weeks. The main site was the " +
      site +
      ". Researchers used " +
      method +
      " to compare conditions before and after the change. To avoid selecting only favourable results, they agreed in advance which observations would count.",
    "The report concluded that " +
      metric +
      " " +
      result +
      ". Yet " +
      confound +
      " also varied over the study period. Without an equivalent untreated site, the contribution of the intervention could not be isolated. Some residents nevertheless took the figures as proof of its success.",
    "The authors called for a second trial with a comparison group. Their sample did not cover " +
      excluded +
      " settings, so they warned against extending the findings to every context. They also recommended publishing the original observations so that independent teams could challenge the analysis.",
  ];
  const q: [string, string, number][] = [
    ["Who identified the priority?", people, 0],
    ["What was introduced?", action, 0],
    ["Starting month", month, 1],
    ["Duration in weeks (word)", weeks, 1],
    ["Main location", site, 1],
    ["Evidence was collected using …", method, 1],
    ["Which additional factor varied?", confound, 2],
    ["Which settings were excluded?", excluded, 3],
    ["T/F/NG · The first change was permanent.", "False", 0],
    ["T/F/NG · The study was funded by a university.", "Not Given", 0],
    ["T/F/NG · Selection rules were set before analysis.", "True", 1],
    ["T/F/NG · An untreated comparison site was used.", "False", 2],
    ["T/F/NG · The team proposed releasing its data.", "True", 3],
    ["T/F/NG · All participants supported a second trial.", "Not Given", 3],
  ];
  if (i < 12) {
    const [intro, detail, ...extra] = cases[i];
    paragraphs.splice(0, 4, ...introductions[i]);
    paragraphs[0] += " " + intro;
    paragraphs[1] += " " + detail;
    const take = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].filter(
      (n) => ![i % 4, 4 + (i % 4), 8 + (i % 3), 11 + (i % 3)].includes(n),
    );
    const bank = take.map((n) => q[n]);
    if (i % 3 !== 2) bank.splice(1, 1);
    const specific = extra.map((str, n): [string, string, number] => {
      let [p, a] = str.split("|");
      return [
        p,
        a,
        n === 0 ||
        (n === 1 && [4, 9, 10].includes(i)) ||
        (n === 3 && [1, 8].includes(i))
          ? 0
          : 1,
      ];
    });
    return {
      title,
      paragraphs,
      q: [...bank.slice(0, 2), ...specific, ...bank.slice(2)],
    };
  }
  return {
    title,
    paragraphs,
    q: q.slice(i % 3 === 2 ? 0 : i % 2, i % 3 === 2 ? 14 : 13 + (i % 2)),
  };
}
