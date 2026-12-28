import rolesRaw from "../../data/functionRoles.txt?raw";
export const functionRoles = rolesRaw
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const [word, pos, level, fa, example] = line.split("|");
    return { word, pos, level, fa, example, profile: "CEFR-J" };
  });
const functionPositions = new Set([
  "determiner",
  "modal auxiliary",
  "conjunction",
  "preposition",
]);
import repaired from "../../data/usageRepairs.txt?raw";
import focusRaw from "../../data/oxfordFocus.txt?raw";
import contrastRaw from "../../data/senseContrast.txt?raw";
export const contrasts = new Map(
  contrastRaw
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [key, pos, fa, example] = line.split("|");
      return [key, { pos, fa, example }] as const;
    }),
);
export const focusSenses = new Map(
  focusRaw
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [word, pos, level, fa, phrase, one, two, profile, other] =
        line.split("|");
      return [
        word,
        { pos, level, fa, phrase, examples: [one, two], profile, other },
      ] as const;
    }),
);
import geography from "../../data/geography.txt?raw";
export const places = new Map(
  geography
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [display, fa, phrase, ...examples] = line.split("|");
      return [
        display.toLowerCase(),
        { display, fa, phrase, examples },
      ] as const;
    }),
);
import cambridge from "../../data/cambridgeUsage.txt?raw";
export const checkedSenses = new Map(
  cambridge
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [word, pos, level, fa, phrase, ...examples] = line.split("|");
      return [word, { pos, level, fa, phrase, examples }] as const;
    }),
);
export const revisedUsage = new Map(
  repaired
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [key, fa, phrase, ...examples] = line.split("|");
      return [key, { fa, phrase, examples }];
    }),
);
import { type Word, fold, lexicon } from "./lexicon";
import foundation from "../../data/foundationWords.txt?raw";
import plus from "../../data/academicPairs.txt?raw";
export const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const tags = {
  food: "خوراک",
  drink: "نوشیدنی",
  body: "بدن",
  clothing: "پوشاک",
  home: "خانه",
  animal: "جانوران",
  plant: "گیاهان",
  nature: "طبیعت و محیط زیست",
  vehicle: "وسایل نقلیه",
  tool: "ابزار",
  family: "خانواده",
  person: "افراد",
  profession: "مشاغل",
  relationship: "روابط",
  emotion: "احساسات",
  society: "جامعه",
  place: "مکان",
  country: "کشورها",
  city: "شهر",
  travel: "سفر",
  work: "کار",
  school: "آموزش",
  sport: "ورزش",
  arts: "هنر",
  religion: "مذهب",
  media: "رسانه",
  health: "سلامت",
  science: "علم و پژوهش",
  technology: "فناوری",
  time: "زمان",
  money: "اقتصاد و پول",
  quality: "ویژگی‌ها",
  action: "کنش‌ها",
  abstract: "مفاهیم انتزاعی",
  event: "رویدادها",
  expressions: "عبارت‌ها",
  grammar: "واژه‌های دستوری",
  general: "عمومی",
  personal: "واژه‌های من",
  writing: "رایتینگ آکادمیک",
};
const lessons = {
  33: "family",
  34: "family",
  35: "relationship",
  36: "school",
  37: "school",
  38: "health",
  39: "home",
  40: "school",
  42: "relationship",
  43: "travel",
  44: "society",
  45: "nature",
  46: "science",
  48: "technology",
  49: "technology",
  50: "money",
  51: "city",
  52: "nature",
  54: "nature",
  55: "work",
  56: "society",
  57: "media",
  58: "arts",
  60: "school",
  61: "science",
  62: "writing",
  63: "writing",
  64: "writing",
  66: "expressions",
};
const source = (topic) =>
  Number(Object.keys(lessons).find((i) => lessons[i] === topic) || 60);
