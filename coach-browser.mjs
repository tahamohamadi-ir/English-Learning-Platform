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
  p.on("pageerror", (e) => errors.push(e.message));
  let state = { rev: 0, body: {} };
  await p.route("**/api/state", (r) => {
    if (r.request().method() === "PUT") {
      state = r.request().postDataJSON();
      return r.fulfill({ json: ++state.rev });
    }
    return r.fulfill({ json: state });
  });
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  p.setDefaultTimeout(5000);
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  const width = async () =>
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));

  await p.setViewportSize({ width: 390, height: 844 });
  await tab("Vocabulary");
  const click = (t) => p.getByText(t, { exact: true }).click();
  const term = p.getByLabel("English word or phrase");
  const fa = p.getByLabel("معنی فارسی");
  const suggestions = [];
  await p.route("**/api/word-card", async (route) => {
    const d = route.request().postDataJSON();
    suggestions.push(d);
    if (d.word === "early draft word")
      await new Promise((r) => setTimeout(r, 700));
    await route.fulfill({
      json: {
        fa: "پیشنهاد مدل",
        level: "C1",
        topic: "work",
        pos: "phrase",
        phrase: d.word + " again",
        examples: [
          "I use " + d.word + " daily.",
          "We wrote " + d.word + " yesterday.",
        ],
      },
    });
  });
  const search = p.getByLabel("Search vocabulary");
  await search.fill("look forward to");
  await p
    .locator(".wordPage summary")
    .filter({ hasText: "Oxford Phrase List" })
    .first()
    .waitFor();
  await search.fill("battery");
  await p
    .locator(".wordPage")
    .getByText(/باتری، منبع/)
    .first()
    .waitFor();
  await search.fill("");
  await p.getByLabel("Word collection").selectOption("held");
  assert(await p.getByText(/Quick test · آزمون/).isDisabled());
  await width();
  await p.getByLabel("Word collection").selectOption("estimate");
  assert.equal(
    parseInt(await p.locator(".wordIndex small").first().innerText()),
    2254,
  );
  await p.getByLabel("Word collection").selectOption("all");
  await p.getByLabel("Search vocabulary").fill("significant");
  await p.getByText(/بررسی معنی و سطح/).click();
  await p.getByText(/برآورد دیگر/).waitFor();
  await p.getByText(/در کتاب‌ها ·/).click();
  await p.locator('a[href*="vocab-book"]').first().waitFor();
  await p.getByText(/مثال‌های بیشتر/).click();
  await p.locator('a[href*="tatoeba.org"]:visible').first().waitFor();
  await width();
  await p.getByLabel("Search vocabulary").fill("");
  for (const name of ["books", "oxford"]) {
    await p.getByLabel("Word collection").selectOption(name);
    await p.locator(".bookPractice summary").click();
    await p.locator(".bookPractice .wordActions button").first().click();
    await p.locator(".bookPractice .feedback").waitFor();
    await width();
    await click("افزودن به مرور روزانه");
    await p.getByText("✓ ذخیره شد", { exact: true }).waitFor();
    await p.waitForTimeout(500);
    assert.equal(
      Object.keys(state.body.cards).length,
      name === "books" ? 1 : 2,
    );
    assert.equal(
      Object.keys(state.body.bookScores).length,
      name === "books" ? 1 : 2,
    );
    await click("ترکیب بعدی");
  }
  await p.getByLabel("Word collection").selectOption("all");
  const add = () => p.getByText(/Add word ·/).click();
  await add();
  await term.fill("overall");
  await p.getByText(/بانک محلی ·/).waitFor();
  assert.match(await fa.inputValue(), /در مجموع/);
  assert.equal(suggestions.length, 0);
  await term.fill("early draft word");
  await p.waitForTimeout(1700);
  await term.fill("another draft word");
  await p.waitForTimeout(850);
  assert.equal(await fa.inputValue(), "");
  await p.getByText(/qwen3.5:4b ·/).waitFor();
  assert.equal(await fa.inputValue(), "پیشنهاد مدل");
  assert.equal(suggestions.length, 2);
  await fa.fill("معنی خودم");
  await click("تکمیل با هوش مصنوعی محلی");
  await p.waitForTimeout(300);
  assert.equal(await fa.inputValue(), "معنی خودم");
  await width();
  await click("Save card · ذخیره");
  await p.waitForTimeout(650);
  assert.equal(state.body.personalWords[0].level, "C1");
  state.body.mode = "paid";
  await p.reload();
  await tab("Vocabulary");
  await add();
  await term.fill("new online expression");
  await p.waitForTimeout(1800);
  assert.equal(suggestions.length, 3);
  p.once("dialog", (d) => d.dismiss());
  await click("تکمیل با مدل آنلاین");
  assert.equal(suggestions.length, 3);
  p.once("dialog", (d) => d.accept());
  await click("تکمیل با مدل آنلاین");
  await p.getByText(/gpt-4.1-mini ·/).waitFor();
  assert.equal(suggestions.at(-1).consent, true);
  assert.deepEqual(errors, []);
  console.log(
    "PASS sources, mobile, local automatic fill, stale answer, protected edits, paid consent",
  );
} finally {
  await browser.close();
}
