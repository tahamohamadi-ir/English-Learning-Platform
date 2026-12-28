/// <reference types="vite/client" />
import { Conversation } from "./components/Conversation";
import { CommandPalette } from "./components/CommandPalette";
import { ProfileModal, LearnerProfile } from "./components/ProfileModal";
import { DEFAULT_MODELS, formatContext, isFreeModel, providerLabel } from "./lib/providers";
import { ListeningDetails } from "./components/ListeningDetails";
import { SoundPairs } from "./components/SoundPairs";
import { LoopPractice } from "./components/LoopPractice";
import { Placement } from "./components/Placement";
import { quizCategory } from "./lib/quality";
import { spokenExample } from "./lib/speakingGuide";
import { interviewQuestions } from "./lib/mockReplies";
import { Grammar, topics as grammarTopics } from "./components/Grammar";
import { Vocabulary } from "./components/Vocabulary";
import { ContrastLink,Confusables } from "./components/Confusables";
import { DailyLink } from "./components/WordDeck";
import { when, rateCard } from "./lib/wordQueue";
import { Weekly, Criteria, milestones } from "./components/coaching";
import { Voice } from "./components/Voice";
import { Benchmark } from "./components/Insights";
import { dailyEssay, dailySpeech } from "./lib/daily";
import { Assessment, Combined, RatingTrends } from "./components/Assessment";
import { WritingLab } from "./components/WritingLab";
import { Repair, problems } from "./components/Recovery";
import { skills } from "./lib/skills";
import Mock, { Interview } from "./components/Mock";
import { reservedAudio } from "./lib/listenBank";
import { workshops } from "./lib/workshops";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import {
  Mountain,
  LayoutDashboard,
  BookOpen,
  Headphones,
  PenLine,
  Mic,
  Layers,
  GraduationCap,
  ChartNoAxesCombined,
  Settings,
  Check,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Sparkles,
  Flame,
  Library,
  Languages,
  Menu,
  X,
  Target,
  NotebookPen,
  Play,
  Plus,
  Bookmark,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  Search,
} from "lucide-react";
import {
  schedule,
  examDays,
  topics,
  band,
  ready,
  clean,
  gaps,
  reserved,
  writing,
  speaking,
  rubric,
  speech,
  drills,
} from "./lib/study";
import { passage } from "./lib/reading";
import "./styles/style.css";
import { Contrast } from "./components/Contrast";
const icons = {
  today: LayoutDashboard,
  academy: Library,
  reading: BookOpen,
  listening: Headphones,
  writing: PenLine,
  speaking: Mic,
  review: Layers,
  exam: GraduationCap,
  progress: ChartNoAxesCombined,
  tutor: Sparkles,
  settings: Settings,
  grammar: NotebookPen,
  vocabulary: Languages,
  practice: Target,
};
const names = {
  today: "Today",
  academy: "Academy",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  review: "Review",
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
  speaking: "Speaking",
  exam: "Exam center",
  tutor: "AI tutor",
  progress: "Progress",
  settings: "Settings",
};
const pages = Object.keys(names);
let course: any[],
  tracks: any,
  books: string[],
  rev = 0,
  s: any,
  refresh = () => {},
  timer: any,
  saving = false,
  dirty = false,
  status = "Saved",
  locked = false;
const initial = {
  done: {},
  draft: {},
  answers: {},
  cards: {},
  errors: {},
  clips: {},
  tests: {},
  history: {},
  results: {},
  mode: "local",
  model: "qwen3.5:4b",
  day: 1,
};
async function api(url, body?: any, method?: string) {
  let r = await fetch("/api/" + url, {
    method: method || (body ? "POST" : "GET"),
    headers:
      body instanceof FormData ? {} : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
  if (!r.ok) {
    let msg = await r.json().catch(() => ({}));
    throw Error(r.status === 409 ? "Conflict" : msg.detail || "Request failed");
  }
  return r.json();
}
function update(now = false) {
  dirty = true;
  status = "Saving…";
  refresh();
  clearTimeout(timer);
  timer = setTimeout(sync, now ? 0 : 450);
}
async function sync() {
  if (!dirty || saving || locked) return;
  dirty = false;
  saving = true;
  try {
    rev = await api("state", { rev, body: s }, "PUT");
    status = "Saved";
  } catch (e) {
    locked = e.message === "Conflict";
    status = locked
      ? "Conflict · download draft, then reload"
      : "Offline · retry";
    dirty = true;
  } finally {
    saving = false;
    refresh();
    if (dirty && !locked)
      timer = setTimeout(sync, status === "Saved" ? 1 : 3000);
  }
}
window.onbeforeunload = (e) => {
  if (dirty || saving) {
    e.preventDefault();
    e.returnValue = true;
  }
};
const date = () => new Date().toLocaleDateString("sv-SE");
const due = () =>
  Object.keys(s.cards).filter((k) => when(s.cards[k]) <= Date.now());
const errors = () =>
  Object.entries<any>(s.errors).sort((a, b) => b[1].count - a[1].count);
const done = (key) => {
  if (!s.done[key]) {
    s.done[key] = date();
    s.history[date()] = (s.history[date()] || 0) + 1;
    update(true);
  }
};
function draft(k, v) {
  s.draft[k] = v;
  update();
}
function Input({ id, placeholder = "", area = false, disabled = false }: any) {
  let Tag: any = area ? "textarea" : "input";
  return (
    <Tag
      disabled={disabled}
      placeholder={placeholder}
      dir="auto"
      value={
        s.draft[id] ??
        (/^(audio|read)\d+:\d+$/.test(id) && s.results[id.split(":")[0]]
          ? s.draft[id.replace(":", "")]
          : undefined) ??
        ""
      }
      onChange={(e) => draft(id, e.target.value)}
    />
  );
}
function extractText(node: any): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement(node)) return extractText((node.props as any)?.children);
  return "";
}
function isEnglishOnly(text: string): boolean {
  return /[A-Za-z]/.test(text) && !/[\u0600-\u06FF]/.test(text);
}
const bidiTag = (Tag: any) => ({ children, ...rest }: any) => {
  const text = extractText(children);
  const en = isEnglishOnly(text);
  return (
    <Tag {...rest} dir={en ? "ltr" : "auto"} lang={en ? "en" : undefined}>
      {children}
    </Tag>
  );
};
const mdComponents: any = {
  img: () => null,
  p: bidiTag("p"),
  li: bidiTag("li"),
  td: bidiTag("td"),
  th: bidiTag("th"),
  blockquote: bidiTag("blockquote"),
  code: ({ children, ...rest }: any) => (
    <code {...rest} dir="ltr">
      {children}
    </code>
  ),
  a: ({ href, children }: any) =>
    href?.startsWith("https://") ? (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    ) : (
      <button
        className="link"
        onClick={() => {
          let i = course.findIndex((x) => href?.includes(x.slug));
          if (i >= 0) go("lesson", i);
          else go("academy");
        }}
      >
        {children}
      </button>
    ),
};
function md(t) {
  return (
    <Markdown remarkPlugins={[gfm]} components={mdComponents}>
      {t}
    </Markdown>
  );
}
let page = "today",
  idx = 0,
  task = "",
  mobile = false;
