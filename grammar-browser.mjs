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
  const g = p.locator(".gLab").first();
  const click = (t) => g.getByText(t, { exact: true }).first().click();
  const open = async () => {
    await g.locator("summary").first().click();
  };
  const width = async () =>
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));
  await tab("Academy");
  await open();
  assert.equal(await g.locator("select option").count(), 118);
  await g.locator("input[aria-label='Search grammar']").fill("Regular plurals");
  await click("نمایش پاسخ و دلیل");
  assert.match(await g.innerText(), /two churches/);
  await click("تمرین دوباره");
  await g.getByLabel("Grammar answer").fill("churchs");
  await click("Check · بررسی");
  await click("Save to review");
  await p.waitForTimeout(650);
  await p.reload();
  await tab("Review");
  await open();
  await g.getByLabel("Grammar answer").fill("churches");
  await click("Check · بررسی");
  await p.waitForTimeout(700);
  assert(state.body.grammar["Regular plurals"].passed);
  assert.equal(state.body.correctionLog[0].category, "number");
  assert.equal(state.body.correctionLog[0].fixedAnswer, "churches");
  await tab("Academy");
  await open();
  await click("Forms · صرف فعل");
  assert.match(await g.innerText(), /Does she write reports/);
  await g.getByLabel("Subject · فاعل").selectOption("7");
  assert.match(await g.innerText(), /Do they write reports/);
  await click("تمرین بدون دیدن جدول");
  await g.getByLabel("Grammar answer").fill("Do they write reports every day?");
  await click("Check · بررسی");
  await g.getByText("✓ Correct").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await click("نمایش جدول و پاسخ‌ها");
  await width();
  await g.getByLabel("Transform · تبدیل به").selectOption("7");
  await g.getByLabel("Grammar answer").fill("No, they doesn't.");
  await click("Check · بررسی");
  await tab("Review");
  await open();
  await g.getByText(/Sentence transformations/).click();
  await g.getByLabel("Grammar answer").fill("No, they don't.");
  await click("Check · بررسی");
  await p.waitForTimeout(650);
  assert(state.body.grammar["form:2-7-1-7"].passed);
  await tab("Academy");
  await open();
  await click("Q&A · روش پاسخ");
  await p.route("**/api/correct", async (r) => {
    const { answer } = r.request().postDataJSON();
    const wrong = answer === "I is a nurse.";
    await r.fulfill({
      json: {
        verdict: wrong ? "wrong" : "correct",
        category: wrong ? "agreement" : "none",
        why: wrong ? "Use am with I" : "Valid alternative",
        correction: wrong ? "I am a nurse." : "",
      },
    });
  });
  await g.getByLabel("My reply").fill("I is a nurse.");
  await g.locator(".smartCheck button").click();
  await g.getByText("Use am with I").waitFor();
  await tab("Review");
  const journal = p.locator(".errorBook");
  await journal
    .locator(".errorGrid button")
    .filter({ hasText: "تطابق" })
    .click();
  await journal.getByLabel("Retry answer").fill("I work as a nurse.");
  await journal.locator(".smartCheck button").click();
  await journal.getByText(/اصلاح شد/).waitFor();
  await p.waitForTimeout(600);
  assert.equal(
    state.body.correctionLog.at(-1).fixedAnswer,
    "I work as a nurse.",
  );
  await width();
  await tab("Academy");
  await open();
  await click("Q&A · روش پاسخ");
  await g.getByLabel("My reply").fill("I'm a student.");
  for (const v of [0, 5, 15, 21, 22]) {
    await g.getByLabel("Question type · نوع سؤال").selectOption(String(v));
    await click("نمایش جواب کوتاه و کامل");
    await g.getByText(/Developed reply/).waitFor();
    await width();
  }
  await g.getByLabel("Question type · نوع سؤال").selectOption("0");
  assert.equal(await g.getByLabel("My reply").inputValue(), "I'm a student.");
  await p.locator(".item").first().click();
  const contrast = p.locator(".contrast");
  await contrast.locator("summary").click();
  const revision = await contrast.locator("details b").innerText();
  assert.match(revision, /has risen/);
  await contrast.getByLabel("Lesson revision").fill(revision);
  await contrast.locator(".smartCheck button").click();
  await contrast.locator('[data-verdict="correct"]').waitFor();
  await open();
  assert((await g.locator("select option").count()) > 1);
  await p.locator(".gReveal summary").first().click();
  assert(
    (await p.locator(".gReveal .gKey").first().innerText()).includes("appears"),
  );
  await width();
  await tab("Speaking");
  assert.equal(await p.locator(".gReveal").count(), 3);
  for (const summary of await p.locator(".gReveal summary").all())
    await summary.click();
  await width();
  for (const [tabName, category] of [
    ["Reading", "reading"],
    ["Listening", "listening"],
  ]) {
    await tab(tabName);
    const field = p.locator(".question input").first();
    await field.fill("deliberate-mistake");
    await p.getByRole("button", { name: "Check answers", exact: true }).click();
    await p.waitForTimeout(650);
    const entry = state.body.correctionLog.at(-1);
    assert.equal(entry.category, category);
    await tab("Review");
    await journal
      .locator(".errorGrid button")
      .filter({ hasText: category === "reading" ? "درک متن" : "شنیداری" })
      .click();
    await journal.getByText("Open practice →").click();
    await p.getByRole("button", { name: "Try again", exact: true }).click();
    await field.fill(entry.spec.reference);
    await p.getByRole("button", { name: "Check answers", exact: true }).click();
    await p.waitForTimeout(650);
    assert(state.body.correctionLog.at(-1).fixed);
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS grammar, saved review, singular/plural, dialogue, original quizzes and mobile",
  );
} finally {
  await browser.close();
}
