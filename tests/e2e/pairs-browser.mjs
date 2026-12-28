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

  await tab("Speaking");
  const lab = p.locator(".soundPairs");
  await lab.locator("summary").click();
  let word;
  await p.route("**/api/pronounce", (r) => {
    const data = r.request().postDataJSON();
    assert.equal(data.mode, "local");
    word = data.text.split(" ")[2].replace(".", "");
    return r.continue();
  });
  const buttons = lab.locator("button.option");
  assert(await buttons.first().isDisabled());
  await lab.getByText("Listen", { exact: true }).click();
  await p.waitForFunction(
    () => !!document.querySelector(".soundPairs button.option:enabled"),
    null,
    { timeout: 60000 },
  );
  await buttons.filter({ hasText: word }).click();
  await lab.getByText(/Correct ·/).waitFor();
  await p.waitForTimeout(800);
  assert.equal(Object.values(state.body.soundPairs)[0].streak, 1);
  await p.setViewportSize({ width: 390, height: 844 });
  await width();
  await lab.getByText("Next pair").click();
  assert(await buttons.first().isDisabled());
  assert.deepEqual(errors, []);
  console.log("PASS local speech, reveal, saved review, next, mobile");
} finally {
  await browser.close();
}