export function makeBank(
  course,
  pack: any[],
  review: Record<string, any> = {},
  local: Record<string, any> = {},
) {
  const by = new Map<string, Word>();
  for (const e of lexicon(course))
    by.set(fold(e.word), {
      ...e,
      level: e.lesson < 37 ? "A2" : e.lesson < 46 ? "B1" : "B2",
      estimated: true,
      topics: [lessons[e.lesson] || "general"],
      academic: [61, 62, 63].includes(e.lesson),
    });
  for (const row of pack) {
    const {
      word,
      level,
      topics,
      senses,
      forms,
      ipa,
      collocations,
      academic,
      estimated,
    } = row;
    const first = senses[0];
    const existing = by.get(fold(word));
    const data = {
      forms,
      ipa,
      collocations,
      level,
      estimated: !!estimated,
      academic: academic || existing?.academic,
    };
    if (existing) {
      Object.assign(existing, data, {
        senses,
        topics: [...new Set([...existing.topics, ...topics])],
      });
    } else
      by.set(fold(word), {
        ...data,
        word,
        topics,
        lesson: source(topics[0]),
        fromPack: true,
        fa: first.fa,
        pos: first.pos,
        examples: [first.example],
        family: first.family,
        syn: first.syn,
        ant: first.ant,
        definition: first.definition,
        senses: senses.slice(1),
      });
  }
  for (const line of foundation.trim().split(/\r?\n/)) {
    const [level, word, fa, pos, family, phrase, ...examples] = line.split("|");
    const prev = ["he", "it"].includes(word) ? undefined : by.get(fold(word));
    const old = prev
      ? [
          {
            fa: prev.fa,
            definition: prev.definition,
            example: prev.examples[0],
            pos: prev.pos,
            syn: prev.syn,
            ant: prev.ant,
            family: prev.family,
          },
        ]
      : [];
    by.set(fold(word), {
      ...prev,
      word,
      fa,
      pos,
      family,
      phrase,
      examples,
      level,
      estimated: true,
      topics: prev?.topics || ["general"],
      core: true,
      fromPack: false,
      definition: undefined,
      syn: undefined,
      ant: undefined,
      senses: [...old, ...(prev?.senses || [])],
      lesson: prev?.lesson ?? 0,
    });
  }
  for (const line of plus.trim().split(/\r?\n/)) {
    const [topic, word, fa, pos, syn, ant, family, phrase, ...examples] =
      line.split("|");
    const prev = by.get(fold(word));
    const old = prev?.fromPack
      ? [
          {
            fa: prev.fa,
            definition: prev.definition,
            example: prev.examples[0],
            pos: prev.pos,
            syn: prev.syn,
            ant: prev.ant,
            family: prev.family,
          },
        ]
      : [];
    by.set(fold(word), {
      ...prev,
      word,
      fa,
      pos,
      syn,
      ant,
      family,
      phrase,
      examples: [
        ...new Set([
          ...examples,
          ...(prev?.fromPack ? [] : prev?.examples || []),
        ]),
      ],
      level: prev?.level || "C1",
      estimated: prev?.estimated ?? true,
      topics: [...new Set([topic, ...(prev?.topics || [])])],
      academic: true,
      plus: true,
      fromPack: false,
      definition: undefined,
      senses: [...old, ...(prev?.senses || [])],
      lesson: prev?.lesson || source(topic),
    });
  }
  return [...by.values()].map((w) => {
    const audit = review[w.word];
    if (!audit) return indexWord(w);
    if (audit.fix || audit.preferred != null) {
      const old = {
        fa: w.fa,
        pos: w.pos,
        example: w.examples[0],
        definition: w.definition,
        syn: w.syn,
        ant: w.ant,
        family: w.family,
      };
      if (audit.preferred != null) {
        const senses = w.senses.slice();
        const [chosen] = senses.splice(audit.preferred, 1);
        w.senses = [old, ...senses];
        Object.assign(w, {
          fa: chosen.fa,
          pos: chosen.pos,
          definition: chosen.definition,
          syn: chosen.syn,
          ant: chosen.ant,
          family: chosen.family,
          examples: [chosen.example],
        });
      } else if (w.fa !== audit.fix.fa || w.pos !== audit.fix.pos) {
        w.senses = [
          ...(["dog", "fly", "pm", "smith", "barber", "plate", "grey"].includes(
            w.word,
          )
            ? []
            : [old]),
          ...(w.senses || []),
        ];
        w.family = undefined;
        w.definition = undefined;
        w.ant = undefined;
        w.syn = undefined;
      }
      if (audit.fix) Object.assign(w, audit.fix);
    }
    if (audit.topic) w.topics = [audit.topic];
    if (w.senses) {
      w.senses = w.senses.filter(
        (s) =>
          !/[\u0590-\u05ff\u0900-\u0fff\u0400-\u04ff\u4e00-\u9fff]/.test(
            s.fa,
          ) && s.fa !== w.fa,
      );
    }
    w.audit = audit;
    w.estimated = !audit.profile;
    if (audit.level) w.level = audit.level;
    const q = local[w.word];
    if (q) {
      const a = (w.audit = { ...audit, local: q });
      if (q.direct) {
        a.level = w.level = q.direct[0];
        a.profile = q.direct[1];
        w.estimated = false;
        if (a.compare?.[1] === w.level) delete a.compare;
        delete a.other;
      } else if (q.reset) {
        w.estimated = true;
        delete a.profile;
      } else if (q.estimate) w.level = q.estimate;
      if (q.edit) {
        const samePos = w.pos === q.edit.pos;
        Object.assign(w, q.edit, {
          definition: undefined,
          syn: undefined,
          ant: undefined,
          family: samePos ? w.family : undefined,
          senses: [],
          forms: samePos ? w.forms : undefined,
        });
        delete a.preferred;
        delete a.match;
        a.fix = q.edit;
        if (q.shared) a.match = true;
        const revisedTopics = {
          tablet: "technology",
          web: "technology",
          battery: "technology",
          hardware: "technology",
          bath: "home",
          lunch: "food",
          wine: "drink",
          tabletPC: "technology",
          marketing: "work",
          participation: "society",
          strategy: "work",
          division: "general",
          cricket: "sport",
          exercise: "sport",
          christmas: "religion",
          islam: "religion",
          biology: "science",
          breath: "body",
          mum: "family",
          men: "person",
          jacket: "clothing",
          pedal: "vehicle",
          behind: "place",
          off: "general",
          over: "general",
          out: "general",
          down: "general",
          steep: "quality",
          virtual: "technology",
          excuse: "general",
          range: "general",
          baseline: "science",
          classic: "arts",
          tech: "technology",
          boil: "food",
          freeze: "food",
          impress: "action",
          employ: "work",
          grab: "action",
          rap: "arts",
        };
        if (revisedTopics[w.word]) w.topics = [revisedTopics[w.word]];
        else if (q.edit.pos === "proper noun")
          w.topics = [w.word === "john" ? "person" : "place"];
        if (
          q.edit.pos === "modal verb" ||
          q.edit.pos === "determiner" ||
          q.edit.pos === "pronoun" ||
          q.edit.pos === "preposition"
        )
          w.topics = ["general"];
      }
      if (q.wiki && !a.match) a.match = q.wiki;
      if (q.dropOriginal)
        w.collocations = w.collocations?.filter(
          (_, i) => !q.dropOriginal.includes(i),
        );
      if (q.dropSenses)
        w.senses = w.senses?.filter((_, i) => !q.dropSenses.includes(i));
      if (q.dropExamples)
        a.usage = a.usage?.filter(([id]) => !q.dropExamples.includes(id));
      if (q.dropPairs)
        a.chunks = a.chunks?.filter(
          ([phrase]) => !q.dropPairs.includes(phrase),
        );
      if (!a.chunks?.length) delete a.chunks;
      if (!a.usage?.length) delete a.usage;
    }
    const revision = revisedUsage.get(w.word);
    if (revision) {
      // A lookup for a previous gloss is not confirmation of the rewritten gloss.
      if (revision.fa !== w.fa) w.audit = { ...w.audit, match: undefined };
      Object.assign(w, revision);
    }
    const focus = focusSenses.get(w.word);
    if (focus && w.estimated) {
      const { profile, other, ...content } = focus;
      const grammatical = functionPositions.has(focus.pos);
      const variants = grammatical
        ? functionRoles.filter((r) => r.word === w.word)
        : (w.senses || []).filter(
            (s) => s.pos === focus.pos && s.fa !== focus.fa && s.example,
          );
      if (contrasts.has(w.word)) variants.unshift(contrasts.get(w.word));
      const topic = grammatical
        ? "grammar"
        : (
            {
              marine: "nature",
              deforestation: "nature",
              working: "work",
              drunk: "health",
              underground: "travel",
              depressed: "emotion",
              homeless: "society",
              humanitarian: "society",
              capitalist: "money",
              communist: "society",
              socialist: "society",
              feminist: "society",
              lesbian: "relationship",
            } as Record<string, string>
          )[w.word] || (focus.pos === "verb" ? "action" : "quality");
      Object.assign(w, content, {
        estimated: false,
        topics: [topic],
        senses: variants,
        definition: undefined,
        ipa: undefined,
        syn: undefined,
        ant: undefined,
        family: undefined,
        forms:
          focus.pos === "verb"
            ? {
                associate: ["associates", "associated", "associating"],
                bind: ["binds", "bound", "binding"],
                expose: ["exposes", "exposed", "exposing"],
                drag: ["drags", "dragged", "dragging"],
              }[w.word]
            : undefined,
        collocations: undefined,
      });
      w.audit = {
        ...w.audit,
        level: focus.level,
        profile,
        other: undefined,
        compare: other
          ? [other.startsWith("C") ? "Octanove" : "CEFR-J", other]
          : undefined,
        focus: true,
        preferred: undefined,
        match: undefined,
      };
    }
    const checked = checkedSenses.get(w.word);
    if (checked && w.estimated && w.pos === checked.pos) {
      w.audit = {
        ...w.audit,
        profile: "Cambridge Dictionary",
        level: checked.level,
        match: checked.fa === w.fa ? w.audit.match : undefined,
        senseUrl:
          "https://dictionary.cambridge.org/dictionary/english/" + w.word,
      };
      Object.assign(w, checked, { estimated: false });
    }
    const place = places.get(w.word);
    if (place && w.pos === "noun") {
      w.audit = {
        ...w.audit,
        match: undefined,
        local: { ...w.audit.local, hold: "reference" },
      };
      Object.assign(w, place, {
        topics: ["place"],
        pos: "proper noun",
        syn: undefined,
        ant: undefined,
        forms: undefined,
        family: undefined,
        definition: undefined,
        collocations: undefined,
      });
    }
    if (focus || place || checked || revision) {
      w.audit = {
        ...w.audit,
        editorial: true,
        local: { ...w.audit.local, shared: undefined, wiki: undefined },
      };
    }
    return indexWord(w);
  });
}
export function indexWord(w: Word) {
  w.search = fold(
    [
      w.word,
      w.fa,
      w.family,
      w.phrase,
      w.syn,
      w.ant,
      ...(w.forms || []),
      ...(w.audit?.chunks?.map((x) => x[0]) || []),
      ...w.examples,
      ...(w.collocations?.map((x) => x[0]) || []),
      ...(w.senses?.map((s) =>
        [s.fa, s.syn, s.ant, s.family, s.example].join(" "),
      ) || []),
    ].join(" "),
  );
  return w;
}
export function personalWords(base: Word[], personal: Word[] = []) {
  if (!personal.length) return base;
  const by = new Map(base.map((w) => [fold(w.word), w]));
  for (const row of personal) {
    const prior = by.get(fold(row.word));
    const extra = prior
      ? [
          {
            fa: prior.fa,
            pos: prior.pos,
            example: prior.examples[0],
            definition: prior.definition,
            syn: prior.syn,
            ant: prior.ant,
            family: prior.family,
          },
          ...(prior.senses || []),
        ]
      : [];
    by.set(
      fold(row.word),
      indexWord({
        ...row,
        audit: prior?.audit,
        display: prior?.display,
        academic: prior?.academic,
        core: prior?.core,
        plus: prior?.plus,
        personal: true,
        senses: extra,
        ipa: prior?.ipa,
        collocations: prior?.collocations,
        forms: prior?.forms,
        estimated:
          row.estimated ??
          (!!row.generated ||
            !prior ||
            !!prior.estimated ||
            prior.level !== row.level),
        topics: [
          ...new Set([
            "personal",
            ...(row.topics || []),
            ...(prior?.topics || []),
          ]),
        ],
      }),
    );
  }
  return [...by.values()];
}
export function custom(s, all, input) {
  const word = input.word.trim().replace(/\s+/g, " "),
    fa = input.fa.trim();
  if (
    !word ||
    !fa ||
    !/[a-zA-Z]/.test(word) ||
    Object.hasOwn(Object.prototype, word) ||
    word.length > 120 ||
    fa.length > 300
  )
    return null;
  const old = all.find((w) => fold(w.word) === fold(word));
  const key = old?.word || word;
  const row: Word = {
    word: key,
    fa,
    generated: input.generated,
    pos: input.pos,
    level: input.level || "B1",
    lesson: old?.lesson ?? source(input.topic),
    topics: [input.topic || "general"],
    personal: true,
    family: input.family,
    syn: input.syn,
    ant: input.ant,
    phrase: input.phrase,
    examples: input.example
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean),
  };
  s.personalWords = [
    row,
    ...(s.personalWords || []).filter((w) => fold(w.word) !== fold(key)),
  ];
  s.cards[key] = {
    ...s.cards[key],
    idx: row.lesson,
    lex: true,
    fa,
    back: row.examples[0] || row.phrase || "",
  };
  s.lastWord = key;
  return row;
}
