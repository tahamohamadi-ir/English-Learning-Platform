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

  await p.setViewportSize({ width: 390, height: 844 });
  const open = async () => {
    await tab("Vocabulary");
    await p
      .getByText(/Commonly confused words/)
      .first()
      .click();
  };
  await open();
  await p.getByText("affect / effect", { exact: true }).click();
  await width();
  await p.getByText("تمرین این جفت").first().click();
  const prompt = await p.locator("h2[lang=en]").innerText();
  const correct = /sleep|fees/.test(prompt) ? "affect" : "effect";
  const choose = (word) =>
    p.getByRole("button", { name: word, exact: true }).click();
  await choose(correct === "affect" ? "effect" : "affect");
  await width();
  await choose("تلاش دوباره");
  await choose(correct);
  await p.getByText("درست بود", { exact: true }).waitFor();
  await p.waitForTimeout(1200);
  assert(
    state.body.correctionLog.some(
      (e) => e.spec.id.startsWith("contrast:") && e.fixed,
    ),
  );
  await p.reload();
  await open();
  await p.getByText(/159 جمله/).waitFor();
  await p.getByLabel("موضوع", { exact: true }).selectOption("grammar");
  await p.getByText(/32 جمله/).waitFor({ timeout: 3000 });
  await p.getByText("بازگشت به واژگان", { exact: true }).click();
  await p.getByLabel("Word topic").selectOption("grammar");
  await p.getByLabel("Search vocabulary").fill("last year");
  await p
    .locator(".wordPage h2")
    .getByText("last", { exact: true })
    .waitFor({ timeout: 3000 });
  await p.getByText(/معانی و کاربردهای فرهنگ لغت/).click();
  await p
    .getByText("How long does the interview last?")
    .waitFor({ timeout: 3000 });
  await width();
  const saved = Object.entries(state.body.checked).find(([id]) =>
    id.startsWith("contrast:"),
  )[1];
  assert.equal(saved.stage, 0);
  saved.next = Date.now() - 1;
  await p.reload();
  const link = p.getByRole("button", { name: /Daily contrasts/ });
  await link.waitFor({ timeout: 5000 });
  assert.match(await link.innerText(), /1 مرور سررسیدشده/);
  await link.click();
  await p
    .getByRole("button", { name: /تمرین روزانه · 1 مرور/ })
    .click({ timeout: 4000 });
  assert.equal(await p.locator("h2[lang=en]").innerText(), prompt);
  await choose(correct);
  await p.getByText("درست بود", { exact: true }).waitFor();
  await width();
  assert.deepEqual(errors, []);
  console.log("contrast mobile & persistence passed");
} finally {
  await browser.close();
}
