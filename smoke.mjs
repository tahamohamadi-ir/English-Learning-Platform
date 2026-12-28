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
  p.setDefaultTimeout(4000);
  await p.locator("h1").first().waitFor();
  await p.screenshot({ path: "private/home.png" });
  const tab = (t) =>
    p.locator("aside button").filter({ hasText: t }).first().click();
  await tab("Academy");
  const rows = p.locator(".item");
  assert.equal(await rows.count(), 75);
  await rows.first().click();
  await p.locator(".option").nth(1).click();
  await p.locator(".quiz .primary").first().click();
  assert.ok(await p.locator(".yes").count());
  await p.getByText("English", { exact: true }).first().click();
  await p.waitForTimeout(600);
  await p.reload();
  for (let t of [
    "Review",
    "Reading",
    "Listening",
    "Writing",
    "Speaking",
    "Exam center",
    "AI tutor",
    "Progress",
    "Settings",
    "Today",
  ]) {
    await tab(t);
    console.log(t, await p.locator("h1").first().innerText());
  }
  if (process.env.ALL) {
    for (let i = 0; i < 75; i++) {
      await tab("Academy");
      await p.locator(".item").nth(i).click();
      await p.getByText("English", { exact: true }).first().click();
      await p.getByText("Complete lesson", { exact: true }).first().waitFor();
      if (errors.length) throw Error("Lesson " + i);
    }
    await tab("Exam center");
    await p.getByText("Begin mock").click();
    assert.equal(await p.locator(".question").count(), 40);
    p.on("dialog", (d) => d.accept());
    await p.getByText("Submit section").click();
    assert.equal(await p.locator(".question").count(), 40);
    await p.getByText("Submit section").click();
    await p.getByText("Submit section").click();
    await p.getByText("Submit section").click();
    await p.getByText("Review your attempt").waitFor();
    await tab("Today");
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "private/mobile.png" });
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
