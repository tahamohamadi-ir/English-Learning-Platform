export const subjects = [
  ["I", "من"],
  ["you", "تو"],
  ["he", "او"],
  ["she", "او"],
  ["it", "آن، مثلاً یک ربات"],
  ["we", "ما"],
  ["you", "شما"],
  ["they", "آن‌ها"],
  ["the student", "دانشجو"],
  ["the students", "دانشجویان"],
];
export const verbs = [
  [
    "study",
    "studies",
    "studied",
    "studied",
    "studying",
    "the data",
    "بررسی داده‌ها",
  ],
  ["write", "writes", "wrote", "written", "writing", "reports", "نوشتن گزارش"],
  [
    "check",
    "checks",
    "checked",
    "checked",
    "checking",
    "the figures",
    "بررسی ارقام",
  ],
  [
    "read",
    "reads",
    "read",
    "read",
    "reading",
    "the instructions",
    "خواندن دستورها",
  ],
  ["run", "runs", "ran", "run", "running", "tests", "اجرای آزمایش‌ها"],
  [
    "analyse",
    "analyses",
    "analysed",
    "analysed",
    "analysing",
    "the results",
    "تحلیل نتایج",
  ],
  ["do", "does", "did", "done", "doing", "the calculations", "انجام محاسبات"],
  ["make", "makes", "made", "made", "making", "predictions", "پیش‌بینی"],
  [
    "collect",
    "collects",
    "collected",
    "collected",
    "collecting",
    "samples",
    "جمع‌آوری نمونه",
  ],
  ["take", "takes", "took", "taken", "taking", "measurements", "اندازه‌گیری"],
];
// lesson, name, local explanation, first auxiliary, rest of verb chain, time expression
export const patterns: [number, string, string, string, string, string][] = [
  [
    0,
    "Present be",
    "حال سادهٔ فعل بودن • برای حالت یا موقعیت، خود be جابه‌جا می‌شود.",
    "be",
    "ready",
    "now",
  ],
  [
    0,
    "Past be",
    "گذشتهٔ فعل بودن • برای I و سوم شخص مفرد was و برای بقیه were.",
    "was",
    "ready",
    "yesterday",
  ],
  [
    1,
    "Present simple",
    "حال ساده • عادت. فقط در مثبت سوم شخص مفرد فعل s می‌گیرد. بعد از does شکل پایه می‌آید.",
    "do",
    "V",
    "every day",
  ],
  [
    2,
    "Present continuous",
    "حال استمراری • فعالیتی در حال انجام یا موقت.",
    "be",
    "ING",
    "right now",
  ],
  [
    4,
    "Past simple",
    "گذشتهٔ ساده • رویداد پایان‌یافته. بعد از did شکل پایه را برگردان.",
    "did",
    "V",
    "yesterday",
  ],
  [
    5,
    "Past continuous",
    "گذشتهٔ استمراری • کار در جریان در لحظه‌ای از گذشته.",
    "was",
    "ING",
    "at noon yesterday",
  ],
  [
    7,
    "Present perfect",
    "حال کامل • نتیجه یا تجربه تا این لحظه؛ بازه هنوز ادامه دارد.",
    "have",
    "PP",
    "so far this week",
  ],
  [
    8,
    "Present perfect continuous",
    "حال کامل استمراری • تأکید روی فرایند از گذشته تا اکنون.",
    "have",
    "been ING",
    "since noon",
  ],
  [
    10,
    "Past perfect",
    "گذشتهٔ کامل • پیش از نقطه‌ای در گذشته.",
    "had",
    "PP",
    "before the meeting began",
  ],
  [
    10,
    "Past perfect continuous",
    "گذشتهٔ کامل استمراری • مدت فعالیت پیش از نقطهٔ گذشته.",
    "had",
    "been ING",
    "for an hour before the meeting began",
  ],
  [
    11,
    "Future with will",
    "آینده با will • پیش‌بینی یا تصمیم لحظه‌ای.",
    "will",
    "V",
    "tomorrow",
  ],
  [
    11,
    "Going to",
    "قصد یا برنامهٔ قبلی یا پیش‌بینی بر پایهٔ نشانه‌های فعلی.",
    "be",
    "going to V",
    "tomorrow",
  ],
  [
    12,
    "Future continuous",
    "آیندهٔ استمراری • فعالیت در جریان در لحظه‌ای از آینده.",
    "will",
    "be ING",
    "at noon tomorrow",
  ],
  [
    12,
    "Future perfect",
    "آیندهٔ کامل • تا موعدی در آینده کار تمام شده است.",
    "will",
    "have PP",
    "by Friday",
  ],
  [
    12,
    "Future perfect continuous",
    "آیندهٔ کامل استمراری • طول فعالیت تا موعد آینده. ساختی نسبتاً کم‌کاربرد.",
    "will",
    "have been ING",
    "for two hours by noon",
  ],
  [
    6,
    "Used to",
    "عادت قبلی • در سؤال و منفی رسمی بعد از did از use استفاده کن.",
    "used",
    "use to V",
    "after lunch",
  ],
  [
    19,
    "Ability · can",
    "توانایی • بعد از فعل وجهی شکل پایه می‌آید.",
    "can",
    "V",
    "without help",
  ],
  [
    19,
    "Past ability · could",
    "توانایی کلی در گذشته.",
    "could",
    "V",
    "without help last year",
  ],
  [
    20,
    "Advice · should",
    "توصیه • برای نظر خواستن هم کاربرد دارد.",
    "should",
    "V",
    "before lunch",
  ],
  [
    20,
    "Obligation · have to",
    "اجبار • منفی این ساخت یعنی لازم نیست، برخلاف must not.",
    "do",
    "have to V",
    "today",
  ],
  [
    28,
    "Present passive",
    "مجهول حال • فاعل دستوری دریافت‌کنندهٔ عمل است.",
    "be",
    "monitored",
    "every day",
  ],
  [
    28,
    "Past passive",
    "مجهول گذشته • was یا were با فاعل هماهنگ می‌شود.",
    "was",
    "monitored",
    "yesterday",
  ],
  [
    28,
    "Continuous passive",
    "مجهول استمراری • به تفاوت being و been دقت کن.",
    "be",
    "being monitored",
    "right now",
  ],
  [
    28,
    "Perfect passive",
    "مجهول حال کامل • بعد از has یا have شکل been می‌آید.",
    "have",
    "been monitored",
    "this week",
  ],
  [
    28,
    "Modal passive",
    "مجهول با فعل وجهی • be بدون تغییر می‌ماند.",
    "will",
    "be monitored",
    "tomorrow",
  ],
  [
    20,
    "Obligation · must",
    "الزام • must not یعنی ممنوع است. در پاسخ منفی برای نبود ضرورت از need not استفاده کن.",
    "must",
    "V",
    "today",
  ],
  [
    19,
    "Modal perfect",
    "نقد یک تصمیم قبلی • should have همراه شکل سوم فعل.",
    "should",
    "have PP",
    "yesterday",
  ],
  [
    23,
    "Hypothetical · would",
    "وضعیت فرضی • شرطی مانند «در صورت داشتن وقت بیشتر» را در نظر بگیر.",
    "would",
    "V",
    "with more time",
  ],
  [
    28,
    "Past continuous passive",
    "در لحظه‌ای مشخص در گذشته، عمل در جریان بود. بعد از was یا were از being و قسمت سوم فعل استفاده کن.",
    "was",
    "being monitored",
    "when the alarm sounded",
  ],
  [
    28,
    "Past perfect passive",
    "پایش قبل از رویدادی دیگر در گذشته انجام شده بود. برای مفرد و جمع had been ثابت است.",
    "had",
    "been monitored",
    "before the inspection began",
  ],
  [
    28,
    "Future perfect passive",
    "تا نقطه‌ای در آینده عمل تکمیل خواهد شد. پس از will شکل پایهٔ have و سپس been می‌آید.",
    "will",
    "have been monitored",
    "for a full week by Friday",
  ],
  [
    28,
    "Passive · obligation",
    "الزام به پایش با must be می‌آید. must not be ممنوعیت است و need not be نبود ضرورت.",
    "must",
    "be monitored",
    "during the trial",
  ],
  [
    28,
    "Passive · advice",
    "برای توصیه دربارهٔ دریافت‌کنندهٔ عمل، should be و شکل سوم فعل را کنار هم بیاور.",
    "should",
    "be monitored",
    "after treatment",
  ],
  [
    28,
    "Passive · possibility",
    "برای پرسش از امکان پایش از راه دور، can را قبل از فاعل بیاور. be برای تمام ضمیرها ثابت است.",
    "can",
    "be monitored",
    "remotely",
  ],
  [
    28,
    "Passive · past advice",
    "برای ارزیابی تصمیم گذشته، should have been و قسمت سوم فعل لازم است. should have monitored معلوم است.",
    "should",
    "have been monitored",
    "during the first hour",
  ],
];
const contractions: Record<string, string> = {
  is: "isn't",
  are: "aren't",
  was: "wasn't",
  were: "weren't",
  do: "don't",
  does: "doesn't",
  did: "didn't",
  has: "hasn't",
  have: "haven't",
  had: "hadn't",
  will: "won't",
  should: "shouldn't",
  would: "wouldn't",
  can: "can't",
  could: "couldn't",
  must: "mustn't",
};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export function conjugate(p: number, person: number, v: number) {
  const [, name, , first, chain, time] = patterns[p];
  const [sub] = subjects[person];
  const third = [2, 3, 4, 8].includes(person);
  const [base, s, past, pp, ing, obj] = verbs[v];
  const be = person === 0 ? "am" : third ? "is" : "are";
  const aux =
    (
      {
        be,
        was: third || person === 0 ? "was" : "were",
        do: third ? "does" : "do",
        have: third ? "has" : "have",
        used: "did",
      } as Record<string, string>
    )[first] || first;
  const verbal = /\b(V|PP|ING)\b/.test(chain);
  const rest =
    chain.replace(/\bV\b/, base).replace("PP", pp).replace("ING", ing) +
    (verbal ? " " + obj : "");
  const full = rest + " " + time;
  const positive =
    first === "used"
      ? "used to " + base + " " + obj
      : first === "do"
        ? chain === "V"
          ? (third ? s : base) + " " + obj
          : rest.replace(/^have /, third ? "has " : "have ")
        : first === "did"
          ? past + " " + obj
          : aux + " " + rest;
  const pronoun = [
    "you",
    "I",
    "he",
    "she",
    "it",
    "we",
    "we",
    "they",
    "they",
    "they",
  ][person];
  const response =
    pronoun === "you"
      ? { am: "are", was: "were" }[aux] || aux
      : pronoun === "I"
        ? { are: "am", were: "was" }[aux] || aux
        : person === 8
          ? { is: "are", has: "have", does: "do", was: "were" }[aux] || aux
          : aux;
  const neg = (a: string) => (a === "can" ? "cannot" : a + " not");
  const shortNeg = response === "must" ? "need not" : neg(response);
  const shortQ = aux === "am" ? "aren't" : contractions[aux];
  const rows = [
    ["مثبت", "Statement", cap(sub) + " " + positive + " " + time + "."],
    ["منفی", "Negative", cap(sub) + " " + neg(aux) + " " + full + "."],
    [
      "منفی کوتاه",
      "Contracted negative",
      (aux === "am" ? "I'm not" : cap(sub) + " " + contractions[aux]) +
        " " +
        full +
        ".",
    ],
    ["پرسشی", "Yes / No", cap(aux) + " " + sub + " " + full + "?"],
    [
      "پرسشی منفی",
      "Negative question",
      cap(shortQ) + " " + sub + " " + full + "?",
    ],
    ["پرسش با چرا", "Why", "Why " + aux + " " + sub + " " + full + "?"],
    ["جواب کوتاه مثبت", "Short yes", "Yes, " + pronoun + " " + response + "."],
    ["جواب کوتاه منفی", "Short no", "No, " + pronoun + " " + shortNeg + "."],
  ];
  return {
    rows,
    aux,
    rest,
    verbal,
    name,
    formula: cap(sub) + " + " + positive + " + " + time,
  };
}
export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "")
    .trim();
}
