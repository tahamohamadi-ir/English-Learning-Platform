import { papers } from "./papers";
import { examAnswer } from "./examAnswers";
import updatedChoices from "../../data/readingChoices.txt?raw";
import { bank } from "./listenBank";

export const readingV2: any[] = structuredClone(papers),
  listeningV2: any[] = structuredClone(bank);
const letters = "ABCDEFGHIJ";
function block(
  set,
  start,
  type,
  rows,
  choices = "",
  visual = "",
  instruction = "",
) {
  const options = choices ? choices.split("|") : [];
  const labels =
    type === "Matching headings"
      ? ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"]
      : letters.split("");
  const list = options.map((o, i) =>
    o === labels[i] ? o : labels[i] + ". " + o,
  );
  const limit =
    instruction || (choices ? "Choose the correct option." : "ONE WORD ONLY");
  rows.forEach(([prompt, key, source], n) => {
    const item = set.items[start + n];
    Object.assign(item, {
      kind: type,
      prompt,
      key: key || item.key,
      source: source ?? item.source,
      options: list,
      labels: labels.slice(0, list.length),
      limit,
      visual,
      first: n === 0,
    });
  });
}
function pair(set, start, prompt, options, keys, sources = [] as number[]) {
  const size = keys.length === 3 ? "THREE" : "TWO";
  block(
    set,
    start,
    "Multiple choice · " + size,
    keys.split("").map((key, i) => [prompt, key, sources[i]]),
    options,
    "",
    "Choose " + size + " different letters in any order. One mark each.",
  );
  const evidence = set.items
    .slice(start, start + keys.length)
    .map(({ source, quote, at }) => ({ source, quote, at }));
  for (let i = 0; i < keys.length; i++)
    Object.assign(set.items[start + i], { pair: keys, offset: i, evidence });
}
function headings(s, choices, keys) {
  block(
    s,
    0,
    "Matching headings",
    keys
      .split("")
      .map((k, i) => [
        "Paragraph " + letters[i],
        ["i", "ii", "iii", "iv", "v", "vi"][+k - 1],
        i,
      ]),
    choices,
    "",
    "Choose a heading for each paragraph. Use each heading once.",
  );
}
function words(s, start, type, rows, visual = "") {
  block(s, start, type, rows, "", visual, "ONE WORD ONLY from the passage");
}
const r = readingV2,
  l = listeningV2;
