import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath:
    process.env.LOCALAPPDATA +
    "/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe",
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 910 } });
  let errors = [],
    state = { rev: 0, body: {} };
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.route("**/api/state", (route) => {
    if (route.request().method() === "PUT") {
      state = route.request().postDataJSON();
      return route.fulfill({ json: ++state.rev });
    }
    return route.fulfill({ json: state });
  });
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  await p
    .locator("aside button")
    .filter({ hasText: "Listening" })
    .first()
    .click();
  const section = p
    .locator("details")
    .filter({
      has: p.locator("summary").filter({ hasText: "Dictation & shadowing" }),
    })
    .last();
  await section.locator("summary").first().click();
  await section.getByLabel("Playback speed").selectOption("1.15");
  const field = section.getByLabel("Dictation answer");
  await field.fill("wrong");
  await section.getByText("Check dictation").click();
  await section.getByText("Compare with transcript").waitFor();
  const text = await section.locator("blockquote").first().innerText();
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll("audio")).some(
      (a) => !a.paused && a.playbackRate === 1.15,
    ),
  );
  await section.getByText("Stop", { exact: true }).click();
  await section.getByText("Retry missed").click();
  await field.fill(text);
  await section.getByText("Check dictation").click();
  await section.getByText("Transcript matched").waitFor();
  assert(await section.getByText("Retry missed").isDisabled());
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));
  assert.deepEqual(errors, []);
  console.log("PASS replay, speed, retry, correction, mobile");
} finally {
  await browser.close();
}
