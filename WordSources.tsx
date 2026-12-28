import React from "react";
const names = {
  Cambridge: "Cambridge Vocabulary for IELTS",
  Reading: "Collins Reading",
  Speaking: "Collins Speaking",
  Writing: "Collins Writing",
  OxfordElement: "Oxford Word Skills · Elementary",
  OxfordInterm: "Oxford Word Skills · Intermediate",
  OxfordAdvan: "Oxford Word Skills · Advanced",
};
function Example({ entry }) {
  const [id, by, line] = entry;
  return (
    <blockquote lang="en" dir="ltr">
      {line}
      <br />
      <small>
        <a
          target="_blank"
          rel="noreferrer"
          href={"https://tatoeba.org/en/sentences/show/" + id}
        >
          Tatoeba · {by} · #{id}
        </a>{" "}
        ·{" "}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://creativecommons.org/licenses/by/2.0/fr/"
        >
          CC BY 2.0 FR
        </a>
      </small>
    </blockquote>
  );
}
export function WordSources({ w }) {
  const a = w.audit;
  const local = a?.local;
  return (
    <>
      {w.generated && (
        <p dir="rtl">
          پیشنهاد اولیه از <bdi>{w.generated}</bdi> · معنی و سطح قابل
          ویرایش‌اند.
        </p>
      )}
      {local?.hold && !w.personal && (
        <p dir="rtl" className="gNote">
          {local.hold === "reference"
            ? "اسم خاص یا کاربرد تخصصی"
            : local.hold === "register"
              ? "واژهٔ عامیانه یا توهین‌آمیز"
              : "نیازمند بازبینی معنی یا مثال"}{" "}
          · در آزمون کوتاه و واژه‌های تازهٔ خودکار نمی‌آید. می‌توانی آن را دستی
          ذخیره کنی.
        </p>
      )}
      {a && (
        <>
          <details className="gReveal" dir="rtl">
            <summary>
              بررسی معنی و سطح ·{" "}
              {w.personal ? "مدخل اصلی" : a.profile || "سطح تقریبی"}
            </summary>
            {w.personal && (
              <p>
                این گزارش مربوط به واژهٔ بانک اصلی است. معنی شخصی تو جدا ذخیره
                می‌شود.
              </p>
            )}
            <p>
              {a.profile ? (
                <>
                  {a.profile} · سطح <bdi>{a.level}</bdi> با{" "}
                  {a.profile === "Oxford Phrase List"
                    ? "الگوی عبارت"
                    : "واژه و نقش دستوری"}{" "}
                  تطبیق داده شده. معنی‌های تخصصی ممکن است سطح متفاوتی داشته
                  باشند.
                </>
              ) : (
                "سطح تخمینی است. برای این نقش دستوری تطابق قطعی پیدا نشد."
              )}
            </p>
            {local?.exam && (
              <p>
                فهرست آزمون کمبریج · <bdi>{local.exam[0]}</bdi>، صفحهٔ{" "}
                {local.exam[1]} · حضور در فهرست لزوماً سطح دقیق کلمه نیست.
              </p>
            )}
            {local?.peak && (
              <p>
                بیشترین بسامد در متون آموزشی EFLLex · <bdi>{local.peak}</bdi>
              </p>
            )}
            {a.senseUrl && (
              <p>
                سطح برای معنی اصلی این کارت بررسی شده است.{" "}
                <a href={a.senseUrl} target="_blank" rel="noreferrer">
                  مشاهدهٔ مدخل در Cambridge Dictionary
                </a>
              </p>
            )}
            {local?.estimate && !a.profile && (
              <p>
                سطح تخمینی با پیشنهاد مدل محلی و شواهد آموزشی به‌روز شده است.
              </p>
            )}
            {a.compare && (
              <p>
                برآورد دیگر <bdi>{a.compare.join(" · ")}</bdi> است. فیلترها از
                سطح اصلی کارت استفاده می‌کنند.
              </p>
            )}
            {a.other && (
              <p dir="ltr">
                {Object.entries(a.other)
                  .map(([k, v]) => k + " · " + v)
                  .join(" / ")}
              </p>
            )}
            {a.preferred != null && (
              <p>
                با مقایسهٔ معادل‌های فرهنگ و نقش دستوری، این معنی به ابتدای کارت
                منتقل شده است.
              </p>
            )}
            {a.fix && <p>کاربرد اصلی برای مطالعه بازنویسی شده است.</p>}
            <p>
              {a.editorial ? (
                "ترجمه و مثال‌های اصلی برای این کاربرد بازنویسی شده‌اند. برچسب سطح به معنی تأیید ترجمه توسط ناشر نیست."
              ) : local?.wiki ? (
                <>
                  معادل مشترک با{" "}
                  <a
                    href="https://kaikki.org/dictionary/Persian/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    ویکی‌واژه
                  </a>{" "}
                  · {local.wiki}
                </>
              ) : local?.shared ? (
                "دست‌کم یک معادل با فرهنگ دوم مشترک است."
              ) : a.match ? (
                "معادل مشترک در فرهنگ دوم «" + a.match + "»"
              ) : a.lookup ? (
                "واژه در فرهنگ دوم هست ولی معادل مشترک لفظی پیدا نشد."
              ) : (
                "در فرهنگ دوم مدخل مستقلی پیدا نشد."
              )}
            </p>
            {!!a.gloss?.length && (
              <p>
                معنی‌های احتمالی در{" "}
                <a
                  href="https://github.com/shahabahreini/English-Persian-Dictionary/releases/tag/v3.1.0"
                  target="_blank"
                  rel="noreferrer"
                >
                  فرهنگ انگلیسی‌فارسی
                </a>{" "}
                با کاربردهای مختلف · {a.gloss.join("، ")}
              </p>
            )}
          </details>
          {a.refs && (
            <details className="gReveal">
              <summary>در کتاب‌ها · {Object.keys(a.refs).length}</summary>
              <p dir="rtl">
                شماره‌ها صفحهٔ فایل PDF هستند. تطبیق خودکار متن اسکن‌شده ممکن است
                خطا داشته باشد. در نمونه‌های آکسفورد، واژه را در متن و تمرین‌ها
                پیدا کن.
              </p>
              {Object.entries(a.refs).map(([name, page]) => {
                const ox = name.startsWith("Oxford"),
                  level = name.slice(6);
                const url = ox
                  ? "https://www.oup.es/wp-content/uploads/2024/07/OxfWordSkills2e-Skills-" +
                    level +
                    "-lesson.pdf" +
                    (level === "Element" ? "" : ".pdf")
                  : "/api/vocab-book/" + name + "#page=" + page;
                return (
                  <p key={name}>
                    <a dir="ltr" target="_blank" rel="noreferrer" href={url}>
                      {names[name]} · {ox ? "Sample" : "PDF p. " + page}
                    </a>
                  </p>
                );
              })}
            </details>
          )}
          {a.chunks && (
            <details className="gReveal">
              <summary>ترکیب‌های پرتکرار در متن · {a.chunks.length}</summary>
              <p dir="rtl">
                این هم‌نشینی‌ها از جمله‌های واقعی استخراج شده‌اند. همهٔ آن‌ها
                اصطلاح ثابت نیستند.
              </p>
              {a.chunks.map(([phrase, ...entry]) => (
                <div key={phrase}>
                  <strong>{phrase}</strong>
                  <Example entry={entry} />
                </div>
              ))}
            </details>
          )}
          {a.usage && (
            <details className="gReveal">
              <summary>مثال‌های بیشتر · Tatoeba</summary>
              <p dir="rtl">
                کاربرد و معنی کلمه ممکن است با معنی اصلی کارت فرق داشته باشد.
              </p>
              {a.usage.map((entry) => (
                <Example key={entry[0]} entry={entry} />
              ))}
            </details>
          )}
        </>
      )}
    </>
  );
}
