import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath:
    process.env.LOCALAPPDATA +
    "/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe",
});
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 850 } });
  let state = { rev: 0, body: {} },
    errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("dialog", (d) => d.accept());
  await p.route("**/api/state", (r) => {
    if (r.request().method() === "PUT") {
      state = r.request().postDataJSON();
      return r.fulfill({ json: ++state.rev });
    }
    return r.fulfill({ json: state });
  });
  p.setDefaultTimeout(7000);
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  const submit = () => click("Submit section");
  const check = async () =>
    assert.ok(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2),
    );
  await tab("Exam center");
  for (let i = 0; i < 4; i++) {
    await click("Mock " + (i + 1));
    await click("Begin mock");
    await p.locator(".question").first().waitFor();
    assert.equal(await p.locator(".question").count(), 40);
    const first = p.locator(".question input").first();
    await first.fill("test");
    await p.locator('[aria-label="Flag question"]').first().click();
    await p.waitForTimeout(600);
    assert.equal(await p.locator(".flagged").count(), 1);
    await p
      .locator("audio")
      .first()
      .evaluate(async (a) => {
        await a.play();
        a.currentTime = 404.7;
      });
    await p
      .locator(".audioRun")
      .filter({ hasText: "Part 2" })
      .waitFor({ timeout: 12000 });
    await submit();
    assert.equal(await p.locator(".question").count(), 40);
    await p.locator(".question input").first().fill("example");
    await p
      .getByRole("button", { name: "Highlight paragraph A" })
      .first()
      .click();
    await p.getByText("My notes", { exact: true }).first().click();
    await p.getByLabel("Notes 1-0").fill("source comparison");
    await p.locator(".question select").first().selectOption({ index: 1 });
    if (i === 0) {
      await p.waitForTimeout(700);
      await p.reload();
      await tab("Exam center");
      await p.locator(".question input").first().waitFor();
      assert.equal(
        await p.locator(".question input").first().inputValue(),
        "example",
      );
      assert.equal(await p.locator(".marked").count(), 1);
      assert.equal(
        await p.getByLabel("Notes 1-0").inputValue(),
        "source comparison",
      );
      await p.screenshot({ path: "private/reading.png" });
    }
    await check();
    await submit();
    await p
      .locator("textarea")
      .nth(1)
      .fill("My first opinion is that education matters.");
    await check();
    await submit();
    await p.locator("button").filter({ hasText: "Record" }).first().waitFor();
    assert.equal(await p.getByText(/All interview questions/).count(), 0);
    await submit();
    await p.getByText("Review your attempt").waitFor();
    await click("Speaking review");
    await p.getByText(/All interview questions/).click();
    assert.equal(await p.locator(".gReveal .gKey").count(), 11);
    await check();
    await click("Speaking review");
    await p.getByText(/Criterion scoring/).click();
    for (const select of await p.locator(".scoreField select").all())
      await select.selectOption("7");
    await p.getByText(/Criterion scoring · Writing 7 · Speaking 7/).waitFor();
    await p.getByText(/How estimates work/).click();
    await p.getByLabel("Listening reference").selectOption("30");
    await p.getByText("Accuracy by type", { exact: true }).first().click();
    await check();
    if (i === 0) {
      const assessment = p.waitForResponse(
        (r) => r.url().endsWith("/api/assess"),
        { timeout: 90000 },
      );
      await click("Assess submitted work locally");
      assert.equal((await assessment).status(), 422);
      await p.getByText(/Not enough varied English/).waitFor();
    }
    await click("Essay");
    await p.getByText(/Study an example/).click();
    assert.ok(
      (await p.locator("body").innerText()).includes("My first opinion"),
    );
    await check();
    await p.getByText(/Reading · \d+ \/ 40/).click();
    assert.equal(await p.locator(".question").count(), 40);
    await check();
    console.log("Mock", i + 1, "passed");
    if (i === 1) await p.setViewportSize({ width: 390, height: 844 });
  }
  await click("Archive & retake");
  await p.getByLabel("Attempt history").selectOption("0");
  await click("Essay");
  await p
    .getByText("My first opinion is that education matters.", { exact: true })
    .last()
    .waitFor();
  await p.getByLabel("Attempt history").selectOption("-1");
  await click("Begin mock");
  await p.locator(".question").first().waitFor();
  assert.equal(await p.locator(".question input").first().inputValue(), "");
  await tab("Writing");
  await p.getByText("Extra writing practice", { exact: false }).first().click();
  for (let i = 0; i < 8; i++) {
    await p.getByLabel("Writing format").selectOption("" + i);
    await p.getByPlaceholder("Draft here…").fill("Test " + i);
    await check();
  }
  await p.getByLabel("Writing format").selectOption("0");
  assert.equal(await p.getByPlaceholder("Draft here…").inputValue(), "Test 0");
  await tab("Review");
  await p
    .getByLabel("Practise question type")
    .selectOption({ label: "Listening · Map labelling" });
  await p.locator("figure.stimulus").waitFor();
  await p.getByLabel("Practise question type").selectOption("");
  await p.getByText("Check again").waitFor();
  await p.getByPlaceholder("New answer").fill("jewelry");
  await click("Check again");
  await p.waitForTimeout(600);
  assert.ok(state.body.done["retry0-0-1"]);
  await tab("Progress");
  await p.getByText(/Personal benchmark/).click();
  await p.getByText(/Listening · 4 paired tests/).waitFor();
  await p
    .getByText(/Week 1 · Sentence/)
    .first()
    .click();
  await check();
  await tab("Academy");
  await p
    .getByText(/Exam techniques/)
    .first()
    .click();
  await p
    .locator('select[aria-label="Technique"]')
    .first()
    .selectOption({ index: 13 });
  const audioResponse = p.waitForResponse(
    (r) => r.url().endsWith("/api/pronounce"),
    { timeout: 30000 },
  );
  await p.getByRole("button", { name: "Listen", exact: true }).first().click();
  assert.equal((await audioResponse).status(), 200);
  await p.waitForTimeout(300);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
