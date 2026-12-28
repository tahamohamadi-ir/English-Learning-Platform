// Constrained alternatives keep practice available when generation is disabled or fails.
export function bank(f) {
  const i = f.tries;
  const who = ["Maya", "Omar", "Lina", "Tom", "Ava", "Dan", "Rosa", "Hana"][
    i % 8
  ];
  const topic = [
    "housing",
    "energy",
    "education",
    "travel",
    "health",
    "agriculture",
    "transport",
  ][(i * 3) % 7];
  const [v, s, p] = [
    ["check", "checks", "checked"],
    ["review", "reviews", "reviewed"],
    ["compare", "compares", "compared"],
    ["collect", "collects", "collected"],
    ["study", "studies", "studied"],
  ][i % 5];
  const obj = topic + " reports";
  const n = 12 + i * 3;
  const [one, many, bad] = [
    ["box", "boxes", "boxs"],
    ["city", "cities", "citys"],
    ["child", "children", "childs"],
    ["dish", "dishes", "dishs"],
    ["class", "classes", "classs"],
    ["woman", "women", "womans"],
  ][i % 6];
  const row = {
    agreement: [
      i % 2
        ? who + " and I ___ " + obj + " every week."
        : who + " ___ " + obj + " every week.",
      i % 2 ? v : s,
      i % 2 ? s : v,
      "to " + v,
      i % 2
        ? "فاعل مرکب جمع است و در حال ساده فعل پایه می‌گیرد."
        : "برای سوم شخص مفرد در حال ساده به شکل سوم شخص فعل نیاز داریم.",
    ],
    tense: [
      who + " ___ " + obj + " yesterday.",
      p,
      s,
      "has " + p,
      "زمان پایان‌یافتهٔ دیروز به گذشتهٔ ساده نیاز دارد.",
    ],
    auxiliary: [
      "Did " + who + " ___ " + obj + " last month?",
      v,
      p,
      s,
      "پس از did فعل اصلی به شکل پایه می‌آید.",
    ],
    order: [
      "Which is a direct question about " + obj + "?",
      "Does " + who + " " + v + " " + obj + "?",
      who + " does " + v + " " + obj + "?",
      "Does " + v + " " + who + " " + obj + "?",
      "در سؤال استاندارد بله یا خیر، فعل کمکی قبل از فاعل و فعل پایه بعد از آن قرار می‌گیرد.",
    ],
    articles: [
      who +
        " published ___ " +
        (i % 2 ? "useful" : "interesting") +
        " report on " +
        topic +
        ".",
      i % 2 ? "a" : "an",
      i % 2 ? "an" : "a",
      "many",
      "انتخاب a یا an به صدای آغازین وابسته است. useful با صدای ی و interesting با مصوت شروع می‌شود.",
    ],
    number: [
      who + " counted " + n + " ___ at the site.",
      many,
      one,
      bad,
      "بعد از عدد بزرگ‌تر از یک، شکل جمع " + many + " لازم است.",
    ],
    preposition: [
      who + " is interested ___ research on " + topic + ".",
      "in",
      "on",
      "to",
      "ترکیب درست interested in است.",
    ],
    wordform: [
      "The " +
        topic +
        " figures increased ___ in year " +
        (2000 + (i % 22)) +
        ".",
      "significantly",
      "significance",
      "significant",
      "برای بیان چگونگی افزایش از قید استفاده می‌کنیم.",
    ],
    vocabulary: [
      who + " will ___ a decision about the " + topic + " project.",
      "make",
      "do",
      "build",
      "برای تصمیم گرفتن از ترکیب make a decision استفاده کن.",
    ],
    spelling: [
      who + " works on " + topic + ". Choose the correct spelling.",
      ...[
        ["research", "reserch", "reasearch"],
        ["necessary", "neccessary", "necesary"],
        ["environment", "enviroment", "environnement"],
        ["accommodation", "acommodation", "accomodation"],
      ][i % 4],
      "به ترتیب حروف و صامت‌های تکرارشده در کلید دقت کن.",
    ],
    punctuation: [
      "Choose the standard written question about " +
        who +
        " and " +
        topic +
        ".",
      "Where does " + who + " study " + topic + "?",
      "Where does " + who + " study " + topic + ".",
      "Where does " + who + " study " + topic + ",",
      "پرسش مستقیم در پایان به علامت سؤال نیاز دارد.",
    ],
    meaning: [
      "Spending on " +
        topic +
        " rose by " +
        n +
        "%. Which preserves the meaning?",
      "It increased by " + n + "%.",
      "It fell by " + n + "%.",
      "It rose to " + n + "%.",
      "واژهٔ by مقدار تغییر را نشان می‌دهد و to مقدار نهایی را.",
    ],
    task: [
      "Which response directly answers: Why did " +
        who +
        " choose " +
        topic +
        "?",
      "Because it affects local families.",
      "Two years ago.",
      "At the university.",
      "با why علت خواسته شده، نه زمان یا مکان.",
    ],
    reading: [
      "The " +
        topic +
        " survey received " +
        n +
        " responses, but two were incomplete. How many were complete?",
      String(n - 2),
      String(n),
      String(n + 2),
      "برای یافتن پاسخ‌های کامل دو مورد ناقص را از کل کم کن.",
    ],
    listening: [
      "Which room will the " + topic + " group meet in?",
      String(n + 1),
      String(n),
      String(n + 2),
      "گوینده شمارهٔ اول را اصلاح می‌کند. آخرین شمارهٔ تأییدشده ملاک است.",
    ],
    other: [
      "Which sentence describes a regular routine for " + who + "?",
      who + " studies " + topic + " every day.",
      who + " studied " + topic + " yesterday.",
      who + " will study " + topic + " tomorrow.",
      "برای عادت کنونی از حال ساده و قید تکرار استفاده می‌کنیم.",
    ],
  }[f.cat];
  const variants = {
    preposition: [
      [
        who + " relies ___ reliable " + topic + " data.",
        "on",
        "in",
        "to",
        "بعد از rely برای نشان دادن وابستگی از on استفاده می‌شود.",
      ],
      [
        who + " is responsible ___ the " + topic + " survey.",
        "for",
        "to",
        "of",
        "وقتی مسئولیت انجام کاری را بیان می‌کنی از responsible for استفاده کن.",
      ],
      [
        who + " took part ___ the " + topic + " study.",
        "in",
        "of",
        "to",
        "عبارت take part in به معنی شرکت کردن است.",
      ],
      [
        who + " objected ___ the proposed " + topic + " cuts.",
        "to",
        "at",
        "for",
        "برای بیان مخالفت از object to استفاده می‌کنیم.",
      ],
      [
        who + " is familiar ___ the " + topic + " figures.",
        "with",
        "of",
        "on",
        "وقتی شخص موضوعی را می‌شناسد از familiar with استفاده کن.",
      ],
    ],
    vocabulary: [
      [
        who + " will ___ attention to the " + topic + " data.",
        "pay",
        "give up",
        "do",
        "در ترکیب pay attention to به معنی توجه کردن، فعل pay لازم است.",
      ],
      [
        who + " hopes to ___ awareness of " + topic + " issues.",
        "raise",
        "rise",
        "grow up",
        "فعل raise مفعول می‌گیرد و در raise awareness به کار می‌رود.",
      ],
      [
        who + " wants to ___ a conclusion about " + topic + ".",
        "draw",
        "pull",
        "say",
        "برای نتیجه گرفتن از draw a conclusion استفاده کن.",
      ],
      [
        who + " will ___ out research on " + topic + ".",
        "carry",
        "move",
        "put up",
        "ترکیب carry out research به معنی انجام تحقیق است.",
      ],
    ],
    wordform: [
      [
        "The " + topic + " team recorded a ___ increase.",
        "significant",
        "significantly",
        "significance",
        "پیش از اسم increase در این ساختار صفت لازم است.",
      ],
      [
        who + " questioned the ___ of the " + topic + " survey.",
        "accuracy",
        "accurately",
        "accurate",
        "در ساختار the … of به اسم نیاز داریم.",
      ],
      [
        who + " analysed the " + topic + " results ___.",
        "carefully",
        "careful",
        "care",
        "برای توضیح نحوهٔ تحلیل از قید استفاده می‌کنیم.",
      ],
    ],
    reading: [
      [
        "Only staff could enter the " +
          topic +
          " lab until May. Students gained access in June. Could a student enter in April?",
        "No",
        "Yes",
        "Not given",
        "عبارت only staff ورود دانشجویان در آوریل را رد می‌کند.",
      ],
      [
        "The " +
          topic +
          " team interviewed " +
          n +
          " people. Did all participants live in the city?",
        "Not given",
        "Yes",
        "No",
        "تعداد افراد مشخص است ولی محل زندگی آن‌ها را نمی‌دانیم.",
      ],
    ],
    task: [
      [
        "When did " + who + " begin the " + topic + " project?",
        "Last spring.",
        "In a lab.",
        "To test a theory.",
        "پرسش با When دربارهٔ زمان است.",
      ],
      [
        "How often does " + who + " review the " + topic + " data?",
        "Twice a month.",
        "For two hours.",
        "Two months ago.",
        "پرسش How often دربارهٔ دفعات تکرار است، نه مدت یا تاریخ.",
      ],
    ],
  }[f.cat];
  let [question, answer, wrong1, wrong2, why] =
    variants && i % (variants.length + 1)
      ? variants[(i % (variants.length + 1)) - 1]
      : row;

  if (question.includes("___") && i % 3 === 1) {
    const frame = question;
    [answer, wrong1, wrong2] = [answer, wrong1, wrong2].map((x) =>
      frame.replace("___", x),
    );
    question = "Choose the correct completion: " + frame;
  }
  let context =
    f.cat === "listening"
      ? "We were booked into room " +
        n +
        ". Sorry, that has changed. Please come to room " +
        (n + 1) +
        ". Room " +
        (n + 2) +
        " is closed."
      : "";
  if (f.cat === "listening" && i % 2) {
    context =
      "For the " +
      topic +
      " workshop, the standard fee is " +
      n +
      " pounds. Students pay just " +
      (n - 4) +
      " pounds. The optional lunch costs five pounds extra.";
    question =
      "How much does a student pay for the " +
      topic +
      " workshop without lunch, in pounds?";
    answer = String(n - 4);
    wrong1 = String(n);
    wrong2 = String(n + 1);
    why = "هزینهٔ دانشجویی را بشنو و هزینهٔ اختیاری ناهار را به آن اضافه نکن.";
  }
  return { question, answer, wrong1, wrong2, why, context };
}
