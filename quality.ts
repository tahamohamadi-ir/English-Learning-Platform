import { transfer } from "./transfer";
import { bank } from "./practiceBank";

export function difficulty(f, mock) {
  const part = f.cat === "listening" ? 0 : f.cat === "reading" ? 1 : -1;
  const raw = mock?.raw?.[part];
  const score = mock?.scores?.[part];
  const valid = part >= 0 && Number.isInteger(raw) && raw >= 0 && raw <= 40;
  const anchor = valid
    ? raw >= 30
      ? 7
      : raw >= 23
        ? 6
        : 5
    : score >= 7
      ? 7
      : score >= 6
        ? 6
        : 5;
  const stage = f.level >= 4 ? 7 : f.level >= 2 ? 6 : 5;
  const target = Math.max(stage, anchor);
  return {
    target,
    basis: valid ? raw + "/40" : score > 0 ? "Band " + score : "",
  };
}
const sites = [
  "Westport",
  "Northbridge",
  "Brookfield",
  "Stonehaven",
  "Elmsford",
  "Redcliffe",
  "Woodhaven",
  "Eastbank",
  "Greenhill",
  "Highbury",
  "Millbrook",
  "Ashford",
  "Kingsford",
  "Bayview",
  "Southgate",
  "Clifton",
];
const fields = [
  "housing",
  "transport",
  "energy",
  "literacy",
  "health",
  "employment",
  "tourism",
  "education",
  "migration",
  "biodiversity",
  "recycling",
  "farming",
  "trade",
  "water",
  "safety",
  "nutrition",
];
function build(f, i, setting = 0) {
  const t = f.target || 5,
    advanced = t === 7;
  const site = sites[(i + setting * 3) % sites.length];
  const field = fields[(i * 5 + Math.floor(i / 16) + setting) % fields.length];

  const venue = ["research centre", "campus", "civic centre", "office"][
    setting
  ];
  const n = 20 + ((i * 7) % 61);
  if (i % 4 >= 2) return transfer(f.cat, site, field, n, t, (i % 4) - 2);
  let context = "";
  function item(question, answer, wrong1, wrong2, why) {
    const fourth =
      t === 5
        ? i % 2
          ? "August"
          : "Private consultants"
        : t === 6
          ? i % 2
            ? "To shorten the questionnaire"
            : null
          : i % 2
            ? "Both reports attributed the change solely to booking."
            : "Neither survey sampled current users.";
    return {
      question,
      answer,
      wrong1,
      wrong2,
      why,
      context,
      ...(f.cat === "reading" && fourth ? { wrong3: fourth } : {}),
    };
  }
  if (f.cat === "reading") {
    const survey =
      "A survey in " + site + " examined local " + field + " services.";
    if (t === 5) {
      if (i % 2) {
        context =
          survey +
          " The team contacted households by post in June. Only residents who returned the form by the end of July were included. The findings were published in September.";
        return item(
          "In which month did the " + site + " survey close?",
          "July",
          "June",
          "September",
          "پایان مهلت تحویل در ژوئیه بود. ژوئن زمان ارسال و سپتامبر زمان انتشار است.",
        );
      }
      context =
        survey +
        " The council paid for printing, while volunteers distributed forms. An independent team from the university checked the figures before the council released its report.";
      return item(
        "Who verified the figures for " + site + "?",
        "University researchers",
        "Council staff",
        "Local volunteers",
        "معادل verified در متن checked است. تأمین هزینه و توزیع فرم با بررسی ارقام فرق دارد.",
      );
    }
    if (t === 6) {
      if (i % 2) {
        context =
          survey +
          " Although invitations went to every household, only people with internet access could submit responses. The organisers acknowledged that this might exclude some older residents. In a second round, they left paper copies in local libraries, but kept the online form open as well.";
        return item(
          "Why were printed forms introduced in " + site + "?",
          "To reach people unable to respond online",
          "To replace the online survey entirely",
          "To limit participation to older residents",
          "نسخهٔ کاغذی مانع دسترسی را کم می‌کند. فرم آنلاین باز ماند و محدودیت سنی مطرح نشد.",
        );
      }
      context =
        survey +
        " In the pilot, volunteers recorded how often each centre was visited. They did not record the ages of visitors. A later report recommended collecting age data in future, but the council has not announced whether it will adopt that recommendation.";
      return item(
        "The " +
          site +
          " council has agreed to collect age data in the next round. True, False or Not Given?",
        "Not Given",
        "False",
        "True",
        "پیشنهاد ثبت سن با پذیرش پیشنهاد فرق دارد. متن تصمیم شورا را اعلام نمی‌کند و رد شدن پیشنهاد را هم نمی‌گوید.",
      );
    }
    if (i % 2) {
      context =
        survey +
        " The initial report attributed shorter queues to the new booking system. Its authors compared waiting times in May, before the launch, with those in August. A subsequent audit found that the number of staff on duty had doubled in June. As neither change was tested in isolation, the auditors advised against assigning the improvement to either intervention alone. Both reports used exactly the same waiting-time records.";
      return item(
        "Which conclusion about " + site + " is supported by both accounts?",
        "Waiting times declined over the study period.",
        "Staffing was the sole reason for the improvement.",
        "The booking system had no effect at all.",
        "کاهش زمان انتظار در هر دو گزارش مشترک است. تغییر هم‌زمان تعداد کارکنان اجازهٔ تعیین علت واحد یا رد کامل اثر سامانه را نمی‌دهد.",
      );
    }
    context =
      survey +
      " The proportion of respondents reporting satisfaction rose from 54 to 68 per cent. The first survey drew a random sample from the entire district, whereas the follow-up recruited only people who had renewed their membership. The authors noted that dissatisfied users might have left before the second survey. Although the questionnaires were identical, the authors cautioned against treating the difference as evidence of a change among all district residents.";
    return item(
      "Which feature most limits the comparison in " + site + "?",
      "The second sample excludes former members.",
      "Different wording was used in the two surveys.",
      "The follow-up included no returning users.",
      "ابزار سنجش ثابت بود اما ترکیب نمونه تغییر کرد. کسانی که عضویت را تمدید نکردند در مرحلهٔ دوم غایب بودند.",
    );
  }
  if (f.cat === "listening") {
    const a = String(n),
      b = String(n + 3),
      c = String(n + 6);
    if (t === 5) {
      context =
        "Welcome to the " +
        field +
        " workshop at the " +
        site +
        " " +
        venue +
        ". Your invitation says room " +
        a +
        ", but the projector there has stopped working. Please go to room " +
        b +
        " instead. Room " +
        c +
        " is for staff only.";
      return item(
        "Which room is the " + site + " workshop in now?",
        b,
        a,
        c,
        "شمارهٔ بعد از instead جایگزین شمارهٔ دعوت‌نامه شده است. اتاق آخر مخصوص کارکنان است.",
      );
    }
    if (t === 6) {
      context =
        "About the " +
        field +
        " course at the " +
        site +
        " " +
        venue +
        ", the fee on the website is " +
        c +
        " pounds. That's the standard rate. We used to charge students " +
        b +
        " pounds, but a new grant has brought their fee down to " +
        a +
        " pounds this term. Just remember to bring your student card when you register.";
      return item(
        "How much does a student pay this term in " +
          site +
          "? Give the amount in pounds.",
        a,
        b,
        c,
        "نرخ معمول، نرخ دانشجویی قبلی و مبلغ جدید را تفکیک کن. عبارت this term به نرخ پس از کمک‌هزینه اشاره دارد.",
      );
    }
    if (i % 2) {
      context =
        "When I chose the " +
        site +
        " " +
        field +
        " project, people assumed it was because I grew up nearby. Actually, I hardly know the place. My supervisor also mentioned the possibility of a travel grant, but that came up well after I had committed to the project. What really persuaded me was the chance to compare the original interview recordings with the published summaries. Very few researchers have been able to work with both.";
      return item(
        "What originally motivated the researcher to choose " + site + "?",
        "Access to two forms of evidence",
        "The offer of financial support",
        "A detailed knowledge of the area",
        "عبارت what really persuaded me دلیل انتخاب را معرفی می‌کند. کمک‌هزینه بعداً مطرح شد و گوینده آشنایی زیاد را رد می‌کند.",
      );
    }
    context =
      "Before we finish, let's settle how we'll present the " +
      site +
      " " +
      field +
      " study. I know I originally suggested showing every interview in a short video. We've got permission to use the footage, so privacy isn't the issue. The problem is that even the edited clips would take up most of our ten minutes. We'll put the video online instead and use a single diagram in the talk. That leaves time for questions.";
    return item(
      "Why will the " + site + " presentation use a diagram instead of video?",
      "To allow time for discussion",
      "To comply with restrictions on filming",
      "To avoid publishing the interviews online",
      "مجوز گرفته شده و ویدئو آنلاین خواهد بود. محدودیت زمان ارائه و فرصت پرسش دلیل تغییر است.",
    );
  }
  if (t === 5) return bank({ ...f, tries: i + setting * 5 });
  const report = "the " + site + " " + field + " report";
  const intro = advanced ? "Although the original figures were disputed, " : "";
  const head = advanced ? "the" : "The";
  const row = {
    agreement: [
      intro +
        head +
        " list of proposals in " +
        report +
        " ___ two new measures.",
      "includes",
      "include",
      "including",
      "هستهٔ فاعل list است. فاصلهٔ زیاد تا فعل و جمع بودن proposals نباید روی تطابق اثر بگذارد.",
    ],
    tense: [
      "By the time " +
        report +
        " was released, the review team ___ its work two weeks earlier.",
      "had completed",
      "has completed",
      "will complete",
      "اتمام بررسی پیش از انتشار در گذشته رخ داده است. گذشتهٔ کامل ترتیب را مشخص می‌کند.",
    ],
    auxiliary: [
      "Why did the authors of " + report + " not ___ the pilot data?",
      "publish",
      "published",
      "publishes",
      "زمان گذشته روی did است. حتی با فاصلهٔ زیاد، فعل اصلی به صورت پایه می‌آید.",
    ],
    order: [
      "Which is a standard indirect question about " + report + "?",
      "Could you explain why the estimate fell?",
      "Could you explain why did the estimate fall?",
      "Could you explain why fell the estimate?",
      "در بند پرسشی غیرمستقیم، why با فاعل و سپس فعل می‌آید.",
    ],
    articles: [
      "Choose the indefinite article. The team behind " +
        report +
        " proposed ___ " +
        (i % 2 ? "unusual" : "uniform") +
        " approach.",
      i % 2 ? "an" : "a",
      "the",
      i % 2 ? "a" : "an",
      "صدای آغازین unusual مصوت و صدای آغازین uniform مانند y است. سؤال حرف تعریف نامعین می‌خواهد.",
    ],
    number: [
      "The appendix to " + report + " specifies three selection ___.",
      "criteria",
      "criterion",
      "criterias",
      "جمع criterion در این کاربرد criteria است. افزودن s به شکل جمع لازم نیست.",
    ],
    preposition: [
      "The authors of " +
        report +
        " attributed the change ___ a revised sampling method.",
      "to",
      "for",
      "with",
      "در ساخت attribute X to Y، عامل توضیح‌دهنده بعد از to می‌آید.",
    ],
    wordform: [
      "The conclusions of " + report + " remain ___ despite the larger sample.",
      "tentative",
      "tentatively",
      "tentativeness",
      "بعد از فعل ربطی remain صفت برای توصیف conclusions لازم است.",
    ],
    vocabulary: [
      "The revised figures cast ___ on the conclusions of " + report + ".",
      "doubt",
      "doubting",
      "doubtful",
      "در ترکیب cast doubt on، اسم doubt بین فعل و حرف اضافه قرار می‌گیرد.",
    ],
    spelling: [
      "Select the correct spelling for a methods section in " + report + ".",
      "questionnaire",
      "questionaire",
      "questionnair",
      "در questionnaire دو n و در انتها e می‌آید.",
    ],
    punctuation: [
      "Which sentence avoids a comma splice in " + report + "?",
      "Costs fell. Demand rose.",
      "Costs fell, demand rose.",
      "Costs fell demand rose.",
      "برای این دو بند مستقل، نقطه کافی است. ویرگول به تنهایی آن‌ها را وصل نمی‌کند.",
    ],
    meaning: [
      "In " +
        report +
        ", participation nearly doubled. Which summary is accurate?",
      "It rose to just under twice its original level.",
      "It increased by almost 200%.",
      "It more than doubled.",
      "تقریباً دو برابر شدن یعنی افزایش اندکی کمتر از صد درصد، نه رشد دویست درصدی.",
    ],
    task: [
      "The table in " +
        report +
        " shows only annual spending. Which overview avoids speculation?",
      "Spending generally rose despite a brief dip.",
      "Rising wages caused the increase.",
      "Expenditure will double next year.",
      "فقط روند مشاهده‌شده را توصیف کن. علت و پیش‌بینی به شواهد بیشتری نیاز دارند.",
    ],
    other: [
      "Only after reading " + report + " ___ the researchers notice the error.",
      "did",
      "have",
      "were",
      "با Only after در ابتدای جمله و فعل پایهٔ notice، فعل کمکی گذشته did مناسب است.",
    ],
  }[f.cat];
  if (!row) return bank({ ...f, tries: i });
  const [q, a, b, c, why] = row;
  if (advanced && f.cat !== "agreement")
    context =
      "At the " +
      site +
      " " +
      venue +
      ", reviewers are preparing a formal summary. Use standard academic English.";
  return item(q, a, b, c, why);
}