words(
  r[0],
  0,
  "Diagram labels",
  [
    ["1 · Earlier weather station near the ___", "roof", 0],
    ["2 · Surface under the waiting child", "paving", 0],
    ["3 · Instruments at child height", "thermometers", 1],
  ],
  "school",
);
words(r[0], 3, "Note completion", [
  ["Frequency of shadow mapping · every ___", "hour", 1],
  ["Trees portable thanks to ___", "containers", 1],
  ["Safety concern · access to the emergency ___", "entrance", 1],
]);
block(
  r[1],
  0,
  "Matching sentence endings",
  [
    ["The passenger survey underestimated demand because it", "D", 0],
    ["The decision to stop waiting for nurses", "A", 1],
    ["The introduction of the electronic display", "E", 1],
  ],
  "reflected complaints from other bus users.|made every connection reliable.|was based on interviews with taxi drivers.|ignored people unable to board the existing bus.|helped staff choose between travel options.",
);
words(
  r[1],
  3,
  "Table completion",
  [
    ["Recording tool", "diaries", 1],
    ["Delay after handover (minutes)", "fifteen", 1],
    ["Location of display", "ward", 1],
  ],
  "bus",
);
headings(
  r[2],
  "An expensive policy of replacing seals|Allowing readers to see where doubt remains|A hidden obstacle to exploratory research|A new fee for access from home",
  "32",
);
block(
  r[2],
  2,
  "Summary · word bank",
  [
    [
      "The trial indexed the people exchanging letters and the ___ they referred to.",
      "B",
      1,
    ],
    ["To check accuracy, volunteers looked at the ___.", "D", 1],
    ["They used ___ to draw attention to uncertain text.", "A", 1],
    ["Even detailed photographs could not adequately capture the ___.", "F", 1],
  ],
  "a colour|locations|publication dates|source documents|individual fees|seals|library accounts",
);
words(r[3], 0, "Sentence completion", [
  ["A marsh may respond to higher water levels by moving ___.", "inland", 0],
  ["The study site lacked permanent ___ behind the bank.", "buildings", 0],
  ["The outlines of the plots were monitored by ___.", "cameras", 1],
]);
words(r[3], 3, "Flow-chart completion", [
  ["Larger waves arrive → ___ bend nearly flat", "stems", 1],
  ["↓ This prevents the loss of ___", "roots", 1],
  ["↓ Examine aerial photographs for a build-up of ___", "sediment", 1],
]);
block(
  r[4],
  0,
  "Matching features",
  [
    ["A potential obstacle to spotting people in need of help", "B", 1],
    ["An example of a relatively tolerable constant noise", "D", 0],
    ["A solution which restored visibility but reflected sound", "A", 1],
  ],
  "Transparent strip|Opaque panels|Outdoor seating|Ventilation|Discussion area",
);
words(r[4], 3, "Summary completion", [
  [
    "Even quiet speech can disrupt reading because of its ___.",
    "intelligibility",
    0,
  ],
  ["The team used sound ___ in set positions.", "meters", 1],
  ["They retained a space for discussion close to the ___.", "entrance", 1],
]);
headings(
  r[5],
  "A proposal to end suburban deliveries|Hidden delays over a very short distance|How the trial was organised and what the records missed|The advantages of buying a larger fleet",
  "23",
);
pair(
  r[5],
  2,
  "Which TWO features of the bicycle trial are described in B?",
  "Parcels were sorted by destination street.|Riders were paid by weight.|Vehicles reported their location electronically.|Preparation time was included.|Suburban rounds were prioritised.",
  "AC",
  [1, 1],
);
words(r[5], 4, "Short answer", [
  ["What did riders collect on each return?", "container", 1],
  ["What vehicle was still needed for heavy goods?", "van", 1],
]);
words(r[6], 0, "Note completion", [
  ["Main concern on estate · ___", "isolation", 0],
  ["Original design · one identical ___ per household", "plot", 0],
  [
    "Shared centre · a garden for growing a particular type of plant, a ___ garden",
    "herb",
    0,
  ],
]);
pair(
  r[6],
  3,
  "Which TWO later additions to the gardeners’ record suggested social contact?",
  "Equipment faults|Requests for funding|Offers to assist with purchases|Watering instructions|Invitations to a meal",
  "CE",
  [1, 1],
);
words(r[6], 5, "Short answer", [
  ["Whose identities were unknown for unsigned entries?", "writers", 1],
]);
block(
  r[7],
  0,
  "Matching sentence endings",
  [
    ["Shade on one side at midday", "C", 0],
    ["Failure to account for stall orientation", "E", 0],
    ["Failure by a charity to collect produce", "A", 1],
  ],
  "caused edible food to count as waste.|led to the permanent closure of stalls.|was provided by a neighbouring building.|made wholesale receipts essential.|could inflate the apparent benefits of new equipment.",
);
words(r[7], 3, "Flow-chart completion", [
  ["Review market ___ for an eight-week period", "receipts", 1],
  ["↓ Exclude ___ transactions", "Wholesale", 1],
  ["↓ Sort and weigh the remaining unsold ___", "fruit", 1],
]);
headings(
  r[8],
  "A misleading sign of declining water quality|A practical measurement with limited scope|The cost of laboratory testing|A device that removes dissolved chemicals",
  "21",
);
words(r[8], 2, "Summary completion", [
  ["Cloudiness was estimated from the scattering of ___.", "light", 0],
  ["A layer of ___ distorted the results.", "algae", 1],
  [
    "The volunteers documented the condition of the protective ___.",
    "glass",
    1,
  ],
  ["They could then isolate suspect ___ within the data.", "intervals", 1],
]);
words(r[9], 0, "Sentence completion", [
  ["The previous reading period came just before ___.", "lunch", 0],
  ["To avoid delays, pupils now stored books in a desk ___.", "drawer", 0],
  ["Reading now followed morning ___.", "registration", 0],
]);
pair(
  r[9],
  3,
  "Which TWO features were part of the revised reading programme?",
  "Written reviews after each session|Adults modelling the behaviour|Secondary classes as controls|A voluntary discussion group|Compulsory Friday meetings",
  "BD",
  [1, 1],
);
words(r[9], 5, "Short answer", [
  ["What did staff use to monitor behaviour?", "questionnaires", 1],
]);
block(
  r[10],
  0,
  "Matching features",
  [
    ["A publication that helped make one exhibit especially popular", "C", 0],
    ["A service point affected by delays elsewhere", "A", 0],
    ["A destination that some visitors missed", "D", 1],
  ],
  "Ticket office|Electronic counter|Guidebook|Temporary exhibition|Museum entrance",
);
words(
  r[10],
  3,
  "Table completion",
  [
    ["Length of study in weeks", "eleven", 1],
    ["Visits excluded", "evening", 1],
    ["Number of suggested routes", "three", 1],
  ],
  "museum",
);
headings(
  r[11],
  "An unexpected problem with separating materials|A disagreement about weekend menus|Two different causes concealed by a single count|An increase in kitchen staffing",
  "31",
);
block(
  r[11],
  2,
  "Summary · word bank",
  [
    ["Waste that never reached diners might reflect inaccurate ___.", "C", 0],
    ["Food left by diners could reflect excessive ___.", "E", 0],
    ["On soup days measurements were distorted by soaked ___.", "B", 1],
    ["The kitchen began to track each dish’s ___.", "A", 1],
  ],
  "popularity|paper products|demand forecasts|staff numbers|serving sizes|ingredient costs",
);

