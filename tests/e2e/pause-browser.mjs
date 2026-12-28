import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath:
    process.env.LOCALAPPDATA +
    "/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe",
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message) && console.log(e.message));
  let state = { rev: 0, body: {} };
  await p.route("**/api/state", (r) => {
    if (r.request().method() === "PUT") {
      state = r.request().postDataJSON();
      return r.fulfill({ json: ++state.rev });
    }
    return r.fulfill({ json: state });
  });
  const names = ["one.webm", "two.webm", "three.webm"];
  const stats = {
    seconds: 15,
    transcript: "Words before and after the break.",
    wpm: 120,
    pauses: [7],
    pause_count: 1,
    pitch_span: 5,
    phones_sampled: 35,
    replay: [{ word: "total", at: 6.5, phone: "T" }],
    pause_windows: [
      {
        at: 7,
        duration: 3.9,
        start: 4.85,
        end: 13.25,
        before: "in total",
        after: "Reed Street",
      },
    ],
  };
  const report = {
    kind: "speech",
    model: "local",
    time: 5,
    source: names.join("|"),
    stats: [stats],
    marks: [7, 6, 7, 3].map((band) => ({
      band,
      reason: "reason",
      improve: "tip",
    })),
    average: 5.75,
    words: 100,
    direct: false,
    exercise: "test",
  };
  state.body = {
    day: 1,
    clips: { talk1s0: names[0], talk1s1: names[1], talk1s2: names[2] },
    assessed: { talk1interview: [report] },
  };
  await p.route("**/api/clip/*", (r) =>
    r.continue({ url: new URL("/placement-0.wav", r.request().url()).href }),
  );
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  p.setDefaultTimeout(45000);
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  const width = async () =>
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));

  p.setDefaultTimeout(5000);
  await tab("Speaking");
  const open = async () =>
    p
      .getByText(/Recording 1 ·/)
      .first()
      .click();
  await open();
  const panel = p.locator(".pauseReview");
  await panel.getByText("Replay pause").click();
  await p.waitForFunction(
    () => document.querySelector(".pauseReview audio").currentTime >= 4.8,
  );
  await panel.getByText("دنبال واژه بودم").click();
  const replay = p.locator(".wordReplay");
  await replay.getByRole("button", { name: "Listen", exact: true }).click();
  await replay.locator('audio[src^="blob:"]').waitFor({ timeout: 30000 });
  await replay.getByText("واژه اشتباه تشخیص داده شد").click();
  await replay.getByText("تمرین بیشتر", { exact: true }).click();
  await p.waitForTimeout(700);
  assert.equal(
    state.body.assessed.talk1interview[0].stats[0].pause_windows[0].tag,
    "word",
  );
  await p.reload();
  await tab("Speaking");
  await open();
  assert((await panel.innerText()).includes("واژه‌ای را"));
  await p.setViewportSize({ width: 390, height: 844 });
  await width();
  await tab("Progress");
  await p.getByText("Pronunciation practice · 1").click();
  await p.getByText(/Focus on Lexical resource/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS pause playback, saved reason, exercise, mobile and indirect focus",
  );
} finally {
  await browser.close();
}
