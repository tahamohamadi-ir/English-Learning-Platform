import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

export interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  badge: string;
  keywords?: string;
  run: () => void;
}

export function filterCommands(
  items: CommandItem[],
  query: string,
  limit = 12,
): CommandItem[] {
  const q = (query || "").trim().toLowerCase();
  if (!q) return items.slice(0, limit);
  const out: CommandItem[] = [];
  for (const item of items) {
    const hay = [item.title, item.subtitle || "", item.badge, item.keywords || ""]
      .join(" ")
      .toLowerCase();
    if (hay.includes(q)) {
      out.push(item);
      if (out.length >= limit) break;
    }
  }
  return out;
}

const workspaceCommands = (onGo: (page: string, idx?: number) => void): CommandItem[] => [
  { id: "ws:today", title: "Today", subtitle: "برنامهٔ روزانه", badge: "Page", keywords: "home plan daily dashboard امروز", run: () => onGo("today") },
  { id: "ws:academy", title: "Academy", subtitle: "۷۵ درس دوزبانه", badge: "Page", keywords: "lessons library course درس", run: () => onGo("academy") },
  { id: "ws:grammar", title: "Grammar", subtitle: "گرامر و پاسخ‌سازی", badge: "Page", keywords: "rules forms translation grammar گرامر", run: () => onGo("grammar") },
  { id: "ws:vocabulary", title: "Vocabulary", subtitle: "بانک لغات ۹٬۱۶۸ مدخلی", badge: "Page", keywords: "words flashcards dict واژه لغت", run: () => onGo("vocabulary") },
  { id: "ws:daily-cards", title: "Daily cards", subtitle: "مرور فاصله‌دار FSRS", badge: "Action", keywords: "flashcards srs review کارت مرور", run: () => onGo("vocabulary", 1) },
  { id: "ws:confusables", title: "Commonly confused words", subtitle: "۱۶۰ تمرین واژه‌های مشابه", badge: "Action", keywords: "confusable contrast مشابه", run: () => onGo("vocabulary", 2) },
  { id: "ws:review", title: "Review", subtitle: "دفتر خطا و مرور", badge: "Page", keywords: "mistakes error journal خطا مرور", run: () => onGo("review") },
  { id: "ws:reading", title: "Reading", subtitle: "درک مطلب آکادمیک", badge: "Page", keywords: "passage evidence خواندن ریدینگ", run: () => onGo("reading") },
  { id: "ws:listening", title: "Listening", subtitle: "شنیدن و سایه‌زنی", badge: "Page", keywords: "audio dictation shadowing شنیدن لیسنینگ", run: () => onGo("listening") },
  { id: "ws:writing", title: "Writing", subtitle: "Task 1 & Task 2 + پاسخ نمونه", badge: "Page", keywords: "essay report chart رایتینگ نوشتن", run: () => onGo("writing") },
  { id: "ws:speaking", title: "Speaking", subtitle: "مصاحبه و تمرین تلفظ", badge: "Page", keywords: "interview mic pronunciation اسپیکینگ گفتار", run: () => onGo("speaking") },
  { id: "ws:exam", title: "Exam center", subtitle: "۴ آزمون جامع زمان‌دار", badge: "Page", keywords: "mock test simulation آزمون ماک", run: () => onGo("exam") },
  { id: "ws:tutor", title: "AI tutor", subtitle: "همراه تمرینی تعاملی", badge: "Page", keywords: "coach chat partner معلم مربی", run: () => onGo("tutor") },
  { id: "ws:progress", title: "Progress", subtitle: "گزارش پیشرفت و تحلیل", badge: "Page", keywords: "stats report band پیشرفت گزارش", run: () => onGo("progress") },
  { id: "ws:settings", title: "Settings", subtitle: "مدل‌های AI، پشتیبان‌گیری و میان‌برها", badge: "Page", keywords: "api key theme backup تنظیمات", run: () => onGo("settings") },
];

