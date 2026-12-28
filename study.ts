export const topics = [
  "Public transport",
  "Libraries",
  "Food waste",
  "City parks",
  "Remote work",
  "Public health",
  "Coastal tourism",
  "Energy use",
  "School sports",
  "Housing",
  "Online courses",
  "Museum visits",
  "Recycling",
  "Water use",
  "Wildlife protection",
  "Cycling",
  "Local businesses",
  "Music education",
  "Digital privacy",
  "Public art",
  "Language learning",
  "Childcare",
  "Robotics",
  "Air pollution",
  "Historical buildings",
  "Farming",
  "Space research",
  "Advertising",
  "Volunteer work",
  "University fees",
];
export const reserved = [
  20, 26, 38, 46, 57, 69, 80, 86, 94, 112, 122, 127, 16, 32, 64, 90,
];
export const examDays = [63, 73, 81, 88];
export function schedule(d: number) {
  const n = d - 1,
    exam = examDays.indexOf(d);
  if (exam >= 0)
    return [
      ["exam", "Mock " + (exam + 1), 165, exam],
      ["review", "Review errors", 45],
      ["writing", "Rewrite your weakest paragraph", 45],
    ];
  return [
    ["review", "Recall & repair", 20],
    ["grammar", "Grammar in use", 35, n % 33],
    ["vocabulary", "Vocabulary in context", 30, 33 + ((n * 3) % 34)],
    ["reading", "Read for evidence", 45],
    ["listening", "Listen & shadow", 40],
    ["writing", "Academic writing", 45],
    ["speaking", "Speak with confidence", 30],
    ["practice", "Transfer & reflect", 15, 67 + (n % 8)],
  ];
}
export const clean = (s: any) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9' -]/g, "")
    .replace(/\s+/g, " ");
export function band(scores: number[]) {
  return scores.length === 4 && scores.every((x) => x > 0)
    ? Math.round(scores.reduce((a, b) => a + b) / 2) / 2
    : 0;
}
export function ready(scores: number[]) {
  return band(scores) >= 7 && Math.min(...scores) >= 6.5;
}
export function gaps(words: any[], count = 10) {
  const seen = new Set();
  const pool = words
    .map((w, i) => ({ i, term: clean(w[2]) }))
    .filter(
      ({ i, term }) =>
        i > 6 &&
        term.length > 4 &&
        !term.includes(" ") &&
        !seen.has(term) &&
        seen.add(term),
    );
  return Array.from(
    { length: Math.min(count, pool.length) },
    (_, i) =>
      pool[Math.floor(((i + 0.5) * pool.length) / Math.min(count, pool.length))]
        .i,
  );
}
export function writing(i: number) {
  const topic = topics[i % 30];
  return [
    "Some people think the government should be responsible for improving " +
      topic.toLowerCase() +
      ". Others believe individuals should take the lead. Discuss both views and give your opinion.",
    "What problems are associated with " +
      topic.toLowerCase() +
      " in your country? Suggest practical solutions.",
    "Public spending on " +
      topic.toLowerCase() +
      " should be increased even if this means higher taxes. To what extent do you agree?",
    "Private companies are playing a larger role in " +
      topic.toLowerCase() +
      ". Do the advantages outweigh the disadvantages?",
  ][i % 4];
}
export const rubric = [
  "Address all parts with a clear position or overview",
  "Organise paragraphs and link ideas logically",
  "Use precise vocabulary and natural collocations",
  "Control sentence structure, tense and punctuation",
];
export const speech = [
  "Speak fluently and link ideas",
  "Choose precise words and paraphrase",
  "Vary structures accurately",
  "Listen back for stress, rhythm and clarity",
];
export function speaking(i: number) {
  const t = topics[i % 30].toLowerCase();
  return [
    "How often do you talk about " +
      t +
      "? Has your interest changed since childhood?",
    "Describe a memorable experience connected with " +
      t +
      ". Say where and when it happened, who was there and why it mattered.",
    "How might attitudes to " +
      t +
      " change over the next decade? Who would benefit and who might lose out?",
  ];
}
export const drills = [
  [
    "A measured claim",
    "All students learn better online.",
    "Some students may benefit from online study, particularly when travel is costly.",
    "Qualify the claim. Name the group and the condition.",
  ],
  [
    "Evidence and causation",
    "Sales rose after the campaign, so the campaign caused the rise.",
    "Sales rose after the campaign, although seasonal demand may also have contributed.",
    "Separate timing from proof of causation.",
  ],
  [
    "Natural collocations",
    "The council made a research and did a decision.",
    "The council conducted research and made a decision.",
    "Learn each verb together with its noun.",
  ],
  [
    "Paraphrasing",
    "The cost of renting a flat doubled in ten years.",
    "Over a decade, rents for flats rose by 100%.",
    "Keep the time span, direction and magnitude.",
  ],
  [
    "Concise comparisons",
    "A was 30%. B was 15%. A was more than B.",
    "At 30%, A was twice as high as B.",
    "Compare directly and use a precise ratio.",
  ],
  [
    "Counterargument",
    "A car ban is good for everyone.",
    "Although a ban could improve air quality, it may restrict access for residents with limited mobility.",
    "Acknowledge an exception and explain why it matters.",
  ],
  [
    "Register",
    "Loads of kids are glued to screens.",
    "Many children spend considerable time using digital devices.",
    "Reserve conversational idioms for speaking.",
  ],
];