for (const [track, title, count] of [
  [0, "Course booking", 5],
  [4, "Tour reservation", 4],
  [8, "Membership", 3],
  [12, "Run registration", 4],
] as const) {
  block(
    l[track],
    0,
    "Form completion",
    l[track].items.slice(0, count).map((q) => [q.prompt]),
    "",
    title,
    "ONE WORD AND/OR A NUMBER",
  );
}
l[0].title = "Community arts centre";
block(
  l[1],
  2,
  "Map labelling",
  [
    ["Orchard", "D"],
    ["Wooden tower", "B"],
    ["Meadow", "A"],
  ],
  "A|B|C|D|E",
  "lake",
  "Match each place to a letter on the map.",
);
block(
  l[2],
  1,
  "Table completion",
  [["Variable"], ["Pilot crop"], ["Standard unit"]],
  "",
  "market",
);
pair(
  l[2],
  5,
  "Which TWO measures will the students adopt?",
  "Speak directly to traders|Use initials as identifiers|Use the original pie chart to show trends|Store the identity list separately|Publish participants’ names",
  "AD",
);
block(l[3], 2, "Summary completion", [
  ["A screen should be near the ___ to intercept traffic noise."],
  ["A cheaper alternative uses excavated ___."],
  ["Planting on top primarily conceals passing ___.", "vehicles"],
]);
block(
  l[5],
  2,
  "Plan labelling",
  [["Main doors face this feature"], ["Room beside information desk"]],
  "",
  "theatre",
);
pair(
  l[6],
  2,
  "What TWO decisions do the students make about gathering data?",
  "Record all movements|Begin by watching without interfering|Use a departmental stamp|Start with a survey|Count at regular intervals",
  "BE",
);
block(l[6], 6, "Sentence completion", [
  ["Photographing children could compromise their ___."],
  ["In their drawings, the students will represent groups with ___."],
]);
block(
  l[7],
  2,
  "Matching",
  [
    ["Dandelion hairs", "D"],
    ["Moisture", "A"],
    ["Air spaces in fruit", "B"],
  ],
  "Closes a flight structure|Provides buoyancy|Makes seeds more visible|Reduces falling speed|Attaches seeds to animals",
);
block(
  l[9],
  1,
  "Plan labelling",
  [["Object above entrance"], ["Level for school coat storage"]],
  "",
  "museumPlan",
);
pair(
  l[10],
  1,
  "Which TWO changes made the navigation experiment fairer or clearer?",
  "Using local streets|Replacing one of two identical landmarks|Selecting experienced walkers|Inventing an unfamiliar setting|Removing every landmark",
  "DB",
);
block(
  l[11],
  2,
  "Diagram labels",
  [["1 · Insulating material"], ["2 · Outlet for meltwater"]],
  "",
  "ice",
);
block(
  l[13],
  5,
  "Map labelling",
  [["1 · Name of the structure"], ["2 · Name of the building"]],
  "",
  "island",
);
pair(
  l[14],
  1,
  "Which TWO decisions have already been made?",
  "Limit recruitment to students|Use several garment categories|Recruit where a wider age range is available|Compare one category in different fabrics|Use jeans because of their variety",
  "DC",
);
block(
  l[14],
  3,
  "Flow-chart · word bank",
  [
    ["Before presenting the clothing, hide the ___", "B"],
    ["↓ Ask participants to assess ___ by touch", "E"],
    ["↓ Reveal the ___ before repeating the assessment", "C"],
  ],
  "weight|labels|price|origin|softness|strength",
);
block(l[15], 2, "Sentence completion", [
  ["Historians check residents’ jobs in ___."],
  ["Different spellings may reflect shifts in local ___."],
]);
// Broader inference tasks require synthesising details across the final passage.
pair(
  r[2],
  7,
  "Which THREE practices did the curators retain or adopt in F and G?",
  "Standardising all original spellings|Keeping literal forms accessible|Recording the exact terms used for relationships|Treating a familiar greeting as proof of kinship|Removing interpretations from the database|Allowing competing interpretations with evidence|Requiring agreement between readers",
  "BCF",
  [5, 6, 6],
);
pair(
  r[8],
  7,
  "Which THREE statements describe the incident and the response in F and G?",
  "A second discharge confirmed the warning.|The current on each side had a different source.|The sensor stopped working.|A diagram was used to document any relocation.|The team refused to let residents move equipment.|A crew needed access to infrastructure.|New sensors were installed at every crossing.",
  "BFD",
  [5, 5, 6],
);
pair(
  l[7],
  5,
  "Which THREE ways of transporting seeds does the lecturer describe?",
  "Carried after an animal feeds|Blown away after an animal sneezes|Attached to an animal’s coat|Washed away when an animal drinks|Carried to a winter store|Stuck to feathers by adhesive|Moved in nesting material",
  "ACE",
);
Object.assign(l[0].items[0], {
  prompt: "Exhibit seen on previous visit",
  key: "jewellery/jewelry",
});
Object.assign(l[2].items[3], { key: "kilogram/kilogramme" });
Object.assign(l[0].items[9], { key: "email/e-mail" });
Object.assign(r[4].items[2], {
  limit: "Choose the correct option. You may use a letter more than once.",
});
block(
  r[11],
  2,
  "Matching features",
  [
    ["May point to inaccurate demand forecasts", "B", 0],
    ["Could be a sign of an unpopular recipe", "A", 0],
    ["Was weighed by staff between sittings", "B", 1],
    ["Became difficult to quantify when liquid soaked into paper", "A", 1],
  ],
  "Food returned by customers|Surplus food left in the kitchen|Food supplied at weekends|Snacks from the corridor",
  "",
  "You may use each letter more than once.",
);
words(r[8], 10, "Short answer", [
  [
    "What floating hazards could damage a sensor during flooding?",
    "branches",
    6,
  ],
]);
words(r[11], 12, "Short answer", [
  [
    "Which food is contrasted with potatoes to illustrate differences in environmental impact?",
    "cheese",
    7,
  ],
]);
for (const set of [...r, ...l]) {
  for (const q of set.items) {
    if (q.limit) continue;
    if (q.kind === "Choose one letter") q.limit = "Choose ONE letter.";
    else if (q.kind === "Match paragraph")
      q.limit = "Choose the paragraph containing this information.";
    else if (!q.options.length) {
      q.limit =
        q.kind === "One word only" ? "ONE WORD ONLY" : "ONE WORD OR A NUMBER";
      q.kind = q.prompt.includes("?")
        ? "Short answer"
        : /___|…/.test(q.prompt)
          ? "Sentence completion"
          : "Note completion";
    }
  }
}
export const readingV3 = structuredClone(readingV2);
for (const line of updatedChoices.trim().split(/\r?\n/)) {
  const [
    passage,
    paragraph,
    key,
    prompt,
    a,
    b,
    c,
    d,
    evidenceText,
    explanation,
  ] = line.split("|");
  const targets = readingV3[Number(passage)].items.filter(
    (q) => q.kind === "Choose one letter" && q.source === Number(paragraph),
  );
  if (targets.length !== 1)
    throw Error("Ambiguous question mapping " + passage + " " + paragraph);
  Object.assign(targets[0], {
    key,
    prompt,
    options: [a, b, c, d],
    evidenceText,
    explanation,
    limit: "Choose ONE letter, A, B, C or D.",
  });
}
export function sections(i: number, x: any) {
  return [
    ([2, 3].includes(x?.edition) ? l : bank).slice(4 * i, 4 * i + 4),
    (x?.edition === 3 ? readingV3 : x?.edition === 2 ? r : papers).slice(
      3 * i,
      3 * i + 3,
    ),
  ];
}
export function option(q, i) {
  return (
    q.labels?.[i] ??
    (q.kind === "Choose one letter" ? letters[i] : q.options[i])
  );
}
// Assign each valid letter to exactly one mark, including partial responses.
export function marking(q, answers, part, num) {
  const value = answers[part + "-" + num] || "";
  if (!q.pair)
    return {
      ...examAnswer(q, value, part),
      key: q.key,
      source: q.source,
      at: q.at,
      quote: q.quote,
    };
  const keys = q.pair.split("");
  const selections = keys.map(
    (_, j) => answers[part + "-" + (num - q.offset + j)] || "",
  );
  const hits = selections.map(
    (v, j) => keys.includes(v) && selections.indexOf(v) === j,
  );
  const missing = keys.filter((k) => !selections.includes(k));
  const ok = hits[q.offset];
  const key = ok
    ? value
    : missing[hits.slice(0, q.offset).filter((v) => !v).length];
  const reason =
    !ok && value && selections.indexOf(value) < q.offset
      ? "هر انتخاب فقط یک بار امتیاز دارد. گزینهٔ دیگری را انتخاب کن."
      : "";
  return {
    ok,
    key,
    ...q.evidence[keys.indexOf(key)],
    selections,
    missing,
    reason,
  };
}
export function rawScore(x, groups, part) {
  return groups
    .flatMap((g) => g.items)
    .reduce(
      (a, q, j) => a + Number(marking(q, x.responses, part, j + 1).ok),
      0,
    );
}
export function estimate(raw: number, part: number) {
  if (!Number.isInteger(raw) || raw < 0 || raw > 40)
    throw new RangeError("Expected 0–40");
  const minima = [11, 13, part === 1 ? 15 : 16, 18, 23, 26, 30, 32, 35, 37, 39];
  return raw < 11
    ? null
    : 4 + minima.filter((x) => raw >= x).length * 0.5 - 0.5;
}
export function rubricBands(values: number[]) {
  const avg = (start: number) => {
    const row = values.slice(start, start + 4);
    return row.length === 4 &&
      row.every((n) => Number.isInteger(n) && n >= 1 && n <= 9)
      ? row.reduce((a, b) => a + b) / 4
      : null;
  };
  const a = avg(0),
    b = avg(4),
    c = avg(8);
  return [
    a && b ? Math.round(((a + 2 * b) * 2) / 3) / 2 : null,
    c ? Math.round(c * 2) / 2 : null,
  ];
}