function go(p, i = 0, t = "") {
  page = p;
  idx = i;
  task = t;
  mobile = false;
  refresh();
  window.scrollTo(0, 0);
}
function complete() {
  if (page === "lesson") done(course[idx].slug);
  if (task) done(task);
  go("today");
}
function header(k, t, desc = "") {
  return (
    <>
      <div className="eyebrow">{k}</div>
      <h1>{t}</h1>
      {desc && <p>{desc}</p>}
    </>
  );
}
let focusMode = false;
let paletteOpen = false;
let profileModalOpen = false;
let appHealth: any = null;
let profilesState: { activeId: string; profiles: LearnerProfile[] } = {
  activeId: "default",
  profiles: [
    {
      id: "default",
      name: "Taha",
      targetBand: 7.0,
      avatarColor: "#ffd496",
      rev: 0,
      day: 1,
      xp: 0,
      active: true,
    },
  ],
};
function currentProfile(): LearnerProfile {
  return (
    profilesState.profiles.find((p) => p.id === profilesState.activeId) ||
    profilesState.profiles[0]
  );
}
async function flushSave() {
  clearTimeout(timer);
  while (saving) {
    await new Promise((r) => setTimeout(r, 40));
  }
  if (dirty && !locked) {
    await sync();
  }
}
async function switchProfile(profileId: string) {
  const res = await api("profiles/" + profileId + "/select", {});
  profilesState = { activeId: res.activeId, profiles: res.profiles };
  rev = res.state.rev;
  s = { ...initial, ...res.state.body };
  dirty = false;
  locked = false;
  status = "Saved";
  task = "";
  idx = 0;
  page = "today";
  refresh();
  window.scrollTo(0, 0);
}
function applySyncResult(res: any) {
  if (res?.profiles) {
    profilesState = res.profiles;
  }
  if (res?.state) {
    rev = res.state.rev;
    s = { ...initial, ...res.state.body };
    dirty = false;
    locked = false;
    status = "Saved";
  }
  refresh();
}
function toggleTheme() {
  const next =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("summit-theme", next);
  } catch {}
  refresh();
}
function toggleFocus() {
  focusMode = !focusMode;
  document.documentElement.classList.toggle("focusMode", focusMode);
  refresh();
}
function App() {
  const [, render] = useState(0);
  refresh = () => render((x) => x + 1);
  const d = s.day;
  useEffect(() => {
    api("health")
      .then((h) => {
        appHealth = h;
        refresh();
      })
      .catch(() => {});
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        paletteOpen = !paletteOpen;
        refresh();
      } else if (e.altKey && (e.key === "t" || e.key === "T")) {
        e.preventDefault();
        toggleTheme();
      } else if (e.altKey && (e.key === "f" || e.key === "F")) {
        e.preventDefault();
        toggleFocus();
      } else if (e.key === "Escape") {
        if (profileModalOpen) {
          profileModalOpen = false;
          refresh();
        } else if (paletteOpen) {
          paletteOpen = false;
          refresh();
        } else if (mobile) {
          mobile = false;
          refresh();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const poll = setInterval(async () => {
      if (dirty || saving || locked) return;
      try {
        let r = await api("state");
        if (r.rev > rev && !dirty && !saving && !locked) {
          s = { ...initial, ...r.body };
          rev = r.rev;
          refresh();
        }
      } catch {}
    }, 8000);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearInterval(poll);
    };
  }, []);
  const views = {
    today: Home,
    academy: Academy,
    grammar: GrammarLibrary,
    vocabulary: WordLibrary,
    lesson: Lesson,
    review: Review,
    reading: Reading,
    listening: Listening,
    writing: Writing,
    speaking: Speaking,
    exam: Exam,
    progress: Progress,
    tutor: Tutor,
    settings: Config,
    diagnostic: Diagnostic,
    technique: TechniqueReview,
    revisitReading: Reading,
    revisitListening: Listening,
  };
  const View = views[page];
  return (
    <>
      <aside className={mobile ? "open" : ""}>
        <h2>
          <Mountain size={32} />
          Summit
        </h2>
        <small>IELTS ACADEMIC</small>
        {pages.map((p, i) => {
          const Icon = icons[p];
          return (
            <React.Fragment key={p}>
              {[0, 5, 9].includes(i) && (
                <label>
                  {i === 0 ? "Study" : i === 5 ? "Skills" : "Tools"}
                </label>
              )}
              <button
                className={
                  page === p || (page === "lesson" && p === "academy")
                    ? "active"
                    : ""
                }
                onClick={() => go(p)}
              >
                <Icon size={18} />
                {names[p]}
                {p === "review" && due().length > 0 && <b>{due().length}</b>}
              </button>
            </React.Fragment>
          );
        })}
        <button
          type="button"
          className="profile"
          aria-label="Manage learner profiles"
          onClick={() => {
            profileModalOpen = true;
            mobile = false;
            refresh();
          }}
        >
          <b style={{ background: currentProfile().avatarColor || "#ffd496" }}>
            {(currentProfile().name || "L").charAt(0).toUpperCase()}
          </b>
          <div className="profileInfo">
            <strong>{currentProfile().name}</strong>
            <small>
              Academic · Band {Number(currentProfile().targetBand).toFixed(1)}
            </small>
          </div>
        </button>
      </aside>
      <main>
        <nav>
          <button
            className="hamb"
            onClick={() => {
              mobile = !mobile;
              refresh();
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          <span>
            My workspace　 /　 <strong>{names[page] || "Study"}</strong>
          </span>
          <div className="grow" />
          <button
            className="themeToggle focusBtn cmdTrigger"
            aria-label="Quick jump"
            title="Quick jump (Ctrl+K)"
            onClick={() => {
              paletteOpen = true;
              refresh();
            }}
          >
            <Search size={14} />
            <kbd>Ctrl+K</kbd>
          </button>
          <button
            className="themeToggle focusBtn"
            aria-label="Toggle focus mode"
            title={
              focusMode
                ? "Exit focus mode (Alt+F)"
                : "Focus mode (Alt+F)"
            }
            onClick={toggleFocus}
          >
            {focusMode ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
          <button
            className="themeToggle"
            aria-label="Toggle theme"
            title={
              document.documentElement.dataset.theme === "dark"
                ? "Switch to light mode (Alt+T)"
                : "Switch to dark mode (Alt+T)"
            }
            onClick={toggleTheme}
          >
            {document.documentElement.dataset.theme === "dark" ? (
              <Sun size={17} />
            ) : (
              <Moon size={17} />
            )}
          </button>
          <button
            className="ghost"
            data-state={
              s.mode === "off"
                ? "off"
                : s.mode === "local"
                  ? appHealth && !appHealth.ollama
                    ? "warn"
                    : "ok"
                  : appHealth?.providers &&
                      !appHealth.providers[s.provider || "openai"]
                    ? "warn"
                    : "ok"
            }
            onClick={() => go("settings")}
          >
            <i />
            {s.mode === "local"
              ? "Local AI"
              : s.mode === "paid"
                ? "Paid API"
                : "AI off"}
          </button>
          <span className="xp">
            <Flame size={18} />
            {Object.keys(s.done).length * 10} XP
          </span>
        </nav>
        {status !== "Saved" && status !== "Saving…" && (
          <div className="warn">
            {status}{" "}
            <a
              download="draft.json"
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(JSON.stringify(s))
              }
            >
              Save copy
            </a>
          </div>
        )}
        <section key={page + ":" + idx + ":" + d}>
          <View />
          {task && page !== "exam" && (
            <button className="primary" onClick={complete}>
              <Check /> Finish activity
            </button>
          )}
        </section>
        <footer>
          Summit / IELTS Academic · Day {d} of 90 · {status}
        </footer>
      </main>
      <CommandPalette
        open={paletteOpen}
        onClose={() => {
          paletteOpen = false;
          refresh();
        }}
        course={course}
        grammarTopics={grammarTopics}
        onGo={go}
        onToggleTheme={toggleTheme}
        onToggleFocus={toggleFocus}
        onOpenProfiles={() => {
          profileModalOpen = true;
          refresh();
        }}
      />
      <ProfileModal
        open={profileModalOpen}
        onClose={() => {
          profileModalOpen = false;
          refresh();
        }}
        api={api}
        profilesData={profilesState}
        onProfilesChanged={(next) => {
          profilesState = next;
          refresh();
        }}
        onSwitchProfile={switchProfile}
        onSyncApplied={applySyncResult}
        flushSave={flushSave}
      />
    </>
  );
}
import { Training } from "./components/Training";
import { dailyPlan, focusList } from "./lib/adaptive";
function Home() {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);
  const focuses = focusList(s);
  const d = s.day,
    plan = dailyPlan(schedule(d), focuses);
  const weak =
    [...Object.values<any>(s.mocks || {})]
      .filter((t) => t.part === 4)
      .sort((a, b) => b.finished - a.finished)[0]?.scores || [];
  const priorities = weak
    .map((score, i) => ({ i, score }))
    .filter((t) => t.score > 0 && t.score < 6.5)
    .sort((a, b) => a.score - b.score)
    .map((t) => [69, 68, 71, 72][t.i]);
  const priority =
    course.length > 0
      ? errors()
          .filter(([, v]) => v.day !== d)
          .map(([, v]) => v.idx)
          .concat(priorities, s.picks || [])
          .find(
            (i) =>
              course[i] &&
              (priorities.includes(i) ||
                !s.done[course[i].slug] ||
                errors().some(([, v]) => v.idx === i)),
          )
      : undefined;
  if (priority != null && plan.length === 8 && d % 7 !== 0)
    plan[7] = ["practice", "Coach · targeted practice", plan[7][2], priority];
  const count = plan.filter(([p]) => s.done[d + p]).length;
  const start = ([p, t, m, n]: any) =>
    go(
      ["grammar", "practice", "vocabulary"].includes(p) ? "lesson" : p,
      n ?? 0,
      d + p,
    );
  const next = plan.find(([p]) => !s.done[d + p]);
  const change = (x) => {
    s.day = x;
    update();
  };
  const week = Math.floor((d - 1) / 7) * 7 + 1;
  return (
    <>
      <div className="row">
        <div>
          <div className="eyebrow">YOUR STUDY PLAN</div>
          <h1>Welcome back, {currentProfile().name}</h1>
        </div>
        <div className="step">
          <button disabled={d === 1} onClick={() => change(d - 1)}>
            <ChevronLeft />
          </button>
          Day {d} / 90
          <button disabled={d === 90} onClick={() => change(d + 1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="hero">
        <small>
          WEEK {Math.ceil(d / 7)}　 /　{" "}
          {d <= 21
            ? "FOUNDATIONS"
            : d <= 49
              ? "SKILL BUILDING"
              : d <= 70
                ? "EXAM SKILLS"
                : "FINAL PRACTICE"}
        </small>
        <h2>
          {!s.baseline
            ? "Find your starting point"
            : next
              ? next[1]
              : "Daily plan complete"}
        </h2>
        <p>
          {!s.baseline
            ? "Check grammar, vocabulary and all four IELTS skills. Resume any time."
            : next
              ? "Up next · " + next[2] + " minutes"
              : "Review your progress and prepare for tomorrow."}
        </p>
        <button
          onClick={() =>
            !s.baseline ? go("diagnostic") : next ? start(next) : go("progress")
          }
        >
          {!s.baseline
            ? "Start assessment"
            : next
              ? "Continue learning"
              : "See progress"}
          <ArrowRight size={18} />
        </button>
      </div>
      {s.baseline && (
        <button className="item" onClick={() => go("diagnostic")}>
          Starting assessment ·{" "}
          {s.placementHistory?.[0]?.complete
            ? "Review gaps"
            : "Resume or update placement"}{" "}
          →
        </button>
      )}
      <DailyLink s={s} open={() => go("vocabulary", 1)} />
      <ContrastLink s={s} open={()=>go("vocabulary",2)} />
      <Training s={s} save={update} />
      {d % 7 === 0 && d <= 84 && (
        <Weekly
          {...{ s, i: d / 7 - 1, done, draft, Input, Skills, Recorder }}
        />
      )}
      {Object.entries<any>(s.mocks || {})
        .filter(([, v]) => v.part < 4)
        .map(([k, v]) => (
          <button className="primary" key={k} onClick={() => go("exam", +k)}>
            Resume mock {+k + 1} ·{" "}
            {["Listening", "Reading", "Writing", "Speaking"][v.part]}
          </button>
        ))}
      <div className="grid">
        <div className="panel">
          <div className="row">
            <h2>Today’s activities</h2>
            <small>
              <Clock3 size={15} /> {plan.reduce((a, x) => a + Number(x[2]), 0)}{" "}
              min
            </small>
          </div>
          <div className="bar">
            <div style={{ width: (100 * count) / plan.length + "%" }} />
          </div>
          <p>
            {count} of {plan.length} complete
          </p>
          {plan.map(([p, t, m, n]: any, i) => {
            let Icon = icons[p],
              ok = s.done[d + p];
            return (
              <button
                className="item"
                key={p}
                onClick={() => start([p, t, m, n])}
              >
                <b className={"tile c" + (i % 4)}>
                  <Icon />
                </b>
                <div className="grow">
                  {t}
                  <small>
                    {["grammar", "vocabulary", "practice"].includes(p)
                      ? course[n].en.title
                      : p === "review"
                        ? due().length +
                          " cards · " +
                          problems(s).length +
                          " exam corrections"
                        : p === "exam"
                          ? "Timed practice"
                          : p === "reading"
                            ? passage(12 + ((d - 1) % 12)).title
                            : p === "listening"
                              ? "Dictation & pronunciation"
                              : topics[(d - 1) % 30]}
                  </small>
                </div>
                <small>{m} min</small>
                {ok ? <Check color="teal" /> : <ChevronRight size={17} />}
              </button>
            );
          })}
        </div>
        <div>
          <div className="panel">
            <div className="row">
              <h3>Week {Math.ceil(d / 7)}</h3>
              <span className="muted">Study days</span>
            </div>
            <div className="days">
              {Array.from({ length: 7 }, (_, i) => week + i)
                .filter((x) => x <= 90)
                .map((x) => (
                  <button
                    key={x}
                    className={x === d ? "selected" : ""}
                    onClick={() => change(x)}
                  >
                    {x}
                  </button>
                ))}
            </div>
            <input
              aria-label="Study day"
              type="range"
              min="1"
              max="90"
              value={d}
              onChange={(e) => change(+e.target.value)}
            />
          </div>
          <div className="panel">
            <div className="eyebrow">TARGET BAND</div>
            <h1>
              {Number(currentProfile().targetBand).toFixed(1)}{" "}
              <span className="muted">Overall</span>
            </h1>
            <p>
              At least{" "}
              {Math.max(4, Number(currentProfile().targetBand) - 0.5).toFixed(1)}{" "}
              in every skill
            </p>
            <button className="link" onClick={() => go("progress")}>
              View progress →
            </button>
          </div>
          <div className="panel mint">
            <Sparkles />
            <h3>Coach’s pick</h3>
            <p>
              {priorities.length
                ? "Your latest assessment is below 6.5 in " +
                  course[priorities[0]].en.title.split(" · ")[0] +
                  ". Practise this skill today."
                : problems(s).length
                  ? "Retry an unanswered or missed exam question."
                  : errors().length
                    ? "Repair a recurring mistake before learning something new."
                    : "Collect a phrase from your lesson and use it in a fresh sentence."}
            </p>
            <button
              className="link"
              onClick={() =>
                priorities.length
                  ? go("lesson", priorities[0])
                  : go(
                      errors().length || problems(s).length
                        ? "review"
                        : "academy",
                    )
              }
            >
              {priorities.length
                ? "Review weak skill"
                : errors().length || problems(s).length
                  ? "Review mistakes"
                  : "Explore lessons"}{" "}
              →
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
function Workshops() {
  const [n, N] = useState((s.day - 1) % workshops.length);
  const [title, rule, fa, challenge, example, why] = workshops[n],
    id = "lab" + n;
  return (
    <details className="panel">
      <summary>
        Skill workshops · Pronunciation, idioms & academic English
      </summary>
      <select value={n} onChange={(e) => N(+e.target.value)}>
        {workshops.map((w, i) => (
          <option value={i} key={i}>
            {w[0]}
          </option>
        ))}
      </select>
      <div key={id}>
        <p>{rule}</p>
        <details open={s.day <= 30}>
          <summary>فارسی</summary>
          <p dir="rtl">{fa}</p>
        </details>
        <strong>{challenge}</strong>
        <Voice text={challenge} paid={s.mode === "paid"} />
        {n < 4 && <Recorder id={id} />}
        <Input area id={id} placeholder="Try it first…" />
        <details>
          <summary>Worked example</summary>
          <p>{example}</p>
          {why}
        </details>
        {n >= 4 && (
          <SmartCheck
            s={s}
            save={update}
            value={s.draft[id]}
            spec={{
              id,
              kind: "workshop",
              task: challenge,
              rule: why,
              reference: example,
              topic: title,
            }}
          />
        )}
        <Coach text={s.draft[id]} prompt={challenge} />
        <button
          disabled={!s.draft[id] && !s.clips[id]}
          onClick={() => done(id)}
        >
          {s.done[id] ? "✓ Completed" : "Complete workshop"}
        </button>
      </div>
    </details>
  );
}
function TechniqueReview() {
  return <Skills start={idx} />;
}
function Skills({ start = 0, all = false }) {
  const [index, change] = useState(start);
  const [title, rule, fa, text, prompt, answer, b, c, reason] = skills[index];
  const id = "technique" + index;
  const choice = s.draft[id];
  const opts = [answer, b, c];
  const offset = (index * 7 + 2) % 3;
  const buttons = opts.slice(offset).concat(opts.slice(0, offset));
  return (
    <details className="panel" open={!all}>
      <summary>Exam techniques · {title}</summary>
      <select
        aria-label="Technique"
        value={index}
        onChange={(e) => change(+e.target.value)}
      >
        {skills.map((item, k) => (
          <option key={k} value={k}>
            {item[0]}
          </option>
        ))}
      </select>
      <p>{rule}</p>
      <details dir="rtl" open={s.day <= 30}>
        <summary>فارسی</summary>
        <p>{fa}</p>
      </details>
      {index >= 12 ? (
        <>
          <Voice text={text} paid={s.mode === "paid"} />
          <details>
            <summary>Transcript</summary>
            {text}
          </details>
        </>
      ) : (
        <blockquote>{text}</blockquote>
      )}
      <h3>{prompt}</h3>
      {buttons.map((o) => (
        <button
          key={o}
          className={choice === o ? "selected" : ""}
          onClick={() => {
            storeResult(
              s,
              {
                id,
                skill: index,
                kind: "fixed",
                task: prompt,
                reference: answer,
                rule: reason,
                topic: title,
              },
              o,
              {
                verdict: o === answer ? "correct" : "wrong",
                category:
                  o === answer ? "none" : index >= 12 ? "listening" : "reading",
                why: reason,
                correction: answer,
                model: "Answer key",
              },
            );
            draft(id, o);
            if (o === answer) {
              done(id);
              delete s.errors[id];
            } else {
              s.errors[id] = {
                count: (s.errors[id]?.count || 0) + 1,
                prompt,
                idx: index >= 12 ? 69 : 68,
                day: s.day,
                skill: index,
              };
            }
          }}
        >
          {o}
        </button>
      ))}
      {choice && (
        <p>
          {choice === answer ? "✓ Correct. " + reason : "Try again. " + rule}
        </p>
      )}
    </details>
  );
}
function WordLibrary() { if(idx===2)return <Confusables s={s} save={update} exit={()=>go("vocabulary")}/>;
  return (
    <Vocabulary {...{ s, save: update, go, course, api, daily: idx === 1 }} />
  );
}
function GrammarLibrary() {
  return (
    <>
      {header(
        "Independent study · مطالعهٔ مستقل",
        "Grammar",
        grammarTopics.length +
          " topics · " +
          grammarTopics.reduce((n, t) => n + t.examples.length, 0) +
          " examples · 33 lessons",
      )}
      <Grammar s={s} save={update} standalone go={go} course={course} />
      <details className="panel">
        <summary>Grammar lessons · فهرست درس‌ها</summary>
        {course.slice(0, 33).map((l, i) => (
          <button className="item" key={l.slug} onClick={() => go("lesson", i)}>
            {l.en.title} · {l.fa.title}
          </button>
        ))}
      </details>
    </>
  );
}
function Academy() {
  const [filter, F] = useState("all"),
    [q, Q] = useState("");
  return (
    <>
      {header(
        "Library",
        "Academy",
        "75 bilingual lessons · Study in any order",
      )}
      <div className="row">
        <input
          placeholder="Search English or فارسی"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <select value={filter} onChange={(e) => F(e.target.value)}>
          {["all", "grammar", "vocabulary", "practice", "books"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <div className="panel">
        {filter === "books"
          ? books.map((b, i) => (
              <a
                key={i}
                className="item"
                target="_blank"
                rel="noreferrer"
                href={"/api/book/" + i}
              >
                {b}
              </a>
            ))
          : course.map(
              (l, i) =>
                (filter === "all" || filter === l.chapter) &&
                (l.en.title + l.fa.title)
                  .toLowerCase()
                  .includes(q.toLowerCase()) && (
                  <button
                    className="item"
                    key={l.slug}
                    onClick={() => go("lesson", i)}
                  >
                    <b className={"tile c" + (i % 4)}>{i + 1}</b>
                    <div className="grow">
                      {l.en.title}
                      <small>{l.fa.title}</small>
                    </div>
                    {s.done[l.slug] ? <Check /> : <ChevronRight />}
                  </button>
                ),
            )}
      </div>
      <div className="sectionLabel">ابزارهای تمرینی · Practice tools</div>
      {["all", "grammar"].includes(filter) && <Grammar s={s} save={update} />}
      <Workshops />
      <Skills all />
    </>
  );
}
import { Check as SmartCheck, Feedback, Mistakes } from "./components/Feedback";
import { storeResult } from "./lib/checking";
function Quiz({ q, fa }: any) {
  const id = q.id,
    old = s.answers[id],
    v = s.draft[id] ?? (q.items || q.left ? [] : ""),
    set = (x) => draft(id, x);
  const ans = q.type === "match" ? q.answer.map((x) => x[1]) : q.answer;
  const options = q.choices || q.lines,
    labels = q.right || q.bins;
  const base = {
    id: "quiz:" + id,
    quiz: id,
    task: q.prompt,
    rule: q.rubric || q.explain || "",
    reference: q.model_answer || "",
    topic: q.tags?.[0] || course[idx].en.title,
    lesson: idx,
  };
  function submit(ok) {
    if (q.type !== "text" || old?.open) {
      const format = (x) =>
        options
          ? options[x]
          : Array.isArray(x)
            ? x
                .map((j, i) =>
                  labels
                    ? (q.left || q.items)[i] + " → " + labels[j]
                    : q.items[j],
                )
                .join(labels ? " · " : " ")
            : x;
      const reference = q.type === "text" ? base.reference : format(ans);
      storeResult(
        s,
        { ...base, kind: q.type === "text" ? "exercise" : "fixed", reference },
        format(v),
        {
          verdict: ok ? "correct" : "wrong",
          category: ok ? "none" : quizCategory(q, course[idx], idx),
          correction: reference,
          why: base.rule,
          model: old?.open ? "Self review" : "Answer key",
        },
      );
    }
    s.answers[id] = { ok };
    if (!ok)
      s.errors[id] = {
        count: (s.errors[id]?.count || 0) + 1,
        prompt: q.prompt,
        idx,
        day: s.day,
      };
    else {
      delete s.errors[id];
      done(id);
    }
    update();
  }
  return (
    <div className="quiz" dir={fa ? "rtl" : "ltr"}>
      <div className="quizEyebrow">
        {fa ? "تمرین · Practice" : "Practice"}
      </div>
      <strong className="quizPrompt" dir="auto">
        {q.prompt}
      </strong>
      {options ? (
        options.map((x, i) => {
          const en = isEnglishOnly(String(x));
          return (
            <button
              disabled={!!old}
              dir={en ? "ltr" : "auto"}
              lang={en ? "en" : undefined}
              className={
                "option " +
                (old && i === ans ? "yes" : i === v ? "selected" : "")
              }
              key={i}
              onClick={() => set(i)}
            >
              {x}
            </button>
          );
        })
      ) : q.type === "text" ? (
        <Input id={id} area disabled={!!old} />
      ) : q.type === "order" ? (
        <div className="orderBox" dir="ltr">
          <div className="orderPreview" dir="ltr">
            {v.length === 0 ? (
              <span className="orderPlaceholder">
                Click words in order to build the sentence…
              </span>
            ) : (
              v.map((itemIdx, pos) => (
                <button
                  key={pos}
                  type="button"
                  disabled={!!old}
                  className="orderToken"
                  title="Click to remove"
                  onClick={() => set(v.filter((_, k) => k !== pos))}
                >
                  {q.items[itemIdx]}
                </button>
              ))
            )}
          </div>
          <div className="orderBank" dir="ltr">
            {q.items.map((x, i) => (
              <button
                key={i}
                type="button"
                disabled={!!old || v.includes(i)}
                onClick={() => set([...v, i])}
              >
                {x}
              </button>
            ))}
          </div>
          <div className="orderActions">
            <button
              type="button"
              className="ghost"
              disabled={!!old || v.length === 0}
              onClick={() => set([])}
            >
              Reset
            </button>
          </div>
        </div>
      ) : (
        (q.left || q.items).map((x, i) => (
          <div key={i} className="quizMatchRow">
            <bdi>{x}</bdi>{" "}
            <select
              disabled={!!old}
              value={v[i] ?? ""}
              onChange={(e) => {
                let a = [...v];
                a[i] = +e.target.value;
                set(a);
              }}
            >
              <option disabled value="">
                —
              </option>
              {labels.map((y, j) => (
                <option value={j} key={j}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        ))
      )}
      {!old && (
        <div className="quizActions">
          {q.type === "text" && s.mode !== "off" ? (
            <SmartCheck
              key={id}
              s={s}
              save={update}
              value={v}
              spec={{ ...base, kind: "exercise" }}
              onResult={(ok) => submit(ok)}
              label={fa ? "بررسی پاسخ" : "Check answer"}
            />
          ) : (
            <button
              className="primary"
              disabled={
                (typeof v === "string" && !v.trim()) ||
                (Array.isArray(v) &&
                  (v.length !== ans.length || ans.some((_, i) => v[i] == null)))
              }
              onClick={() =>
                q.type === "text"
                  ? ((s.answers[id] = { open: true }), update())
                  : submit(JSON.stringify(ans) === JSON.stringify(v))
              }
            >
              {fa ? "بررسی پاسخ" : "Check answer"}
            </button>
          )}
        </div>
      )}
      {!old && (
        <details className="gReveal quizHint">
          <summary>
            {fa ? "نمایش پاسخ و دلیل" : "Show answer and explanation"}
          </summary>
          <div className="gKey">
            {options ? (
              <strong
                dir={isEnglishOnly(String(options[ans])) ? "ltr" : "auto"}
                lang={isEnglishOnly(String(options[ans])) ? "en" : undefined}
              >
                {options[ans]}
              </strong>
            ) : q.type === "text" ? (
              <p dir={isEnglishOnly(String(q.model_answer || "")) ? "ltr" : "auto"}>
                {q.model_answer}
              </p>
            ) : q.type === "order" ? (
              <p dir="ltr" lang="en">
                {ans.map((j) => q.items[j]).join(" ")}
              </p>
            ) : (
              <ol>
                {ans.map((j, i) => (
                  <li key={i}>
                    <bdi>{(q.left || q.items)[i]}</bdi> → <bdi>{labels[j]}</bdi>
                  </li>
                ))}
              </ol>
            )}
            <p dir="auto">{q.explain || q.rubric}</p>
          </div>
        </details>
      )}
      {old && (
        <>
          <p dir="auto">
            {old.open ? "Compare" : old.ok ? "✓ Correct" : "Try again"} ·{" "}
            {q.explain || q.model_answer || q.rubric}
          </p>
          {q.type === "text" && (
            <>
              {!old.open && <Feedback r={s.checked?.[base.id]} />}
              <p dir="auto">{q.rubric}</p>
              <Coach
                key={id}
                text={v}
                prompt={
                  "Evaluate this short language exercise, using the rubric. Task: " +
                  q.prompt +
                  " Rubric: " +
                  q.rubric +
                  " Reference: " +
                  q.model_answer
                }
              />
            </>
          )}
          {options && (
            <p
              dir={isEnglishOnly(String(options[ans])) ? "ltr" : "auto"}
              lang={isEnglishOnly(String(options[ans])) ? "en" : undefined}
            >
              <b>{options[ans]}</b>
            </p>
          )}
          {labels && (
            <ol>
              {ans.map((j, i) => (
                <li key={i}>
                  <bdi>{(q.left || q.items)[i]}</bdi> → <bdi>{labels[j]}</bdi>
                </li>
              ))}
            </ol>
          )}
          {q.type === "order" && (
            <p dir="ltr" lang="en">
              {ans.map((i) => q.items[i]).join(" ")}
            </p>
          )}
          {old.open && (
            <>
              <button onClick={() => submit(true)}>Meets the rubric</button>
              <button onClick={() => submit(false)}>Needs work</button>
            </>
          )}
          <button
            onClick={() => {
              delete s.answers[id];
              if (q.type !== "text") delete s.draft[id];
              update();
            }}
          >
            Retry
          </button>
        </>
      )}
    </div>
  );
}
function Lesson() {
  const l = course[idx],
    [fa, F] = useState(s.day <= 30),
    [word, W] = useState(""),
    [hint, H] = useState("");
  const source = fa ? l.fa : l.en;
  const addCard = (j) => {
    const a = l.en.cards[j],
      f = l.fa.cards[j];
    if (!s.cards[a.q]) s.cards[a.q] = { idx, back: a.a, fa: f?.a };
    update();
  };
  const qs = l.fa.blocks.filter((x) => x.id);
  const jumpTo = (targetId: string) =>
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const doneCount = qs.filter((q) => s.answers[q.id]?.ok).length;
  return (
    <>
      <button className="link" onClick={() => go("academy")}>
        ← Academy
      </button>
      {header(l.chapter, source.title)}
      <div className="panel lessonTop" dir={fa ? "rtl" : "ltr"}>
        <div className="lessonGoalRow">
          <div className="grow">
            <strong>{fa ? "هدف این درس" : "Lesson goals"}</strong>
            {(source.objectives?.length
              ? source.objectives
              : [source.summary]
            ).map((t, j) => (
              <p key={j} style={{ margin: "4px 0 0" }}>
                {t}
              </p>
            ))}
          </div>
          <div className="lessonProgress">
            <span dir="ltr">
              {doneCount} / {qs.length}
            </span>
            <progress value={doneCount} max={qs.length} />
          </div>
        </div>
        <div className="lessonSteps">
          <button type="button" onClick={() => jumpTo("lesson-study")}>
            {fa ? "۱. آموزش و تمرین" : "1. Lesson & practice"}
          </button>
          <button type="button" onClick={() => jumpTo("lesson-revision")}>
            {fa ? "۲. تمرین بازنویسی" : "2. Revision draft"}
          </button>
          <button type="button" onClick={() => jumpTo("lesson-tools")}>
            {fa ? "۳. ابزارها و مرور" : "3. Extra tools & recall"}
          </button>
        </div>
      </div>
      {!fa && s.day > 30 && s.day <= 60 && <p dir="rtl">{l.fa.summary}</p>}
      <div className="row sticky lessonBar">
        <button onClick={() => F(!fa)}>
          <Languages />
          {fa ? "English" : "توضیح فارسی"}
        </button>
        <button
          onClick={() => {
            let t = window.getSelection()?.toString();
            W(t || word);
          }}
        >
          <Bookmark /> Select text to save
        </button>
      </div>
      {word && (
        <div className="quiz">
          <strong>{word}</strong>
          <Voice text={word} paid={s.mode === "paid"} />
          <p dir="rtl">{l.fa.summary}</p>
          <details>
            <summary>فارسی · متن کامل درس</summary>
            <div dir="rtl">
              {l.fa.blocks
                .filter((x) => typeof x === "string")
                .map((x, i) => (
                  <div key={i}>{md(x)}</div>
                ))}
            </div>
          </details>
          <input
            placeholder="Meaning / context"
            value={hint}
            onChange={(e) => H(e.target.value)}
          />
          <button
            onClick={() => {
              s.cards[word] = {
                back: hint || l.fa.summary,
                idx,
                context: l.en.blocks
                  .find((x) => typeof x === "string" && x.includes(word))
                  ?.split("\n")
                  .find((x) => x.includes(word)),
              };
              W("");
              update();
            }}
          >
            Save to review
          </button>
          <button onClick={() => W("")}>Cancel</button>
          <Coach
            text={word}
            prompt="Explain this expression in Persian with an example"
          />
        </div>
      )}
      <div id="lesson-study" className="sectionLabel" dir={fa ? "rtl" : "ltr"}>
        {fa ? "قدم ۱ · آموزش و تمرین‌های درس" : "Step 1 · Lesson & practice"}
      </div>
      <article
        className="panel lessonBody"
        dir={fa ? "rtl" : "ltr"}
        onTouchEnd={() =>
          setTimeout(() => {
            let w = window.getSelection()?.toString().trim();
            if (w && w.length < 400) W(w);
          }, 150)
        }
        onMouseUp={() => {
          let w = window.getSelection()?.toString().trim();
          if (w && w.length < 400) W(w);
        }}
      >
        {source.blocks.map((x, i) =>
          typeof x === "string" ? (
            <div key={i}>{md(x)}</div>
          ) : (
            <Quiz
              key={x.id}
              fa={fa}
              q={{ ...qs.find((y) => y.id === x.id), ...x }}
            />
          ),
        )}
      </article>
      <div id="lesson-revision" className="sectionLabel" dir={fa ? "rtl" : "ltr"}>
        {fa
          ? "قدم ۲ · تمرین بازنویسی (بعد از خواندن درس)"
          : "Step 2 · Apply the rule"}
      </div>
      <Contrast
        key={"contrast:" + l.slug}
        i={idx}
        s={s}
        save={update}
        title={l.en.title}
        fa={fa}
      />
      <div id="lesson-tools" className="sectionLabel" dir={fa ? "rtl" : "ltr"}>
        {fa
          ? "قدم ۳ · ابزارهای کمکی و مرور (اختیاری)"
          : "Step 3 · Extra tools & recall"}
      </div>
      {l.chapter === "grammar" && (
        <Grammar key={"grammar:" + l.slug} s={s} save={update} lesson={idx} />
      )}
      <div className="panel" dir={fa ? "rtl" : "ltr"}>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>
            {fa ? "مرور و فلش‌کارت · Recall" : "Recall"}
          </h2>
          <button onClick={() => l.en.cards.forEach((_, j) => addCard(j))}>
            Save all lesson cards
          </button>
        </div>
        {source.cards.map((c, j) => (
          <details key={j}>
            <summary>{c.q}</summary>
            <p>{c.a}</p>
            <button
              disabled={!!s.cards[l.en.cards[j].q]}
              onClick={() => addCard(j)}
            >
              {s.cards[l.en.cards[j].q] ? "Saved" : "Add to review"}
            </button>
          </details>
        ))}
      </div>
      {!task && (
        <button
          className="primary"
          onClick={() => {
            done(l.slug);
            complete();
          }}
        >
          Complete lesson <Check />
        </button>
      )}
    </>
  );
}
function Review() {
  const [busy, B] = useState(false),
    [error, E] = useState(""),
    [show, S] = useState(false),
    k = due()[0],
    card = s.cards[k];
  return (
    <>
      {header(
        "Memory",
        "Review",
        due().length + " due · " + Object.keys(s.cards).length + " saved",
      )}
      <DailyLink s={s} open={() => go("vocabulary", 1)} />
      <ContrastLink s={s} open={()=>go("vocabulary",2)} />
      <Training s={s} save={update} />
      <div className="panel">
        {card ? (
          <>
            <h2>{k}</h2>
            {error && <p role="alert">{error}</p>}
            <p>{card.context}</p>
            {show ? (
              <>
                <p dir="auto">{card.back}</p>
                <p dir="rtl">{card.fa}</p>
                {["Again", "Hard", "Good", "Easy"].map((l, i) => (
                  <button
                    key={i}
                    disabled={busy}
                    onClick={async () => {
                      B(true);
                      E("");
                      try {
                        await rateCard(s, k, card, i + 1, api);
                        S(false);
                        update(true);
                      } catch (e) {
                        E(e.message);
                      } finally {
                        B(false);
                      }
                    }}
                  >
                    {l}
                  </button>
                ))}
              </>
            ) : (
              <button onClick={() => S(true)}>Reveal</button>
            )}
          </>
        ) : (
          <p>No cards due. Select a phrase in any lesson to save it.</p>
        )}
        <details>
          <summary>My cards</summary>
          {Object.entries<any>(s.cards).map(([k, c]) => (
            <p key={k}>
              {k} · {c.back}{" "}
              <button
                onClick={() => {
                  if (c.lex) {
                    s.lastWord = k;
                    update();
                    go("vocabulary");
                  } else go("lesson", c.idx);
                }}
              >
                Source
              </button>
              <button
                onClick={() => {
                  delete s.cards[k];
                  update();
                }}
              >
                Remove
              </button>
            </p>
          ))}
        </details>
      </div>
      <Mistakes s={s} save={update} go={go} done={done} />
      <div className="panel">
        <Grammar s={s} save={update} review />
        <Repair s={s} go={go} done={done} />
        <h2>Mistake bank</h2>
        {errors().map(([k, v]) => (
          <button
            className="item"
            key={k}
            onClick={() =>
              v.skill != null ? go("technique", v.skill) : go("lesson", v.idx)
            }
          >
            {v.count} × {v.prompt} →
          </button>
        ))}
        {!errors().length && <p>No unresolved lesson mistakes.</p>}
      </div>
      <Workshops />
      <div className="panel">
        <h3>Daily challenge · {drills[s.day % 7][0]}</h3>
        <p>{drills[s.day % 7][1]}</p>
        <Input
          id={"challenge" + s.day}
          area
          placeholder="Rewrite this sentence"
        />
        <SmartCheck
          s={s}
          save={update}
          value={s.draft["challenge" + s.day]}
          spec={{
            id: "challenge" + s.day,
            kind: "exercise",
            task: "Rewrite: " + drills[s.day % 7][1],
            reference: drills[s.day % 7][2],
            rule: drills[s.day % 7][3] || "",
            topic: drills[s.day % 7][0],
          }}
        />
        <details>
          <summary>Compare your revision</summary>
          {drills[s.day % 7].slice(2).join(" ")}
        </details>
      </div>
    </>
  );
}
function Rate(props: any) {
  return <Assessment {...props} s={s} api={api} save={update} />;
}
function Coach({ prompt, text }: any) {
  const [result, R] = useState<any>(),
    [busy, B] = useState(false);
  if (s.mode === "off") return null;
  async function run() {
    const provider = s.provider || "openai";
    const label = providerLabel(provider);
    if (
      s.mode === "paid" &&
      !confirm(
        "Send this prompt and text to " +
          label +
          " using your API key?",
      )
    )
      return;
    B(true);
    try {
      const a = await api("tutor", {
        mode: s.mode,
        provider,
        model: s.mode === "local" ? s.model : s.paid || "gpt-4.1-mini",
        answer: text,
        task: prompt,
        fa: s.day < 31 || !!s.fa || prompt.includes("Persian"),
      });
      R({ ...a, text });
      s.results[prompt] = { ...a, text };
      update();
    } catch (e) {
      R({ feedback: e.message, text });
    } finally {
      B(false);
    }
  }
  let a = result || s.results[prompt];
  return (
    <div className="coach">
      <button disabled={busy || !text?.trim()} onClick={run}>
        <Sparkles size={16} /> {busy ? "Thinking…" : "Ask coach"} ·{" "}
        {s.mode === "local" ? s.model : s.paid || "gpt-4.1-mini"}
      </button>
      {a && a.text === text && (
        <div dir="auto">
          <em>{a.evidence}</em>
          <div>{md(a.feedback || "")}</div>
          <small>
            AI feedback can be inaccurate. Check the lesson or ask a teacher.
          </small>
          <strong>{a.next_exercise}</strong>
          <Voice text={a.next_exercise} paid={s.mode === "paid"} />
        </div>
      )}
    </div>
  );
}
function Tutor() {
  const thread = s.dialogue || [],
    last = thread.at(-1),
    id = "turn" + (s.session || 0) + "-" + thread.length;
  const prompt =
    "Act as an IELTS Academic interviewer. Respond briefly to the learner and set the next exercise as a single natural English follow-up question. Previous exchange: " +
    thread
      .slice(-2)
      .map((t) => t.answer.slice(-450) + " / " + t.next_exercise.slice(0, 240))
      .join(" ");
  const response = s.results[prompt],
    question =
      last?.next_exercise ||
      "What is one skill you would like to improve this year, and why?";
  const transcript = (chat) =>
    chat.map((t, i) => (
      <div className="question" key={i}>
        <p dir="auto">{t.answer}</p>
        <p dir="auto">{t.feedback}</p>
        <strong>{t.next_exercise}</strong>
      </div>
    ));
  return (
    <>
      {header(
        "Practice partner",
        "AI tutor",
        "Ask a question in English or Persian, or practise a conversation.",
      )}
      <div className="panel">
        {thread.length > 0 && (
          <details>
            <summary>Conversation · {thread.length} turns</summary>
            {transcript(thread)}
          </details>
        )}
        <h3>{question}</h3>
        <Voice text={question} paid={s.mode === "paid"} />
        <Recorder key={"rec:" + id} id={id} />
        <Input
          area
          id={id}
          placeholder="Record and transcribe, or type your answer here."
        />
        <Coach key={"coach:" + id} prompt={prompt} text={s.draft[id]} />
        {response?.text && response.text === s.draft[id] && (
          <button
            className="primary"
            onClick={() => {
              s.dialogue = [...thread, { ...response, answer: s.draft[id] }];
              update(true);
            }}
          >
            Continue conversation →
          </button>
        )}
        {s.mode === "off" && (
          <p>Enable the local model in Settings for feedback.</p>
        )}
        {thread.length > 0 && (
          <button
            onClick={() => {
              s.pastChats = [...(s.pastChats || []), thread];
              s.dialogue = [];
              s.session = (s.session || 0) + 1;
              update(true);
            }}
          >
            Archive & start again
          </button>
        )}
        {(s.pastChats || []).map((chat, i) => (
          <details key={i}>
            <summary>Previous conversation {i + 1}</summary>
            {transcript(chat)}
          </details>
        ))}
      </div>
    </>
  );
}
function Config() {
  const [key, K] = useState(""),
    [msg, M] = useState(""),
    [providers, setProviders] = useState<any>(null),
    [health, setHealth] = useState<any>(appHealth),
    [healthBusy, setHealthBusy] = useState(false),
    [models, setModels] = useState<any[]>([]),
    [loadingModels, setLoadingModels] = useState(false),
    [modelsMsg, setModelsMsg] = useState(""),
    [freeOnly, setFreeOnly] = useState(
      ["openrouter", "opencode"].includes(s.provider || "openai"),
    );
  const loadHealth = () => {
    setHealthBusy(true);
    api("health")
      .then((h) => {
        appHealth = h;
        setHealth(h);
        if (h?.providers) {
          setProviders(h.providers);
          if (!s.customUrl && h.providers.customUrl) {
            s.customUrl = h.providers.customUrl;
            update();
          }
        }
      })
      .catch(() => {})
      .finally(() => setHealthBusy(false));
  };
  const loadProviders = () =>
    api("providers")
      .then((info) => {
        setProviders(info);
        if (appHealth) appHealth = { ...appHealth, providers: info };
        if (!s.customUrl && info?.customUrl) {
          s.customUrl = info.customUrl;
          update();
        }
      })
      .catch(() => {});
  useEffect(() => {
    loadProviders();
    loadHealth();
  }, []);
  const activeProvider = s.provider || "openai";
  const hasSavedKey = providers ? !!providers[activeProvider] : null;
  async function discoverModels() {
    setLoadingModels(true);
    setModelsMsg("");
    try {
      const data = await api(
        "providers/" +
          activeProvider +
          "/models?free_only=" +
          (freeOnly ? "1" : "0"),
      );
      const list = Array.isArray(data?.models) ? data.models : [];
      setModels(list);
      if (list.length > 0 && !list.some((m) => m.id === s.paid)) {
        s.paid = list[0].id;
        update();
      }
      setModelsMsg(
        list.length
          ? `${list.length} model${list.length === 1 ? "" : "s"} loaded`
          : "No matching models found.",
      );
    } catch (e) {
      setModels([]);
      setModelsMsg(e.message || "Could not load models.");
    } finally {
      setLoadingModels(false);
    }
  }
  return (
    <>
      {header("Preferences", "Settings")}
      <div className="panel">
        <h3>AI provider</h3>
        {["local", "paid", "off"].map((x, i) => (
          <button
            key={x}
            className={s.mode === x ? "selected" : ""}
            onClick={() => {
              s.mode = x;
              update();
            }}
          >
            {["Free · Ollama", "Paid · OpenAI", "Disabled"][i]}
          </button>
        ))}
        {s.mode === "local" ? (
          <p>
            Text stays on this laptop.{" "}
            <select
              value={s.model}
              onChange={(e) => {
                s.model = e.target.value;
                update();
              }}
            >
              <option>qwen3.5:4b</option>
              <option>qwen3.5:9b</option>
            </select>
          </p>
        ) : s.mode === "paid" ? (
          <>
            <p>
              Paid ratings send the submitted text or local transcripts and
              acoustic summaries. Original speech requires separate opt-in
              (OpenAI only). API fees apply. The model field controls text
              coaching and ratings. Local exam audio is always free.
            </p>
            <div
              className="row"
              style={{ flexWrap: "wrap", justifyContent: "flex-start" }}
            >
              <select
                aria-label="Online provider"
                value={s.provider || "openai"}
                onChange={(e) => {
                  const next = e.target.value;
                  const oldDefault =
                    !s.paid ||
                    Object.values(DEFAULT_MODELS).includes(s.paid) ||
                    s.paid.startsWith("gpt-") ||
                    s.paid.startsWith("gemini-") ||
                    s.paid.endsWith(":free") ||
                    s.paid.endsWith("-free") ||
                    s.paid === "big-pickle";
                  s.provider = next;
                  if (oldDefault && DEFAULT_MODELS[next]) {
                    s.paid = DEFAULT_MODELS[next];
                  }
                  setModels([]);
                  setModelsMsg("");
                  setFreeOnly(next === "openrouter" || next === "opencode");
                  update();
                }}
              >
                <option value="openai">OpenAI</option>
                <option value="gemini">Google Gemini</option>
                <option value="openrouter">OpenRouter (Free &amp; Paid)</option>
                <option value="opencode">OpenCode Zen (Free &amp; Paid)</option>
                <option value="custom">Custom OpenAI-compatible</option>
              </select>
              {(s.provider || "openai") === "custom" && (
                <input
                  style={{ minWidth: 260, flex: "1 1 260px" }}
                  placeholder="https://api.example.com/v1"
                  aria-label="Custom API base URL"
                  value={s.customUrl ?? ""}
                  onChange={(e) => {
                    s.customUrl = e.target.value;
                    update();
                  }}
                />
              )}
              <input
                style={{ minWidth: 230, flex: "1 1 230px" }}
                value={s.paid ?? "gpt-4.1-mini"}
                onChange={(e) => {
                  s.paid = e.target.value;
                  update();
                }}
              />
              <input
                type="password"
                style={{ minWidth: 260, flex: "1 1 260px" }}
                placeholder="Personal API key · laptop only"
                value={key}
                onChange={(e) => K(e.target.value)}
              />
              <button
                onClick={() =>
                  api("key", {
                    provider: s.provider || "openai",
                    key,
                    baseUrl: s.customUrl || "",
                  })
                    .then(() => {
                      M(key ? "Key saved" : "Key cleared");
                      K("");
                      loadProviders();
                    })
                    .catch((e) => M(e.message))
                }
              >
                {key ? "Save key" : "Clear key"}
              </button>
            </div>
            <div
              className="row"
              style={{
                flexWrap: "wrap",
                justifyContent: "flex-start",
                marginTop: 8,
              }}
            >
              <button
                type="button"
                disabled={loadingModels}
                onClick={discoverModels}
              >
                {loadingModels
                  ? "Loading models…"
                  : freeOnly
                    ? "Find free models · یافتن مدل‌های رایگان"
                    : "Load models · دریافت مدل‌ها"}
              </button>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <input
                  type="checkbox"
                  checked={freeOnly}
                  onChange={(e) => setFreeOnly(e.target.checked)}
                />
                Free only · فقط رایگان‌ها
              </label>
              {modelsMsg && (
                <small className="muted" role="status">
                  {modelsMsg}
                </small>
              )}
            </div>
            {models.length > 0 && (
              <select
                aria-label="Discovered models"
                style={{ width: "100%", marginTop: 6 }}
                value={models.some((m) => m.id === s.paid) ? s.paid : ""}
                onChange={(e) => {
                  if (e.target.value) {
                    s.paid = e.target.value;
                    update();
                  }
                }}
              >
                {!models.some((m) => m.id === s.paid) && (
                  <option value="">Choose a discovered model…</option>
                )}
                {models.map((m) => {
                  const ctx = formatContext(m.context);
                  const tags = [
                    m.free ? "FREE" : "",
                    m.structured ? "★ JSON" : "",
                    ctx,
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <option key={m.id} value={m.id}>
                      {m.recommended ? "★ " : ""}
                      {m.name} ({m.id}){tags ? " — " + tags : ""}
                    </option>
                  );
                })}
              </select>
            )}
            {(activeProvider === "openrouter" ||
              activeProvider === "opencode") && (
              <p className="muted" dir="rtl" style={{ marginTop: 6 }}>
                {activeProvider === "openrouter"
                  ? "در OpenRouter (openrouter.ai) و OpenCode Zen (opencode.ai) می‌توانید با کلید شخصی، مدل‌های رایگان ($0) را با دکمهٔ بالا پیدا و انتخاب کنید؛ سقف درخواست و سیاست حریم خصوصی تابع ارائه‌دهنده است."
                  : "در OpenCode Zen (opencode.ai) می‌توانید با کلید شخصی، مدل‌های رایگان چت ($0) مثل DeepSeek V4.1 Flash Free و Big Pickle را پیدا و انتخاب کنید؛ سقف درخواست و سیاست حریم خصوصی تابع ارائه‌دهنده است."}
                {isFreeModel(activeProvider, s.paid) && (
                  <>
                    {" "}
                    <strong dir="ltr">[{s.paid} · FREE]</strong>
                  </>
                )}
              </p>
            )}
            {hasSavedKey !== null && (
              <p className="muted" role="status">
                {hasSavedKey
                  ? "Key saved on this laptop for " + activeProvider + "."
                  : "No key saved yet for " + activeProvider + "."}
              </p>
            )}
          </>
        ) : null}
        <p>
          <input
            type="checkbox"
            checked={!!s.fa}
            onChange={() => {
              s.fa = !s.fa;
              update();
            }}
          />{" "}
          Always explain in Persian
        </p>
        <div className="row" style={{ marginTop: 10 }}>
          <span>Appearance</span>
          <div>
            {["light", "dark"].map((t) => (
              <button
                key={t}
                className={
                  (document.documentElement.dataset.theme || "light") === t
                    ? "selected"
                    : ""
                }
                onClick={() => {
                  document.documentElement.dataset.theme = t;
                  try {
                    localStorage.setItem("summit-theme", t);
                  } catch {}
                  update();
                }}
              >
                {t === "light" ? <Sun size={15} /> : <Moon size={15} />}
                {t === "light" ? "Light" : "Dark"}
              </button>
            ))}
          </div>
        </div>
        {msg}
      </div>
      <div className="panel">
        <div className="row" style={{ flexWrap: "wrap" }}>
          <h3 style={{ margin: 0 }}>System diagnostics · وضعیت سرویس‌های محلی</h3>
          <button type="button" disabled={healthBusy} onClick={loadHealth}>
            {healthBusy ? "Checking…" : "Refresh"}
          </button>
        </div>
        {health ? (
          <div className="healthGrid">
            <div className="healthCard">
              <strong>
                <span className={"healthDot " + (health.server ? "ok" : "warn")} />
                Local server
              </strong>
              <small>127.0.0.1:{health.port}</small>
            </div>
            <div className="healthCard">
              <strong>
                <span className={"healthDot " + (health.ollama ? "ok" : "warn")} />
                Ollama (18337)
              </strong>
              <small>
                {health.ollama
                  ? (() => {
                      const all: string[] = health.ollamaModels || [];
                      const summit = all.filter((m) =>
                        ["qwen3.5:4b", "qwen3.5:9b"].includes(m),
                      );
                      if (summit.length > 0) {
                        const extra = all.length - summit.length;
                        return (
                          summit.join(", ") +
                          (extra > 0 ? ` (+${extra} other)` : "")
                        );
                      }
                      return all.length
                        ? `${all.length} model${all.length === 1 ? "" : "s"} installed`
                        : "Running";
                    })()
                  : "Offline (optional for paid/off)"}
              </small>
            </div>
            <div className="healthCard">
              <strong>
                <span
                  className={
                    "healthDot " + (health.tts === "kokoro" ? "ok" : "warn")
                  }
                />
                Local voice
              </strong>
              <small>
                {health.tts === "kokoro"
                  ? "Kokoro-82M (24 kHz)"
                  : "Piper fallback"}
              </small>
            </div>
            <div className="healthCard">
              <strong>
                <span className={"healthDot " + (health.phones ? "ok" : "warn")} />
                Acoustic model
              </strong>
              <small>{health.phones ? "Wav2Vec2 ONNX ready" : "Not installed"}</small>
            </div>
            <div className="healthCard">
              <strong>
                <span
                  className={
                    "healthDot " +
                    (health.providers?.[activeProvider] ? "ok" : "warn")
                  }
                />
                Online key ({activeProvider})
              </strong>
              <small>
                {health.providers?.[activeProvider]
                  ? "Configured locally"
                  : "Not saved yet"}
              </small>
            </div>
          </div>
        ) : (
          <p className="muted" style={{ marginTop: 8 }}>
            {healthBusy
              ? "Checking local services…"
              : "Click Refresh to check local server, Ollama, voice, and acoustic models."}
          </p>
        )}
      </div>
      <div className="panel">
        <div className="row" style={{ flexWrap: "wrap" }}>
          <div>
            <h3 style={{ margin: 0 }}>Learner profile &amp; sync</h3>
            <small className="muted">
              Active: {currentProfile().name} · Band{" "}
              {Number(currentProfile().targetBand).toFixed(1)} ·{" "}
              {profilesState.profiles.length} profile
              {profilesState.profiles.length === 1 ? "" : "s"}
            </small>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              profileModalOpen = true;
              refresh();
            }}
          >
            Manage profiles &amp; sync
          </button>
        </div>
      </div>
      <div className="panel">
        <h3>Desktop &amp; shortcuts</h3>
        <p className="muted">
          <code>Ctrl+K</code> Quick jump · <code>Alt+T</code> Light / Dark theme ·{" "}
          <code>Alt+F</code> Focus mode · <code>Esc</code> Close dialog / menu
        </p>
        <p className="muted" dir="rtl">
          در نسخهٔ دسکتاپ ویندوز (<code>Summit Desktop.exe</code>)، آیکون برنامه
          در System Tray کنار ساعت قرار می‌گیرد (باز کردن، بارگذاری مجدد و خروج
          تمیز). برای ساخت شورتکات روی دسکتاپ می‌توانید فایل{" "}
          <code>Create Desktop Shortcut.cmd</code> را اجرا کنید.
        </p>
      </div>
      <div className="panel">
        <h3>Study data</h3>
        <p>Only back up after the status reads Saved. Keep the ZIP private.</p>
        {status==="Saved" && !dirty && !saving && !locked && <a href="/api/backup">Download backup with recordings</a>}
        <p>Restore an Academy ZIP. This replaces current progress.</p>
        <input
          type="file"
          accept=".zip"
          disabled={status!=="Saved" || dirty || saving || locked}
          onChange={async (e) => {
            const input=e.currentTarget;
            if (!input.files?.length || dirty || saving || locked) return;
            const version=rev;
            let fd = new FormData();
            fd.append("file", input.files[0]);
            input.disabled=true;
            try {
              const info=await api("preview-backup",fd);
              if(version!==rev || dirty || saving || locked) throw Error("Progress changed. Select the backup again.");
              if(!confirm(`این نسخه شامل ${info.cards} کارت، ${info.recordings} ضبط، ${info.assessments} ارزیابی و ${info.errors} خطاست.\nپیشرفت فعلی جایگزین می‌شود. ادامه می‌دهی؟`))return;
              await api("restore/" + version, fd);
              location.reload();
            } catch (e) {
              alert(e.message);
            } finally {
              input.value="";
              input.disabled=dirty||saving||locked;
            }
          }}
        />
      </div>
    </>
  );
}
function Reading({ test = false, n = 0 }: any) {
  const day = page === "revisitReading" ? idx : s.day;
  let id = test ? "exam" + idx + "r" + n : "read" + day;
  let { title, paragraphs, q } = passage(
    test ? idx * 3 + n : 12 + ((day - 1) % 12),
  );
  return (
    <>
      {!test && header("Reading", "Find the evidence")}
      {!test && <Skills start={(day - 1) % 12} />}
      <div className="panel">
        <h2>{title}</h2>
        {paragraphs.map((t, i) => (
          <p key={i}>
            <strong>{"ABCD"[i]}　</strong>
            {t}
          </p>
        ))}
        <Questions {...{ id, test, q, paragraphs }} />
        {!test && (
          <button onClick={() => go("lesson", 68)}>Learn the strategy →</button>
        )}
      </div>
    </>
  );
}
function Questions({ id, test, q, paragraphs = [] }: any) {
  const mark = () => {
    let score = q.filter(
      ([_, a], i) => clean(s.draft[id + ":" + i]) === clean(a),
    ).length;
    if (!test)
      q.forEach(([prompt, answer, n], i) => {
        const key = id + ":" + i;
        const submitted = s.draft[key]?.trim();
        if (!submitted) return;
        const ok = clean(submitted) === clean(answer);
        if (ok && !s.checked?.[key]) return;
        const listening = id.startsWith("audio");
        const why = listening
          ? "این بخش را از زمان " +
            n +
            " دوباره گوش کن و کلمهٔ شنیده‌شده را با املای پاسخ مقایسه کن."
          : answer === "Not Given"
            ? "متن برای تأیید یا رد این ادعا شواهد کافی نمی‌دهد."
            : String(paragraphs[n] || n);
        storeResult(
          s,
          {
            id: key,
            source: id,
            kind: "fixed",
            task: prompt,
            reference: answer,
            rule: "",
            topic:
              (listening ? "Listening · Track " : "Reading · Day ") +
              id.replace(/\D/g, "") +
              " · Q" +
              (i + 1),
          },
          submitted,
          {
            verdict: ok ? "correct" : "wrong",
            category: ok ? "none" : listening ? "listening" : "reading",
            why,
            correction: answer,
            model: "Answer key",
          },
        );
      });
    s.results[id] = [score, q.length];
    if (id.startsWith("audio")) s.lastAudio = score / Math.max(1, q.length);
    if (score / q.length < 0.75)
      s.picks = [id.startsWith("audio") ? 69 : 68, ...(s.picks || [])]
        .filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, 3);
    update();
  };
  let result = s.results[id];
  return (
    <>
      <h3>One word per gap · True / False / Not Given</h3>
      {q.map(([p, a, n], i) => (
        <div className="question" key={i}>
          <label>
            {i + 1}. {p}
          </label>
          <Input id={id + ":" + i} disabled={!!result} />
          {result && (
            <p>
              {clean(s.draft[id + ":" + i] ?? s.draft[id + i]) === clean(a)
                ? "✓"
                : "✗"}{" "}
              {a} ·{" "}
              {a === "Not Given"
                ? "The passage gives no evidence either way."
                : paragraphs[n] || n}
            </p>
          )}
        </div>
      ))}
      {!test &&
        (result ? (
          <>
            <h3>{result.join(" / ")}</h3>
            <button
              onClick={() => {
                delete s.results[id];
                update();
              }}
            >
              Try again
            </button>
          </>
        ) : (
          <button className="primary" onClick={mark}>
            Check answers
          </button>
        ))}
    </>
  );
}
function Listening({ test = false, n = 0 }: any) {
  const available = Object.keys(tracks)
    .map(Number)
    .filter((x) => !reservedAudio.includes(x) && !reserved.includes(x));
  const [i, I] = useState(
    test
      ? reserved[idx * 4 + n]
      : page === "revisitListening" && available.includes(idx)
        ? idx
        : available[(s.day - 1) % available.length],
  );
  const words = tracks[i] || [],
    blanks = gaps(words),
    id = test ? "exam" + idx + "l" + n : "audio" + i;
  const ref = useRef<HTMLAudioElement>(null);
  const seek = (t) => {
    ref.current.currentTime = t;
    ref.current.play();
  };
  const q = blanks.map((j, b) => [
    words
      .slice(Math.max(0, j - 4), j)
      .map((w) => w[2])
      .join(" ") +
      " ___ " +
      words
        .slice(j + 1, j + 4)
        .map((w) => w[2])
        .join(" "),
    words[j][2],
    words[j][0] + "s",
  ]);
  return (
    <>
      {!test &&
        header(
          "Listening",
          "Listen & shadow",
          "Personal Collins audio · Automatic transcripts may contain errors.",
        )}
      {!test && <ListeningDetails s={s} save={update}/>}
      {!test && <Skills start={12 + ((s.day - 1) % 4)} />}
      <div className="panel">
        {!test && (
          <select value={i} onChange={(e) => I(+e.target.value)}>
            {available.map((v) => (
              <option key={v} value={v}>
                Track {v}
              </option>
            ))}
          </select>
        )}
        <audio
          preload="metadata"
          key={i}
          controls
          ref={ref}
          src={"/api/audio/" + i}
        />
        {q.length > 0 ? (
          <Questions {...{ id, test, q }} />
        ) : (
          <>
            <p>Listen once. Write down details, then repeat aloud.</p>
            <Input area id={id + "notes"} />
          </>
        )}
        {!test && (
          <>
            <details>
              <summary>Timed transcript · select any word to replay</summary>
              {words.map(([t, end, w], j) => (
                <button key={j} className="word" onClick={() => seek(t)}>
                  {w}
                </button>
              ))}
            </details>
            <LoopPractice
              key={i}
              words={words}
              track={i}
              player={ref}
              s={s}
              save={update}
              Recorder={Recorder}
            />
            <Recorder id={"shadow" + i} />
          </>
        )}
      </div>
    </>
  );
}
function Recorder({
  id,
  exam = false,
  onClip,
  locked = false,
  recordingChanged,
}: any) {
  const [busy, B] = useState(""),
    [msg, M] = useState(""),
    rec = useRef<MediaRecorder>(null);
  const mounted = useRef(true);
  const key = s.clips[id];
  async function send(f) {
    const fd = new FormData();
    fd.append("file", f);
    B("Saving");
    recordingChanged?.(true);
    try {
      let k = await api("upload", fd);
      if (key) s.clips[id + "old"] = key;
      s.clips[id] = k;
      update(true);
      if (onClip) await onClip(k);
    } catch (e) {
      M(e.message);
    } finally {
      B("");
      recordingChanged?.(false);
    }
  }
  async function toggle() {
    if (rec.current?.state === "recording") {
      rec.current.stop();
      return;
    }
    let stream: MediaStream;
    try {
      B("Opening microphone…");
      recordingChanged?.(true);
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      rec.current = r;
      let parts: any[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        send(new Blob(parts, { type: r.mimeType }));
      };
      r.start();
      B("Stop recording");
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      B("");
      recordingChanged?.(false);
      M("Microphone unavailable. Upload an audio file instead.");
    }
  }
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (rec.current?.state === "recording") rec.current.stop();
    };
  }, []);
  return (
    <div>
      <button
        disabled={locked || (!!busy && !busy.startsWith("Stop"))}
        onClick={toggle}
      >
        <Mic />
        {busy || "Record"}
      </button>{" "}
      <input
        type="file"
        disabled={locked || !!busy}
        accept="audio/*"
        onChange={(e) => e.target.files?.[0] && send(e.target.files[0])}
      />
      {msg}
      {[id, id + "old"].map(
        (k) =>
          s.clips[k] && (
            <div key={k}>
              {k !== id ? "Previous" : "Latest"}
              <audio controls src={"/api/clip/" + s.clips[k]} />
              <button
                onClick={async () => {
                  await api("clip/" + s.clips[k], null, "DELETE");
                  for (const id in s.assessed || {})
                    s.assessed[id] = s.assessed[id].filter(
                      (r) =>
                        r.kind !== "speech" ||
                        !r.source.split("|").includes(s.clips[k]),
                    );
                  delete s.clips[k];
                  update();
                }}
              >
                Delete
              </button>
            </div>
          ),
      )}
      {!exam && key && s.results["speech" + key] && (
        <p>
          {s.results["speech" + key].words} words ·{" "}
          {s.results["speech" + key].seconds}s ·{" "}
          {s.results["speech" + key].wpm || "—"} words/min · pauses ≥ 1.5 s at{" "}
          {s.results["speech" + key].pauses.join(", ") || "none"} · descriptive
          only
        </p>
      )}
      {key && !exam && !onClip && (
        <button
          onClick={async () => {
            B("Transcribing");
            try {
              const a = await api("fluency/" + key, {});
              s.results["speech" + key] = a;
              draft(id, a.text);
            } catch {
              M("Could not transcribe this clip.");
            } finally {
              B("");
            }
          }}
        >
          Transcribe locally
        </button>
      )}
    </div>
  );
}
function Writing({ test = false, prefix = "" }: any) {
  const i = test ? idx + 13 : s.day - 1,
    t = test
      ? [
          "evening classes",
          "tourist facilities",
          "paper products",
          "preventive medicine",
        ][idx]
      : topics[i % 30],
    kind = test ? idx : i % 4,
    values = [20 + (i % 15), 38 + (i % 12), 65 - (i % 8), 48 + (i % 20)],
    p = test
      ? [
          "Some cities charge drivers for entering busy districts. Do the benefits outweigh the disadvantages?",
          "Some people believe museums should return historical objects to their countries of origin. Discuss both sides and give your view.",
          "Many young people move away from small towns. What causes this trend and how could communities respond?",
          "The primary purpose of scientific research should be to solve immediate practical problems. To what extent do you agree?",
        ][idx]
      : s.dailyPrompts?.["write" + s.day + "w1"] ||
        (s.draft["write" + s.day + "w1"] ? writing(i) : dailyEssay(i));
  return (
    <>
      {!test && header("Writing studio", "Academic writing")}
      {!test && <WritingLab {...{ s, Coach, Input, Rate }} />}
      {!test && (
        <Combined s={s} prefix={"write" + s.day} talk={"talk" + s.day} />
      )}
      {[0, 1].map((n) => {
        let id = (test ? prefix : "write" + s.day) + "w" + n,
          prompt = n
            ? p
            : "Summarise the survey showing interest in " +
              t.toLowerCase() +
              " by year. Compare key features. " +
              values.join(", ") +
              " percent (2010, 2015, 2020, 2025).";
        if (!n && kind === 1)
          prompt =
            "Describe the changes to the site between 2000 and 2025. North is at the top. In 2000 the northern row was woodland, pond, fields and the southern row was car park, hall, fields. In 2025 the northern row was woodland, pond, visitor centre and the southern row was bus stop, hall, café.";
        if (!n && kind === 2)
          prompt =
            "Summarise how paper is recycled. Include an overview and the main stages. Collection → Sorting → Mixing with water → Screening → Removing ink → Pressing → Drying → New rolls.";
        if (!n && kind === 3)
          prompt =
            "Compare the share of residents interested in " +
            t.toLowerCase() +
            " across age groups. The table gives percentages in 2010 and 2025.";
        const ratingTask =
          prompt +
          (kind === 3 && !n
            ? " Ages 18–24, 25–39, 40–59, 60+. 2010 and 2025 percentages: " +
              values.join(", ") +
              " versus " +
              [...values].reverse().join(", ")
            : "");
        if (test) {
          s.tasks ??= {};
          s.tasks[id] = ratingTask;
        } else if (n) {
          s.dailyPrompts ??= {};
          s.dailyPrompts[id] = prompt;
        }
        return (
          <div className="panel" key={id}>
            <h3>
              Task {n + 1} · {n ? 40 : 20} minutes
            </h3>
            <p>
              {test && !n
                ? [
                    "The bar chart shows the percentage of people interested in evening classes.",
                    "The two plans show changes to a public site.",
                    "The diagram shows how waste paper is recycled.",
                    prompt,
                  ][kind] +
                  " Summarise the information by selecting and reporting the main features, and make comparisons where relevant."
                : prompt}
            </p>
            {n === 1 && (
              <p>
                Give reasons for your answer and include any relevant examples
                from your own knowledge or experience.
              </p>
            )}
            {kind === 2 && !n && (
              <div className="process">
                {[
                  "Collection",
                  "Sorting",
                  "Mixing with water",
                  "Screening",
                  "Removing ink",
                  "Pressing",
                  "Drying",
                  "New rolls",
                ].map((step, i) => (
                  <span key={step}>
                    {i ? " → " : ""}
                    <strong>{step}</strong>
                  </span>
                ))}
              </div>
            )}
            {!n &&
              kind === 0 &&
              values.map((v, j) => (
                <div className="chart" key={j}>
                  <small>{2010 + j * 5}</small>
                  <div style={{ width: v + "%" }} />
                  {v}%
                </div>
              ))}
            {!n && kind === 1 && (
              <div className="row">
                {["2000", "2025"].map((year, j) => (
                  <div key={year}>
                    <b>↑ N · {year}</b>
                    <div className="map">
                      {(j
                        ? [
                            "Woodland",
                            "Pond",
                            "Visitor centre",
                            "Bus stop",
                            "Hall",
                            "Café",
                          ]
                        : [
                            "Woodland",
                            "Pond",
                            "Fields",
                            "Car park",
                            "Hall",
                            "Fields",
                          ]
                      ).map((a, b) => (
                        <span key={b}>{a}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!n && kind === 3 && (
              <table>
                <thead>
                  <tr>
                    <th>Age</th>
                    <th>2010</th>
                    <th>2025</th>
                  </tr>
                </thead>
                <tbody>
                  {values.map((v, j) => (
                    <tr key={j}>
                      <td>{["18–24", "25–39", "40–59", "60+"][j]}</td>
                      <td>{v}%</td>
                      <td>{values[3 - j]}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <Input area id={id} placeholder="Write your response…" />
            <small>
              {s.draft[id]?.match(/\S+/g)?.length || 0} words · minimum{" "}
              {n ? 250 : 150}
            </small>
            {!test && (
              <>
                <SmartCheck
                  s={s}
                  save={update}
                  value={s.draft[id]}
                  spec={{
                    id: "language:" + id,
                    kind: "writing",
                    task: ratingTask,
                    rule: "Review the language of this draft. Focus on the most important error.",
                    reference: "",
                    topic: n ? "Writing 2" : "Writing 1",
                  }}
                />
                <Coach
                  prompt={
                    prompt +
                    (kind === 3 && !n
                      ? " 2010 and 2025 values for ages 18-24, 25-39, 40-59, 60+: " +
                        JSON.stringify(values) +
                        " vs " +
                        JSON.stringify([...values].reverse())
                      : "")
                  }
                  text={s.draft[id]}
                />
                <Rate
                  key={id}
                  id={id}
                  kind={n ? "essay" : "report"}
                  task={ratingTask}
                />
                <button onClick={() => draft(id + "prev", s.draft[id])}>
                  Keep version for comparison
                </button>
                <p>{s.draft[id + "prev"]}</p>
                <Criteria
                  s={s}
                  id={id}
                  draft={draft}
                  kind={n ? "essay" : "report"}
                />
                <Checklist list={rubric} id={id} />
              </>
            )}
          </div>
        );
      })}
    </>
  );
}
function Checklist({ list, id }) {
  return (
    <details>
      <summary>Self-check</summary>
      {list.map((x, i) => (
        <p key={i}>
          <input
            type="checkbox"
            checked={!!s.draft[id + "check" + i]}
            onChange={(e) => draft(id + "check" + i, e.target.checked)}
          />{" "}
          {x}
        </p>
      ))}
    </details>
  );
}
function Speaking({ test = false, prefix = "", remaining = 840 }: any) {
  const questions = test
    ? interviewQuestions[idx]
    : s.dailyPrompts?.["talk" + s.day] ||
      ([0, 1, 2].some(
        (n) =>
          s.clips["talk" + s.day + "s" + n] ||
          s.draft["talk" + s.day + "s" + n],
      )
        ? speaking(s.day - 1)
        : dailySpeech(s.day - 1, topics[(s.day - 1) % 30].toLowerCase()));
  if (!test) {
    s.dailyPrompts ??= {};
    s.dailyPrompts["talk" + s.day] = questions;
  }

  if (test) {
    s.tasks ??= {};
    s.tasks[prefix + "interview"] = questions.join(" / ");
  }
  if (test)
    return (
      <Interview
        index={idx}
        remaining={remaining}
        questions={questions}
        Recorder={Recorder}
        Input={Input}
        prefix={prefix}
      />
    );
  return (
    <>
      {header("Speaking studio", "Practice interview")}
      <Conversation
        key={s.day}
        {...{ s, api, save: update, Recorder, Rate, opening: questions[0] }}
      />
      <SoundPairs s={s} save={update} Recorder={Recorder} />
      <Rate
        key={"talk" + s.day}
        id={"talk" + s.day + "interview"}
        kind="speech"
        clips={[0, 1, 2].map((n) => "talk" + s.day + "s" + n)}
        task={questions.join(" / ")}
      />
      {questions.map((p, i) => {
        const id = (test ? "exam" + idx : "talk" + s.day) + "s" + i;
        return (
          <div className="panel" key={id}>
            <h3>
              Part {i + 1} ·{" "}
              {["Interview", "1 min preparation · 2 min talk", "Discussion"][i]}
            </h3>
            <p>{p}</p>
            <details className="gReveal" key={id + "sample"}>
              <summary>
                {i === 1
                  ? "Sample opening · نمونهٔ شروع روایت"
                  : "Sample answer · پاسخ نمونه"}
              </summary>
              <p dir="rtl">
                {
                  [
                    "با پاسخ مستقیم شروع کن، بعد یک مثال شخصی بیاور.",
                    "این نمونه شروع روایت است. برای یک تا دو دقیقه صحبت، جزئیات زمان، مکان، واکنش افراد و نتیجه را با تجربهٔ خودت بسط بده.",
                    "یک نظر بیان کن و با دلیل، مثال و بیان یک محدودیت از آن پشتیبانی کن.",
                  ][i]
                }
              </p>
              <p dir="ltr">{spokenExample(s.day)[i]}</p>
              <Voice text={spokenExample(s.day)[i]} paid={s.mode === "paid"} />
            </details>
            <Voice text={p} paid={s.mode === "paid"} />
            <Recorder id={id} exam={test} />
            <Input area id={id} placeholder="Notes or transcript" />
            {!test && (
              <>
                <SmartCheck
                  s={s}
                  save={update}
                  value={s.draft[id]}
                  spec={{
                    id: "language:" + id,
                    kind: "reply",
                    task: p,
                    rule: "Review the typed reply only, not pronunciation.",
                    reference: spokenExample(s.day)[i],
                    topic: "Speaking · Part " + (i + 1),
                  }}
                />
                <Coach prompt={p} text={s.draft[id]} />
                <Rate id={id} kind="speech" clips={[id]} task={p} />
                <Criteria s={s} id={id} draft={draft} kind="speech" />
                <Checklist list={speech} id={id} />
              </>
            )}
          </div>
        );
      })}
    </>
  );
}
function Diagnostic() {
  return (
    <Placement {...{ s, save: update, go, course, Input, Recorder, Rate }} />
  );
}
function LegacyExam() {
  const [, tick] = useState(0),
    x = s.tests[idx];
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const mins = [30, 60, 60, 14],
    part = x?.part || 0;
  const rem = x ? Math.max(0, Math.ceil((x.end - Date.now()) / 1000)) : 0;
  function advance() {
    x.part++;
    x.end = Date.now() + mins[x.part] * 60000;
    if (x.part === 4) {
      x.end = 0;
      done(examDays[idx] + "exam");
    }
    update(true);
    window.scrollTo(0, 0);
  }
  const complete = x?.part === 4;
  let l = reserved.slice(idx * 4, idx * 4 + 4).map((n) => tracks[n] || []);
  let reading = [0, 1, 2].map((n) => passage(3 * idx + n));
  let grades = [
    l.map((ws) => gaps(ws).map((j) => ws[j][2])),
    reading.map((v) => v.q.map((x) => x[1])),
  ];
  return (
    <>
      {header(
        "Exam center",
        "Timed practice",
        "Four original practice sets · condensed reading passages and listening dictation.",
      )}
      {[0, 1, 2, 3].map((i) => (
        <button
          key={i}
          className={i === idx ? "selected" : ""}
          onClick={() => go("exam", i)}
        >
          Mock {i + 1}
        </button>
      ))}
      {!x ? (
        <div className="panel">
          <h3>Listening → Reading → Writing → Speaking</h3>
          <p>
            164 minutes. Each clock keeps running if you leave. After each
            section, submit to start the next one.
          </p>
          {l.every((ws) => gaps(ws).length === 10) ? (
            <button
              className="primary"
              onClick={() => {
                s.tests[idx] = {
                  part: 0,
                  end: Date.now() + 1800000,
                  scores: [0, 0, 0, 0],
                };
                update(true);
              }}
            >
              Begin mock
            </button>
          ) : (
            <p>Waiting for local audio indexing.</p>
          )}
        </div>
      ) : complete ? (
        <div className="panel">
          <h2>Review your attempt</h2>
          {grades.map((groups, i) => {
            let score = 0;
            let items = groups.flatMap((answers, n) =>
              answers.map((a, j) => {
                let v = s.draft["exam" + idx + "lr"[i] + n + j],
                  ok = clean(v) === clean(a);
                if (ok) score++;
                return (
                  <p key={n + "-" + j}>
                    {n + 1}.{j + 1} {v || "—"} {ok ? "✓" : "→ " + a}
                  </p>
                );
              }),
            );
            return (
              <details key={i}>
                <summary>
                  {i ? "Reading" : "Listening"} · {score}/40
                </summary>
                {items}
              </details>
            );
          })}
          <h3>Independent assessment</h3>
          <p>
            Enter bands from a separate assessed test. These shorter exercises
            do not predict your official score.
          </p>
          {["Listening", "Reading", "Writing", "Speaking"].map((k, i) => (
            <label key={k}>
              {k}{" "}
              <select
                value={x.scores[i]}
                onChange={(e) => {
                  x.scores[i] = +e.target.value;
                  update();
                }}
              >
                {Array.from({ length: 19 }, (_, j) => (
                  <option value={j / 2} key={j}>
                    {j ? j / 2 : "—"}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <p>
            Overall {band(x.scores) || "—"} ·{" "}
            {ready(x.scores) ? "Target met" : "Keep practising"}
          </p>
          {[0, 1].map((n) => (
            <p key={n}>{s.draft["exam" + idx + "w" + n]}</p>
          ))}
          {[0, 1, 2].map((n) => {
            let k = "exam" + idx + "s" + n;
            return (
              s.clips[k] && (
                <audio controls key={k} src={"/api/clip/" + s.clips[k]} />
              )
            );
          })}
        </div>
      ) : (
        <>
          <div className="row panel sticky">
            <h3>
              {["Listening", "Reading", "Writing", "Speaking"][part]} ·{" "}
              {Math.floor(rem / 60)}:{String(rem % 60).padStart(2, "0")}
            </h3>
            <button
              className="primary"
              onClick={() => {
                if (confirm("Submit this section permanently?")) advance();
              }}
            >
              Submit section
            </button>
          </div>
          {rem === 0 ? (
            <h2>Time is up. Submit this section.</h2>
          ) : part === 0 ? (
            l.map((_, n) => <Listening key={n} n={n} test />)
          ) : part === 1 ? (
            reading.map((_, n) => <Reading key={n} n={n} test />)
          ) : part === 2 ? (
            <Writing test />
          ) : (
            <Speaking test />
          )}
        </>
      )}
    </>
  );
}
function Exam() {
  const [legacy, set] = useState(false);
  if (legacy)
    return (
      <>
        <button onClick={() => set(false)}>Return to simulations</button>
        <LegacyExam />
      </>
    );
  return (
    <>
      <Mock
        api={api}
        s={s}
        index={idx}
        tracks={tracks}
        save={update}
        choose={(i) => go("exam", i)}
        done={done}
        Rate={Rate}
        Writing={Writing}
        Speaking={Speaking}
        Coach={Coach}
        Input={Input}
        Recorder={Recorder}
      />
      {Object.keys(s.tests).length > 0 && (
        <button onClick={() => set(true)}>Previous practice attempts</button>
      )}
    </>
  );
}
function Progress() {
  const days = Object.keys(s.history),
    scores = [
      ...Object.values<any>(s.tests),
      ...Object.values<any>(s.mockArchive || {}).flat(),
      ...Object.values<any>(s.mocks || {}),
    ]
      .filter((t) => t.part === 4)
      .sort((a, b) => (a.finished || 0) - (b.finished || 0))
      .map((t) => t.scores);
  return (
    <>
      {header(
        "Learning report",
        "Progress",
        days.length +
          " active days · " +
          Object.keys(s.done).length +
          " milestones",
      )}
      <div className="panel">
        <h3>Next steps</h3>
        {s.screen && (
          <p>
            Baseline · Listening{" "}
            {s.screen.listen == null
              ? "not submitted"
              : Math.round(s.screen.listen * 100) + "%"}{" "}
            · Writing{" "}
            {s.screen.writingGap ? "word target incomplete" : "length met"} ·
            Speaking{" "}
            {s.screen.speakingGap
              ? "recordings incomplete"
              : "all parts recorded"}
          </p>
        )}
        <p>
          Screening gaps and recent practice below 75% come first. Use the
          remaining suggestions to build writing and speaking.
        </p>
        {(s.picks || []).map((i) => (
          <button className="item" key={i} onClick={() => go("lesson", i)}>
            {course[i].en.title} →
          </button>
        ))}
        <button onClick={() => go("diagnostic")}>Starting assessment</button>
      </div>
      <div className="panel">
        <h3>Practice accuracy</h3>
        {["read", "audio"].map((k, i) => {
          const a = Object.entries<any>(s.results).filter(
            ([id, v]) => id.startsWith(k) && Array.isArray(v),
          );
          let total = a.reduce((n, [, v]) => n + v[1], 0),
            right = a.reduce((n, [, v]) => n + v[0], 0);
          return (
            <p key={k}>
              {i ? "Listening" : "Reading"} ·{" "}
              {total ? right + " / " + total + " correct" : "No attempts yet"}
            </p>
          );
        })}
      </div>
      <div className="panel">
        <Training s={s} save={update} stats />
        <Mistakes s={s} save={update} go={go} compact />
        <RatingTrends s={s} />
        <h3>Mock history</h3>
        <Benchmark s={s} />
        {Object.entries<any>(s.mocks || {}).map(([k, t]) => (
          <button className="item" key={k} onClick={() => go("exam", +k)}>
            Mock {+k + 1} ·{" "}
            {t.part === 4
              ? t.raw
                ? "Listening " + t.raw[0] + "/40 · Reading " + t.raw[1] + "/40"
                : "Review results"
              : "Resume section " + (t.part + 1)}
          </button>
        ))}
        <button className="link" onClick={() => go("review")}>
          {problems(s).length} pending exam corrections →
        </button>
        <h3>Independent band checks</h3>
        {scores.map((a, i) => (
          <p key={i}>
            L / R / W / S　 {a.join(" · ")}　 Overall {band(a) || "—"}
          </p>
        ))}
        <p>
          {scores.length >= 2 && scores.slice(-2).every(ready)
            ? "Two consecutive targets met"
            : "Aim for 7 overall with each skill at 6.5 or higher twice in a row."}
        </p>
      </div>
      <div className="panel">
        <h3>Lessons completed</h3>
        {["grammar", "vocabulary", "practice"].map((k) => {
          let a = course.filter((l) => l.chapter === k),
            n = a.filter((l) => s.done[l.slug]).length;
          return (
            <div key={k}>
              <p>
                {k} · {n}/{a.length}
              </p>
              <div className="bar">
                <div style={{ width: (100 * n) / a.length + "%" }} />
              </div>
            </div>
          );
        })}
        <h3>Weekly check</h3>
        {milestones.map((_, i) => (
          <Weekly key={i} {...{ s, i, done, draft, Input, Skills, Recorder }} />
        ))}
        <h3>Extra revision</h3>
        <p>
          Each week: answer without notes, compare with the worked answer and
          record a new goal. Retest using a fresh prompt.
        </p>
        {Array.from({ length: 12 }, (_, i) => (
          <details key={i}>
            <summary>
              Week {i + 1} · {drills[i % 7][0]}
            </summary>
            <p>{drills[i % 7][1]}</p>
            <p>{workshops[i][3]}</p>
            <Skills start={i} />
            <Input
              area
              id={"week" + i}
              placeholder="Write a better version. Record your weakest skill and a plan for next week."
            />
            <details>
              <summary>Compare</summary>
              {drills[i % 7][2]}
              <p>{workshops[i][4]}</p>
              <p>{workshops[i][5]}</p>
            </details>
          </details>
        ))}
      </div>
    </>
  );
}
async function boot() {
  let state;
  [course, tracks, books, state] = await Promise.all(
    ["course", "tracks", "books", "state"].map((x) => api(x)),
  );
  try {
    const p = await api("profiles");
    if (p?.profiles?.length) {
      profilesState = p;
    }
  } catch {}
  rev = state.rev;
  s = { ...initial, ...state.body };
  createRoot(document.getElementById("root")!).render(<App />);
}
boot().catch(() => {
  const el = document.getElementById("root") || document.body;
  el.innerHTML =
    '<div class="bootError"><h2>Unable to load local course</h2><p dir="rtl">اتصال به سرور محلی برقرار نشد. مطمئن شوید برنامه از طریق Summit Desktop.exe یا Start Summit.cmd اجرا شده است.</p><button class="primary" onclick="location.reload()">Reload · بارگذاری مجدد</button></div>';
});

