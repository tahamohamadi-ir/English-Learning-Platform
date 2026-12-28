import { ratingEvidence, teacherCriterion } from "./ratingEvidence";
export const sections = [
  "Grammar",
  "Vocabulary",
  "Reading",
  "Listening",
  "Writing",
  "Speaking",
  "Gap report",
];
export const reading = [
  "At Northport Library, anyone with a library card can borrow tools for seven days. The pilot originally allowed renewed loans, but waiting lists grew so long that renewals were withdrawn in April. Borrowers now return tools in person so that staff can check them for damage. Although loans are free, a refundable deposit is required for power tools. Since April, more households have borrowed equipment, even though the total number of loans has fallen slightly.",
  "To measure the effects of a new bus lane, planners compared journey times in May with those recorded in February. The median fell by four minutes. Yet a nearby road without a bus lane saw a similar fall after major repairs ended in March. When analysts compared the two roads, the apparent advantage of the lane largely disappeared. One finding survived this comparison. On the route with the lane, the gap between typical journeys and unusually slow ones narrowed substantially, while on the other road it barely changed. Commuters who risk a penalty for arriving late may value this change more than a modest gain in average speed.",
];
export const scripts = [
  "Welcome to the Riverside repair workshop. We're meeting on Saturday, not Sunday as the first poster said. Doors open at nine, but the demonstration begins at half past nine. Please come to the library basement. The hall upstairs is being painted. Bring a broken household item and we'll provide the tools. There is no charge for advice, although you'll need to pay for any spare parts.",
  "Our team wanted to know whether trees made journeys on foot more comfortable. We expected air temperature to explain most of the difference. In fact, the two routes had almost identical air temperatures. What varied was exposure to direct sunlight. We asked the same volunteers to walk both routes, reversing the order for half the group to limit the influence of fatigue. Most preferred the shaded route. Before recommending changes across the city, we need to repeat the study in winter, when shade might be less welcome.",
];
type Item = [number, string, string, string, number, string];
export const bank: Item[][] = [
  [
    [
      0,
      "Agreement",
      "Each of the devices ___ a battery.",
      "need|needs|needing",
      1,
      "هستهٔ فاعل each مفرد است، حتی وقتی بعدش devices می‌آید.",
    ],
    [
      1,
      "Questions",
      "How often ___ your brother cycle to work?",
      "does|do|is",
      0,
      "سؤال حال ساده با فاعل مفرد به does و شکل پایهٔ فعل نیاز دارد.",
    ],
    [
      7,
      "Time reference",
      "The museum ___ three new galleries since 2020 and is still expanding.",
      "is opening|opens|has opened",
      2,
      "since بازه‌ای را تا زمان حال مشخص می‌کند.",
    ],
    [
      13,
      "Quantity",
      "Very ___ information was available.",
      "few|little|many",
      1,
      "information غیرقابل‌شمارش است.",
    ],
    [
      22,
      "Verb patterns",
      "The committee avoided ___ a deadline.",
      "setting|to set|set",
      0,
      "بعد از avoid شکل ing می‌آید.",
    ],
    [
      26,
      "Relative clauses",
      "The bridge, ___ opened in May, cost £2 million.",
      "that|what|which",
      2,
      "بند توضیحی بین دو ویرگول برای شیء با which شروع می‌شود.",
    ],
    [
      24,
      "Past conditionals",
      "If we had left earlier yesterday, we ___ the last train.",
      "will catch|would have caught|would have catch",
      1,
      "نتیجهٔ فرضی گذشته با would have و قسمت سوم فعل می‌آید.",
    ],
    [
      28,
      "Passive voice",
      "By 2019, all the old meters ___ by technicians.",
      "had been replaced|have been replacing|had replaced",
      0,
      "کنتورها دریافت‌کنندهٔ عمل بودند و کار پیش از تاریخی در گذشته تمام شد.",
    ],
    [
      27,
      "Inversion",
      "Only after the trial ended ___ the results.",
      "we published|we did publish|did we publish",
      2,
      "شروع جمله با Only after باعث وارونگی در بند اصلی می‌شود.",
    ],
    [
      30,
      "Hedging",
      "Which sentence fits a small observational study?",
      "This proves causation.|There may be a link.|A link is certain.",
      1,
      "دادهٔ مشاهده‌ای محدود فقط احتمال ارتباط را مطرح می‌کند.",
    ],
  ],
  [
    [
      40,
      "Study",
      "The final date for handing in work is the ___.",
      "deadline|lecture|degree",
      0,
      "deadline آخرین مهلت تحویل است.",
    ],
    [
      43,
      "Travel",
      "A person who regularly travels between home and work is a ___.",
      "tenant|tourist|commuter",
      2,
      "commuter رفت‌وآمد منظم کاری دارد.",
    ],
    [
      36,
      "Word family",
      "We need a more ___ estimate.",
      "accuracy|accurate|accurately",
      1,
      "پیش از اسم estimate اینجا صفت لازم است.",
    ],
    [
      51,
      "Cities",
      "Traffic congestion means ___.",
      "crowded roads and delays|cheaper fares|wider pavements",
      0,
      "congestion به تراکم و کندی حرکت اشاره می‌کند.",
    ],
    [
      54,
      "Energy",
      "Which source is renewable?",
      "coal|natural gas|wind",
      2,
      "باد برخلاف سوخت‌های فسیلی تجدیدپذیر است.",
    ],
    [
      62,
      "Trends",
      "Sales fell from 80 to 60. They fell by ___.",
      "20%|25%|75%",
      1,
      "کاهش ۲۰ واحدی را بر مقدار اولیهٔ ۸۰ تقسیم کن.",
    ],
    [
      60,
      "Collocation",
      "The evidence ___ doubt on the original claim.",
      "casts|throws away|makes",
      0,
      "ترکیب cast doubt on یعنی اعتبار چیزی را زیر سؤال بردن.",
    ],
    [
      63,
      "Argument",
      "Which verb means to reduce the severity of a problem?",
      "exacerbate|quantify|mitigate",
      2,
      "mitigate شدت را کم می‌کند. exacerbate آن را بیشتر می‌کند.",
    ],
    [
      61,
      "Precision",
      "A negligible effect is ___.",
      "harmful by definition|too small to matter|impossible to measure",
      1,
      "ناچیز بودن اثر لزوماً به معنای اندازه‌ناپذیری نیست.",
    ],
    [
      63,
      "Inference",
      "The findings are tentative. The author considers them ___.",
      "provisional|conclusive|fraudulent",
      0,
      "tentative یعنی موقت و نیازمند تأیید بیشتر.",
    ],
  ],
  [
    [
      68,
      "Detail",
      "A library card lets you borrow a tool for a week.",
      "True|False|Not Given",
      0,
      "seven days معادل یک هفته است.",
    ],
    [
      68,
      "Contradiction",
      "Loans can still be renewed.",
      "True|False|Not Given",
      1,
      "withdrawn نشان می‌دهد این امکان حذف شده است.",
    ],
    [
      68,
      "Missing information",
      "All damaged tools are repaired locally.",
      "True|False|Not Given",
      2,
      "محل بررسی ذکر شده، محل تعمیر مشخص نیست.",
    ],
    [
      68,
      "Purpose",
      "Why must tools be returned in person?",
      "To pay a fee|To allow inspection|To renew the card",
      1,
      "کارکنان ابزار را از نظر آسیب بررسی می‌کنند.",
    ],
    [
      68,
      "Quantifiers",
      "What increased after April?",
      "Borrowing households|Total loans|Loan duration",
      0,
      "تعداد خانواده‌ها بالا رفته، ولی تعداد امانت‌ها کمتر شده است.",
    ],
    [
      68,
      "Main idea",
      "Which title best captures the second study?",
      "Repair costs rise|Bus fares fall|More predictable journeys",
      2,
      "نتیجهٔ پایدار کاهش نوسان زمان سفر بود.",
    ],
    [
      68,
      "Evidence",
      "What fell by four minutes on the route with the lane?",
      "Median journey time|Longest journey time|Minimum wait",
      0,
      "median میانه است و با حداقل یا حداکثر فرق دارد.",
    ],
    [
      68,
      "Comparison",
      "Why include the second road?",
      "To measure fines|To isolate the lane’s effect|To count cars",
      1,
      "افت مشابه در مسیر دیگر نسبت دادن کل تغییر به خط ویژه را دشوار می‌کند.",
    ],
    [
      68,
      "Reference",
      "What does ‘this change’ in the last sentence refer to?",
      "Higher penalties|Completed repairs|Reduced variation",
      2,
      "مرجع عبارت کمتر شدن فاصلهٔ سفرهای عادی و کند است.",
    ],
    [
      68,
      "Inference",
      "The author implies that some commuters prioritise ___.",
      "lower fares|reliable arrival times|later departures",
      1,
      "جریمهٔ دیر رسیدن اهمیت پیش‌بینی‌پذیری را توضیح می‌دهد.",
    ],
  ],
  [
    [
      69,
      "Corrections",
      "On which day is the workshop?",
      "Sunday|Saturday|Friday",
      1,
      "گوینده روز درج‌شده روی پوستر را اصلاح می‌کند.",
    ],
    [
      69,
      "Time",
      "When does the demonstration begin?",
      "9:00|10:30|9:30",
      2,
      "ساعت نه زمان باز شدن درهاست. half past nine یعنی نه و نیم.",
    ],
    [
      69,
      "Location",
      "Where should visitors go?",
      "Library basement|Upstairs hall|Library garden",
      0,
      "سالن بالا در حال رنگ‌آمیزی است.",
    ],
    [
      69,
      "Instructions",
      "What should visitors bring?",
      "Tools|An item for repair|Paint",
      1,
      "ابزار را برگزارکننده فراهم می‌کند.",
    ],
    [
      69,
      "Exceptions",
      "What costs money?",
      "Entry|Advice|Spare parts",
      2,
      "مشاوره رایگان است ولی قطعهٔ یدکی هزینه دارد.",
    ],
    [
      69,
      "Prediction",
      "What did the team initially expect to matter most?",
      "Air temperature|Walking speed|Noise",
      0,
      "به انتظار اولیه قبل از In fact توجه کن.",
    ],
    [
      69,
      "Contrast",
      "What actually differed between routes?",
      "Air temperature|Direct sunlight|Number of walkers",
      1,
      "دمای هوا تقریباً یکسان بود و تابش فرق داشت.",
    ],
    [
      69,
      "Method",
      "Why reverse the walking order?",
      "To avoid rain|To save time|To reduce fatigue bias",
      2,
      "با تغییر ترتیب، خستگی همیشه به یک مسیر خاص مربوط نمی‌شود.",
    ],
    [
      69,
      "Result",
      "Which route did most volunteers favour?",
      "The shaded one|The sunny one|Neither",
      0,
      "preferred و favour اینجا هم‌معنی‌اند.",
    ],
    [
      69,
      "Next step",
      "What does the speaker propose first?",
      "Plant trees citywide|Repeat in winter|Recruit children",
      1,
      "پیش از توصیهٔ عمومی باید اثر فصل بررسی شود.",
    ],
  ],
];
export const tasks = [
  "Summarise the main features of the table and make relevant comparisons. Percentage of households with internet access by area in 2010, 2015 and 2020 respectively. Urban: 64%, 82%, 94%. Rural: 28%, 55%, 86%.",
  "Some people believe universities should provide more practical training, while others think theoretical knowledge should be the priority. Discuss both views and give your own opinion.",
];
export const interview = [
  "Where do you usually study? What helps you concentrate? Has your routine changed recently?",
  "Describe a skill you learned outside school. Say what it was, who helped you, how you practised and why it mattered. Prepare for one minute and speak for one to two minutes.",
  "Why are some practical skills difficult to teach online? Should employers pay for lifelong learning? How might that affect smaller businesses?",
];
const criteria = [
  ["Task achievement", "Coherence", "Vocabulary", "Grammar"],
  ["Task response", "Coherence", "Vocabulary", "Grammar"],
  ["Fluency", "Vocabulary", "Grammar", "Pronunciation"],
];
const lessons = [
  [70, 29, 62, 32],
  [71, 29, 63, 32],
  [72, 42, 32, 72],
];
export function diagnose(answers: number[][], ratings: any[]) {
  const gaps: {
    area: string;
    lesson: number;
    priority: number;
    tip: string;
    tentative?: boolean;
  }[] = [];
  const scores = bank.map((group, i) => {
    let right = 0,
      attempted = 0;
    group.forEach(([lesson, topic, , choices, key, why], j) => {
      const choice = answers[i]?.[j];
      if (
        !Number.isInteger(choice) ||
        choice < 0 ||
        choice >= choices.split("|").length
      )
        return;
      attempted++;
      if (choice === key) right++;
      else
        gaps.push({
          area: sections[i] + " · " + topic,
          lesson,
          priority: 1,
          tip: why,
        });
    });
    return { right, attempted, total: group.length };
  });
  const objective = scores.every((x) => x.attempted === x.total);
  const [a, b, c] = ratings;
  const bands = ratings.map((r, i) => {
    if (!r) return null;
    const { teacher, indirect, tentative, used } = ratingEvidence(r, i);
    r.marks.forEach((m, j) => {
      const ref = teacherCriterion(r, j);
      if (indirect && j === 3 && ref === null) return;
      const score = ref ?? m.band;
      const uncertain = ref === null && tentative;
      if (score < 7)
        gaps.push({
          area:
            ["Task 1", "Task 2", "Speaking"][i] +
            " · " +
            criteria[i][j] +
            " (" +
            score +
            "/9)" +
            (ref !== null ? " · Teacher" : ""),
          lesson: lessons[i][j],
          tentative: uncertain,
          priority: uncertain ? Math.min(0.5, (7 - score) / 4) : 7 - score,
          tip:
            ref !== null
              ? "این اولویت از نمرهٔ معیار مدرس به دست آمده است. تمرین درس مربوط را انجام بده و نمونهٔ تازه را برای بازبینی آماده کن."
              : m.improve,
        });
    });
    return {
      teacher,
      tentative,
      used,
      model: r.model,
      limited: r.limited,
      confidence: r.review?.confidence,
      average: r.average,
      direct: r.direct,
    };
  });
  const [first, second, spoken] = bands.map((r) => r?.used ?? null);
  const means = [
    first != null && second != null ? (first + 2 * second) / 3 : null,
    spoken ?? null,
  ];
  gaps.sort((a, b) => b.priority - a.priority);
  const picks = [...new Set(gaps.map((g) => g.lesson))].sort(
    (a, b) => weight(b) - weight(a),
  );
  function weight(id: number) {
    return gaps
      .filter((g) => g.lesson === id)
      .reduce((sum, g) => sum + g.priority, 0);
  }
  return {
    scores,
    means,
    bands,
    gaps,
    picks,
    objective,
    complete: objective && !!(a && b && c),
  };
}
