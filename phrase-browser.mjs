import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: process.env.REAL_AUDIO_OUTPUT ? [] : ["--disable-audio-output"],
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
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  p.setDefaultTimeout(45000);
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  const width = async () =>
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));

  await tab("Vocabulary");
  let phrase;
  await p.route("**/api/pronounce", (r) => {
    const data = r.request().postDataJSON();
    assert.equal(data.mode, "local");
    phrase = data.text.replace(/\.$/, "");
    return r.continue();
  });
  await p.getByRole("button", { name: /Phrase dictation/ }).click();
  await p.getByText("1542 phrases", { exact: false }).waitFor();
  const btn = p.getByText("Check phrase", { exact: true });
  const field = p.getByLabel("Heard phrase");
  await field.fill("wrong");
  assert(await btn.isDisabled());
  await p.getByText("Listen", { exact: true }).click();
  await btn.click();
  await p.getByText(/Compare spelling/).waitFor();
  await p.waitForTimeout(500);
  assert.equal(state.body.phraseReviews[phrase].misses, 1);
  await p.getByText("Next phrase").click();
  await p.getByText("Listen", { exact: true }).click();
  await p.waitForFunction(() => document.querySelector("audio")?.ended);
  await field.fill(phrase);
  await btn.click();
  await p.getByText(/Correct ·/).waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await width();
  await p.getByText("Back to vocabulary").click();
  await p.getByLabel("Word collection").selectOption("patterns");
  await p
    .getByText(/Word combinations/)
    .first()
    .click();
  await p.locator("mark").first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS phrase dictation, local audio, missed review, correct, mobile, example highlight",
  );
} finally {
  await browser.close();
}
