import { match } from "./papers";

const audioNotes: Record<string, string> = {
  "Starting time":
    "زمان قبلی شش بود. put it back by half an hour یعنی نیم ساعت دیرتر. کلاس عصر برگزار می‌شود.",
  "Number of sessions":
    "ده هفته طول بعضی دوره‌های تابستانی است. برای تعداد جلسات این دوره به عبارت this one توجه کن.",
  "Cost in pounds excluding materials":
    "مبلغ ۱۱۵ پوند شامل مواد اولیه است. سؤال فقط شهریه را می‌خواهد و actual tuition سرنخ پاسخ است.",
  "Duration in nights":
    "سفر هفت روز طول می‌کشد، اما روز آخر فقط پیاده‌روی صبحگاهی دارند. تعداد شب‌های اقامت را بنویس.",
  "Maximum group size":
    "هشت نفر تعداد معمول و ده نفر تعداد سفر قبلی است. maximum به سقف مجاز گروه اشاره دارد.",
  "Deposit per traveller in pounds":
    "مبلغ ۹۰ پوند برای دو نفر است. each و per traveller به سهم هر نفر اشاره دارند.",
  "Minimum age for volunteers":
    "گوینده شرط هجده‌سالگی را رد می‌کند. عبارت aged sixteen or over حداقل سن را مشخص می‌کند.",
  "Minutes included per journey":
    "نیم ساعت مربوط به مقررات قبلی است. بعد از now مدت رایگان جدید را می‌شنوی.",
  "How long is the film in minutes?":
    "عبارت used to مدت قدیمی را معرفی می‌کند. بعد از shortened to زمان نسخهٔ کوتاه‌شده می‌آید.",
  "Number of volunteers required in total":
    "۲۰ نفر در مطالعهٔ مقدماتی بودند. برای هر گروه جدید ۳۰ نفر لازم است. altogether مجموع دو گروه را مشخص می‌کند.",
  "Distance chosen in kilometres":
    "پنج کیلومتر برای مبتدی‌هاست. انتخاب خود گوینده بعد از I’ll take می‌آید.",
  "Date in May":
    "تاریخ روی پوستر یک هفته عقب افتاده است. بعد از now تاریخ اصلاح‌شده را می‌شنوی.",
  "Number of steps to the viewing room":
    "صد پله تا چراغ بالای برج است. سؤال فقط پله‌های تا اتاق بازدید را می‌خواهد.",
  "Class day": "گروه سه‌شنبه پر است. بعد از instead روز جایگزین را بررسی کن.",
  "Deadline day for the revised plan":
    "جمعه پیشنهاد اولیه است. استاد آن روز در کنفرانس است و مهلت را با by مشخص می‌کند.",
};
export function examAnswer(q, value: string, part: number) {
  const raw = String(value ?? "").trim();
  const key = q.key;
  if (!raw) return { ok: false, reason: "پاسخی ثبت نشده است." };
  if (q.options?.length) return { ok: match(raw, key), reason: "" };
  const listening = part === 0;
  const norm = raw.toLowerCase().replace(/[‐‑]/g, "-").replace(/\s+/g, " ");
  const note = listening ? audioNotes[q.prompt] || "" : "";
  let input = norm;
  if (listening) {
    if (key === "6:30/6.30" && q.prompt === "Starting time") {
      if (/^(?:0?6[.:]30(?: ?p\.?m\.?)?|18[.:]30)$/.test(norm)) input = "6:30";
    }
    if (
      key === "18/18th/eighteenth" &&
      q.prompt === "Date in May" &&
      /^(?:18(?:th)? may|may 18(?:th)?)$/.test(norm) &&
      q.limit?.includes("AND/OR")
    )
      input = "18";
    if (
      /^(95|45)\//.test(key) &&
      q.prompt.includes("pounds") &&
      /^£?\d+(?:\.00)?$/.test(input)
    )
      input = input.replace(/^£/, "").replace(/\.00$/, "");
    if (key === "email" && norm === "e-mail") input = "email";
    if (key === "kilogram" && norm === "kilogramme") input = "kilogram";
  }
  if (match(input, key)) return { ok: true, reason: note };
  const hint = (x: string) => ({
    ok: false,
    reason: [x, note].filter(Boolean).join(" "),
  });
  if (/one word only/i.test(q.limit || q.kind || "") && /\d/.test(norm))
    return hint(
      "دستور سؤال یک واژه می‌خواهد. عدد را به حروف و مطابق متن بنویس.",
    );
  if (
    norm.includes(" ") &&
    !(/AND\/OR/.test(q.limit || "") && /^([a-z]+ \d+|\d+ [a-z]+)$/.test(norm))
  )
    return hint(
      "تعداد کلمات یا قالب پاسخ را بررسی کن. عبارت خط‌تیره‌دار یک واژه حساب می‌شود. واحدِ داده‌شده در سؤال را تکرار نکن.",
    );
  if (
    key
      .split("/")
      .some(
        (k) => k.toLowerCase() + "s" === norm || k.toLowerCase() === norm + "s",
      )
  )
    return hint(
      "تفاوت مفرد و جمع را بررسی کن. به پایان واژه و ساختار جمله توجه کن.",
    );
  return hint(
    note
      ? ""
      : listening
        ? "املای پاسخ را با واژهٔ شنیده‌شده و سرنخ سؤال مقایسه کن."
        : "واژهٔ متن را با همان املا و شکل دستوری در جای خالی بگذار.",
  );
}
