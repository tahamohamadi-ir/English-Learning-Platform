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
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  p.setDefaultTimeout(45000);
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  const width = async () =>
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));

  await tab("Grammar");
  await p.getByText("Translate & repair", { exact: true }).click();
  const field = p.getByLabel("English response");
  const check = p.getByText("Check translation", { exact: true });
  await field.fill("The list of sources are on the desk.");
  await check.click();
  await p.getByText(/Retry errors · 1/).waitFor();
  await field.fill("The list of references is on the desk.");
  await check.click();
  await p.getByText(/Retry errors · 0/).waitFor();
  await p.getByText("Next exercise", { exact: true }).click();
  assert.equal(await field.inputValue(), "");
  await p.getByLabel("Translation lesson").selectOption("32");
  await p.getByLabel("Translation lesson").selectOption("42");
  await p.getByText(/Translate ·/).click();
  await field.fill("The rate rose from 20% to 30%, an increase of ten percentage points.");
  await check.click();
  await p.locator('[data-verdict="correct"]').waitFor({timeout:5000});
  await p.getByText(/Repair ·/).click();
  assert((await p.locator("blockquote").innerText()).endsWith("ten percentage point."));
  await p.setViewportSize({ width: 390, height: 844 });
  await width();
  await p.waitForTimeout(600);
  assert(state.body.correctionLog[0].fixed);
  assert.deepEqual(errors, []);
  console.log(
    "PASS translation, repairs, saved error and alternate answer, mobile",
  );
} finally {
  await browser.close();
}
