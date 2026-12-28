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
  await tab("Grammar");
  await p.screenshot({ path: "private/rule-library.png" });
  const g = p.locator(".gLab");
  await g.getByLabel("Search grammar").fill("Regular plurals");
  assert.equal(await g.locator(".gForms strong").count(), 6);
  assert((await g.locator("mark").count()) >= 4);
  await g.getByText("☆ نشان کردن").click();
  await g.getByText("★ نشان‌شده‌ها").click();
  await p.waitForTimeout(600);
  await p.reload();
  await tab("Grammar");
  await g.locator("h3").filter({ hasText: "Regular plurals" }).waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await width();
  await tab("Vocabulary");
  const words = p.getByLabel("Word list");
  await words.waitFor();
  assert.equal(await words.locator("option").count(), 100);
  const count = parseInt(
    await p.locator(".wordIndex small").first().innerText(),
  );
  console.log("Vocabulary entries", count);
  assert(count > 9000);
  await p.getByLabel("Search vocabulary").fill("limited");
  await words.selectOption("limited");
  const limited = p.locator(".wordPage");
  assert((await limited.innerText()).includes("محدود، اندک"));
  await limited
    .locator("summary")
    .filter({ hasText: "معانی و کاربردهای فرهنگ لغت" })
    .click();
  assert(
    (await limited.innerText()).includes("The university limited attendance"),
  );
  await p.getByLabel("Search vocabulary").fill("");
  await p.getByLabel("Word collection").selectOption("geography");
  assert.equal(await words.locator("option").count(), 65);
  await words.selectOption("atlantic");
  const card = p.locator(".wordPage");
  await card.getByRole("button", { name: "∅", exact: true }).click();
  await card.locator('[data-verdict="wrong"]').waitFor({ timeout: 3000 });
  await card.getByText("Retry article").click();
  await card.getByRole("button", { name: "the", exact: true }).click();
  await card.locator('[data-verdict="correct"]').waitFor({ timeout: 3000 });
  await p.getByLabel("Word collection").selectOption("all");
  await p.getByLabel("Search vocabulary").fill("feasible");
  await words.selectOption("feasible");
  await p
    .locator(".wordPage summary")
    .filter({ hasText: "Cambridge Dictionary" })
    .click();
  await p
    .locator(
      '.wordPage a[href="https://dictionary.cambridge.org/dictionary/english/feasible"]',
    )
    .waitFor({ timeout: 4000 });
  assert((await p.locator(".wordPage").innerText()).includes("C1"));
  await p.getByLabel("Search vocabulary").fill("خواهر یا برادر");
  await words.selectOption("sibling");
  await p.locator(".wordPage h2").filter({ hasText: "sibling" }).waitFor();
  await width();
  await p.screenshot({ path: "private/lex-library.png" });
  await p.getByText("Save to review", { exact: true }).click();
  await p.getByText(/Meaning quiz/).click();
  await p.locator(".wordTest").getByText("sibling", { exact: true }).click();
  await p.locator('[data-verdict="correct"]').waitFor();
  await p.getByText(/Study word/).click();
  await p.getByText(/Active vocabulary/).click();
  await p.getByRole("button", { name: "sibling", exact: true }).click();
  await p.getByLabel("My example").fill("My sibling studies medicine abroad.");
  await p.route("**/api/correct", (r) =>
    r.fulfill({
      json: { verdict: "correct", category: "none", why: "OK", model: "mock" },
    }),
  );
  await p.locator("#sentence-practice .smartCheck button").click();
  await p.locator("#sentence-practice [data-verdict=correct]").waitFor();
  await p.waitForTimeout(650);
  assert.equal(state.body.checked["lex:sibling"].production.stage, 1);
  await p.getByText(/Dictation · املا/).click();
  await p.getByText("Listen", { exact: true }).click();
  await p.locator("audio").waitFor({ timeout: 30000 });
  await p.getByLabel("Spelling answer").fill("sibleng");
  await p.getByText("Check spelling").click();
  await p.locator('[data-verdict="wrong"]').waitFor();
  await p.waitForTimeout(550);
  assert(state.body.cards.sibling);
  assert.equal(state.body.correctionLog.at(-1).category, "spelling");
  await tab("Review");
  await p.getByText(/Retry word/).click();
  await p.getByLabel("Spelling answer").fill("sibling");
  await p.getByText("Check spelling").click();
  await p.waitForTimeout(650);
  assert(state.body.correctionLog.at(-1).fixed);
  await p.getByText(/Study word/).click();
  await p.getByText(/Quick test/).click();
  for (let i = 0; i < 10; i++) {
    if (i % 2) {
      await p.getByLabel("Spelling answer").fill("intentional");
      await p.getByText("Check spelling").click();
    } else await p.locator(".wordTest .option").first().click();
    await p.getByText("Next word →").click();
  }
  await p.getByText(/Score ·/).waitFor();
  await width();
  assert.deepEqual(errors, []);
  console.log(
    "PASS independent grammar, saved topic, dictionary, pronunciation, corrections and 10 word test",
  );
} finally {
  await browser.close();
}