export function canonical(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const variable = new RegExp(
  "\\b(" +
    [
      ...sites,
      ...fields,
      "maya",
      "omar",
      "lina",
      "tom",
      "ava",
      "dan",
      "rosa",
      "hana",
    ].join("|") +
    "|[0-9]+)\\b",
  "gi",
);
export const pattern = (text: string) =>
  canonical(text)
    .replace(variable, "#")
    .replace(/^choose the correct completion /, "");
export function fresh(text: string, history: string[]) {
  const x = canonical(text),
    p = pattern(text);
  if (
    !x ||
    history.some(
      (q) =>
        canonical(q).replace(/^choose the correct completion /, "") ===
        x.replace(/^choose the correct completion /, ""),
    )
  )
    return false;
  return !history.slice(-2).some((q) => {
    const y = pattern(q);
    if (y === p) return true;
    const a = new Set(p.split(" ")),
      b = new Set(y.split(" "));
    return (
      a.size >= 7 &&
      [...a].filter((v) => b.has(v)).length / new Set([...a, ...b]).size >= 0.85
    );
  });
}
export function historyFor(s, f) {
  return [
    f.example,
    ...(s.trainingHistory || []).map((x) => x.question),
    ...(f.seen || []),
    ...(s.drillSeen || []).map((x) => x.question),
  ].filter(Boolean);
}
export function pool(s, f) {
  const past = historyFor(s, f);
  const candidates = [];
  const patterns = new Set();
  const start = f.tries + (s.skippedDrills?.[f.key] || 0);
  for (let j = 0; j < 96 && candidates.length < 6; j++) {
    const i = j + start;
    const data = build(f, i);

    const shape = pattern(data.question);
    if (patterns.has(shape) || !fresh(data.question, past)) continue;
    patterns.add(shape);
    candidates.push({ data, i });
  }
  return candidates;
}
export function compose(candidates, plan, f, past) {
  const selected = candidates[plan.frame];
  if (!selected) throw Error();
  const setting = ["research", "campus", "public", "work"].indexOf(
    plan.setting,
  );
  const proposal = build(f, selected.i, setting);
  const d =
    setting >= 0 &&
    fresh(proposal.question, past) &&
    proposal.why === selected.data.why
      ? proposal
      : selected.data;
  if (
    plan.form === "editing" &&
    d.question.includes("___") &&
    !d.question.includes("Choose") &&
    !d.answer.includes(" ")
  ) {
    const complete = (x) => d.question.replace("___", x);
    return {
      ...d,
      question: "Choose the correct completion: " + d.question,
      answer: complete(d.answer),
      wrong1: complete(d.wrong1),
      wrong2: complete(d.wrong2),
    };
  }
  return d;
}

export function quizCategory(q, lesson, index) {
  if (q.type === "order") return "order";
  if (index === 68) return "reading";
  if (index === 69) return "listening";
  const tag = (q.tags || []).join(" ");
  const rules: [RegExp, string][] = [
    [/agreement/, "agreement"],
    [/preposition/, "preposition"],
    [/countability|quantity|plural/, "number"],
    [/article|determiner/, "articles"],
    [/present-|past-|stative|future-|conditions|gfi-unit-[123]$/, "tense"],
    [/modals|passive/, "auxiliary"],
    [/reported-speech|information-structure|noun-phrases/, "order"],
    [
      /adjective|adverb|nominalisation|comparative|complement-pattern|word-formation/,
      "wordform",
    ],
    [/reference|linking|relative-clauses|hedging/, "meaning"],
    [/spelling/, "spelling"],
  ];
  return (
    rules.find(([regex]) => regex.test(tag))?.[1] ||
    (lesson.chapter === "vocabulary" ? "vocabulary" : "task")
  );
}
