// Parallel contexts for retrieval after a learner has seen the basic cue.
export function transfer(cat, site, field, n, t, variant) {
  const where = "in " + site;
  const scope =
    t === 7
      ? "Despite objections from colleagues, the researchers"
      : "The researchers";
  let context = "";
  const pairs = {
    agreement: [
      [
        "Each of the surveys " + where + " ___ a different group.",
        "covers",
        "cover",
        "covering",
        "هستهٔ فاعل each مفرد است و فعل سوم شخص می‌خواهد.",
      ],
      [
        "The findings of the " +
          field +
          " survey ___ consistent with earlier work.",
        "are",
        "is",
        "be",
        "فاعل findings جمع است. واژهٔ survey به اسم دیگری وابسته است.",
      ],
    ],
    tense: [
      [
        "Since the " +
          site +
          " office opened, staff members ___ three reports so far.",
        "have issued",
        "has issued",
        "will issue",
        "بازه با since شروع می‌شود و so far آن را تا اکنون ادامه می‌دهد. فاعل جمع است.",
      ],
      [
        "By this time next year, " + site + " ___ the project.",
        "will have finished",
        "has finished",
        "had finished",
        "تکمیل شدن تا زمان مشخصی در آینده با آیندهٔ کامل بیان می‌شود.",
      ],
    ],
    auxiliary: [
      [
        "How often does the " + site + " committee ___?",
        "meet",
        "meets",
        "met",
        "does شخص و زمان را نشان می‌دهد. پس از فاعل فعل پایه را انتخاب کن.",
      ],
      [
        "Why has the " + field + " team not ___ its findings yet?",
        "published",
        "publish",
        "publishes",
        "بعد از has در حال کامل شکل سوم لازم است.",
      ],
    ],
    order: [
      [
        "After ‘Only then’, which continuation fits the " + site + " report?",
        "did the pattern emerge.",
        "the pattern did emerge.",
        "did emerge the pattern.",
        "پس از Only then وارونگی با فعل کمکی لازم است.",
      ],
      [
        "Which is a standard embedded question about " + field + "?",
        "We asked how the study began.",
        "We asked how did the study begin.",
        "We asked how began the study.",
        "در سؤال غیرمستقیم ترتیب عادی فاعل و فعل را حفظ کن.",
      ],
    ],
    articles: [
      [
        "The " +
          site +
          " visitors saw a model and a map. ___ map was printed in colour. Refer back to that map.",
        "The",
        "An",
        "A",
        "در اشارهٔ دوم به همان نقشه از the استفاده می‌شود.",
      ],
      [
        "The " +
          field +
          " seminar lasted ___ hour and a half. Use an indefinite article.",
        "an",
        "a",
        "the",
        "حرف h در hour تلفظ نمی‌شود. صدای اول مصوت است.",
      ],
    ],
    number: [
      [
        "The " + field + " team collected several ___ of evidence.",
        "pieces",
        "piece",
        "evidences",
        "evidence غیرقابل‌شمارش است. several به واحد شمارش جمع نیاز دارد.",
      ],
      [
        "Only one of the proposed " +
          site +
          " ___ was tested. Use the plural of hypothesis.",
        "hypotheses",
        "hypothesises",
        "hypothesis",
        "بعد از one of مجموعه‌ای جمع می‌آید. جمع hypothesis برابر hypotheses است.",
      ],
    ],
    preposition: [
      [
        "The report distinguishes ___ access and actual use " + where + ".",
        "between",
        "among",
        "of",
        "در ساخت distinguish between X and Y از between استفاده کن.",
      ],
      [
        "The " + field + " results differ ___ those obtained last year.",
        "from",
        "of",
        "with",
        "برای مقایسهٔ یافته‌ها با مجموعه‌ای دیگر، ساخت differ from را به کار ببر.",
      ],
    ],
    wordform: [
      [
        "The revised " + site + " estimate is more ___ than the initial one.",
        "reliable",
        "reliably",
        "reliability",
        "بعد از is more صفت مناسب برای مقایسهٔ دو برآورد لازم است.",
      ],
      [
        "The team assessed the ___ of a new " + field + " programme.",
        "feasibility",
        "feasible",
        "feasibly",
        "جای خالی بین the و of به اسم نیاز دارد.",
      ],
    ],
    vocabulary: [
      [
        scope + " ___ a survey " + where + ".",
        "conducted",
        "committed",
        "performed to",
        "ترکیب conduct a survey به اجرای نظرسنجی اشاره دارد.",
      ],
      [
        "The " + field + " team set out to ___ a gap in the literature.",
        "fill",
        "pour",
        "grow",
        "در توصیف رفع خلأ پژوهشی از fill a gap استفاده کن.",
      ],
    ],
    spelling: [
      [
        "Which spelling belongs in a " + site + " research proposal?",
        "independent",
        "independant",
        "indipendent",
        "پایان independent به صورت ent نوشته می‌شود.",
      ],
      [
        "Select the standard spelling for the " + field + " report.",
        "occurrence",
        "occurence",
        "ocurrence",
        "در occurrence هر دو حرف c و r تکرار شده‌اند.",
      ],
    ],
    punctuation: [
      [
        "A single researcher " +
          where +
          " owns the notes. Which phrase is correct?",
        "the researcher's notes",
        "the researchers' notes",
        "the researchers notes",
        "برای یک مالک مفرد، نشانهٔ مالکیت قبل از s می‌آید.",
      ],
      [
        "Select the correct contrast in the " + field + " report.",
        "Although costs fell, demand rose.",
        "Although costs fell demand, rose.",
        "Although, costs fell demand rose.",
        "ویرگول را در پایان بند وابسته و پیش از بند اصلی بگذار.",
      ],
    ],
    meaning: [
      [
        "At least " +
          n +
          " people attended the " +
          field +
          " seminar. What must be true?",
        "Attendance was no lower than " + n + ".",
        "Exactly " + n + " attended.",
        "Fewer than " + n + " attended.",
        "حداقل شامل خود مرز و اعداد بزرگ‌تر است و مقدار دقیق را تعیین نمی‌کند.",
      ],
      [
        "In " + site + ", only some routes changed. What follows?",
        "At least one route remained unchanged.",
        "Every route changed.",
        "No routes changed.",
        "only some یعنی بخشی تغییر کرده و بخشی ثابت مانده است.",
      ],
    ],
    task: [
      [
        "A " +
          site +
          " essay asks for causes only. Which opening directly addresses this?",
        "Two factors explain the decline.",
        "I propose two new policies.",
        "The decline had two consequences.",
        "علت را از راهکار و پیامد جدا کن.",
      ],
      [
        "A " + field + " chart gives two dates. Which statement compares them?",
        "The share was higher in June than in May.",
        "The June figure was 12%.",
        "May was the first month shown.",
        "فقط گزینه‌ای که رابطهٔ دو زمان را بیان می‌کند مقایسه انجام می‌دهد.",
      ],
    ],
    other: [
      [
        "The " +
          site +
          " study suggests an association. Which verb avoids claiming certainty?",
        "may indicate",
        "proves",
        "guarantees",
        "برای بیان احتمال از may استفاده کن.",
      ],
      [
        "Neither explanation of the " +
          field +
          " trend ___ convincing. Use formal singular agreement.",
        "is",
        "are",
        "be",
        "در کاربرد رسمی مفرد، neither explanation فعل مفرد می‌گیرد.",
      ],
    ],
  };
  if (cat === "reading" || cat === "listening") {
    const audio = cat === "listening";
    const intro = audio
      ? "Before the " +
        site +
        " field trip, I need to clarify our arrangements. "
      : "The " + site + " field study involved two teams of volunteers. ";
    const a = "the museum";
    const b = "the harbour";
    context =
      intro +
      "The original plan was for both teams to start at " +
      a +
      ". " +
      (t > 5
        ? "Several participants suggested the library because there is a bus stop nearby. The organisers decided against it because of building work. "
        : "") +
      "The revised plan sends the first team to " +
      b +
      ". The second team will still start at " +
      a +
      "." +
      (t === 7
        ? " Both groups will finish at the library, where they can use the side entrance after midday. The change to the starting point applies only to the first team, not to everyone taking part."
        : "");
    const first = variant === 0;
    return {
      context,
      question:
        "Where will the " +
        (first ? "first" : "second") +
        " " +
        site +
        " team begin?",
      answer: first ? b : a,
      wrong1: first ? a : b,
      wrong2: "the library",
      ...(!audio ? { wrong3: "the town hall" } : {}),
      why: "محل شروع گروه اول تغییر کرد و گروه دوم در محل اولیه ماند. شمارهٔ گروه و تفاوت شروع با پایان را بررسی کن.",
    };
  }
  const [question, answer, wrong1, wrong2, why] = pairs[cat][variant];
  return { question, answer, wrong1, wrong2, why, context };
}
