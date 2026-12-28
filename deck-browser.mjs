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
  await p.getByLabel("Word collection").selectOption("plus");
  await p.getByLabel("Search vocabulary").fill("significant");
  await p
    .locator(".wordPage h2")
    .getByText("significant", { exact: true })
    .waitFor();
  await width();
  for (const t of ["Word links · روابط واژه", "In context · جای خالی"]) {
    await click(t);
    await p.getByLabel("Spelling answer").fill("significant");
    await click("Check answer");
    await p.locator('[data-verdict="correct"]').waitFor();
    await click("Study word · مطالعه");
  }
  await p.getByText(/Add word ·/).click();
  const key = "keep a field diary";
  await p.getByLabel("English word or phrase").fill(key);
  await p.getByLabel("معنی فارسی").fill("ثبت روزانهٔ مشاهدات میدانی");
  await p
    .getByLabel("Example sentences")
    .fill("We keep a field diary during each expedition.");
  await width();
  await click("Save card · ذخیره");
  await p.locator(".wordPage h2").filter({ hasText: key }).waitFor();
  await p.waitForTimeout(600);
  await p.reload();
  await tab("Vocabulary");
  await click("My words · واژه‌های من");
  await p.locator(".wordPage h2").filter({ hasText: key }).waitFor();
  const daily = () => click("Daily cards · مرور روزانه");
  await daily();
  await p.locator(".flashFace h2").filter({ hasText: key }).waitFor();
  await click("Reveal · نمایش پاسخ");
  await width();
  await click("Again · یادم نبود");
  await p.locator(".lexDeck [role=status]").waitFor();
  await click("Daily settings · تنظیم برنامه");
  await p.getByLabel("New per day").selectOption("0");
  await width();
  await p.waitForTimeout(600);
  const card = state.body.cards[key];
  assert.equal(card.lastRating, 1);
  assert(Date.parse(card.schedule.due) > Date.now());
  await click("Back to vocabulary");
  await click("Edit card · ویرایش");
  await p.getByLabel("معنی فارسی").fill("یادداشت روزانهٔ مشاهدات");
  await click("Save card · ذخیره");
  await p.waitForTimeout(600);
  assert.equal(state.body.cards[key].schedule.due, card.schedule.due);
  assert.equal(state.body.personalWords.length, 1);
  state.body.cards[key].schedule.due = new Date(
    Date.now() - 1000,
  ).toISOString();
  await p.reload();
  await p.locator(".dailyLink").first().click();
  await click("Reveal · نمایش پاسخ");
  await p
    .locator(".flashFace h3")
    .filter({ hasText: "یادداشت روزانهٔ مشاهدات" })
    .waitFor();
  await click("Good · درست");
  await p.locator(".lexDeck [role=status]").waitFor();
  await p.waitForTimeout(600);
  assert.equal(state.body.cards[key].lastRating, 3);
  assert.equal(state.body.wordLimit, 0);
  await click("Daily settings · تنظیم برنامه");
  await p.getByLabel("فارسی به انگلیسی").check();
  await p.getByLabel("New per day").selectOption("3");
  await p.getByLabel("Card spelling").fill("incorrect123");
  await width();
  await click("Check spelling");
  await p.locator('.flashFace [data-verdict="wrong"]').waitFor();
  await click("Again · یادم نبود");
  await p.getByLabel("Card spelling").waitFor();
  await p.waitForTimeout(600);
  assert.equal(state.body.correctionLog.at(-1).category, "spelling");
  assert.equal(state.body.reverseCards, true);
  assert.deepEqual(errors, []);
  console.log(
    "PASS mobile links, context, personal edit, FSRS, due priority and persistence",
  );
} finally {
  await browser.close();
}