export function CommandPalette({
  open,
  onClose,
  course,
  grammarTopics,
  onGo,
  onToggleTheme,
  onToggleFocus,
  onOpenProfiles,
}: {
  open: boolean;
  onClose: () => void;
  course: any[];
  grammarTopics: any[];
  onGo: (page: string, idx?: number) => void;
  onToggleTheme: () => void;
  onToggleFocus: () => void;
  onOpenProfiles?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandItem[]>(() => {
    const actions: CommandItem[] = [
      {
        id: "act:theme",
        title: "Switch Light / Dark theme",
        subtitle: "تغییر تم روشن و تاریک (Alt+T)",
        badge: "Action",
        keywords: "dark light mode appearance تم تاریک روشن",
        run: onToggleTheme,
      },
      {
        id: "act:focus",
        title: "Toggle Focus mode",
        subtitle: "حالت تمرکز تمام‌صفحه (Alt+F)",
        badge: "Action",
        keywords: "fullscreen distraction free تمرکز تمام صفحه",
        run: onToggleFocus,
      },
      {
        id: "act:diagnostic",
        title: "Starting assessment",
        subtitle: "تعیین سطح چهار مهارت",
        badge: "Action",
        keywords: "placement level test تعیین سطح",
        run: () => onGo("diagnostic"),
      },
      ...(onOpenProfiles
        ? [
            {
              id: "act:profiles",
              title: "Learner profiles & Sync",
              subtitle: "مدیریت کاربران، تغییر پروفایل و همگام‌سازی",
              badge: "Action",
              keywords: "user profile account switch sync کاربر پروفایل اکانت",
              run: onOpenProfiles,
            },
          ]
        : []),
    ];
    const lessons: CommandItem[] = (course || []).map((l, i) => ({
      id: "lesson:" + i,
      title: l?.en?.title || `Lesson ${i + 1}`,
      subtitle: l?.fa?.title || "",
      badge: `Lesson ${i + 1}`,
      keywords: `${l?.chapter || ""} ${l?.slug || ""}`,
      run: () => onGo("lesson", i),
    }));
    const topics: CommandItem[] = (grammarTopics || []).map((t, i) => ({
      id: "grammar:" + i,
      title: t?.en || "",
      subtitle: t?.fa || "",
      badge: "Grammar",
      keywords: t?.unit || "",
      run: () => onGo("grammar"),
    }));
    return [...workspaceCommands(onGo), ...actions, ...lessons, ...topics];
  }, [course, grammarTopics, onGo, onToggleTheme, onToggleFocus, onOpenProfiles]);

  const matches = useMemo(() => filterCommands(items, query, 12), [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const id = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (active >= matches.length) setActive(0);
  }, [matches.length, active]);

  if (!open) return null;

  const choose = (item?: CommandItem) => {
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <div
      className="cmdBackdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quick jump"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdBox">
        <div className="cmdHead">
          <Search size={18} />
          <input
            ref={inputRef}
            aria-label="Search pages, lessons, or grammar"
            placeholder="Jump to page, lesson, grammar… یا جست‌وجوی فارسی"
            dir={query ? "auto" : "ltr"}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((x) => (matches.length ? (x + 1) % matches.length : 0));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((x) =>
                  matches.length ? (x - 1 + matches.length) % matches.length : 0,
                );
              } else if (e.key === "Enter") {
                e.preventDefault();
                choose(matches[active]);
              } else if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              }
            }}
          />
          <kbd className="cmdBadge">Esc</kbd>
        </div>
        <div className="cmdList" role="listbox">
          {matches.length === 0 ? (
            <p className="muted" style={{ padding: "14px 16px", margin: 0 }}>
              No matches found · موردی پیدا نشد
            </p>
          ) : (
            matches.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={i === active}
                className={"cmdItem" + (i === active ? " active" : "")}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(item)}
              >
                <div className="cmdText">
                  <strong>{item.title}</strong>
                  {item.subtitle && <small dir="auto">{item.subtitle}</small>}
                </div>
                <span className="cmdBadge">{item.badge}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
