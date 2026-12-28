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
  await p.getByText("Import Anki / CSV", { exact: false }).click();
  const file = p.getByLabel("Import vocabulary");
  const csv = Buffer.from(
    "word,meaning,example\nlook forward to,مشتاق بودن,I look forward to seeing you.\nLook forward to,تکراری,\n",
  );
  await file.setInputFiles({
    name: "words.csv",
    mimeType: "text/csv",
    buffer: csv,
  });
  await p.getByLabel("Example field").selectOption("2");
  await p.getByText("1 ready · 1 skipped").waitFor();
  await width();
  await p.getByText("Import 1 cards", { exact: true }).click();
  await p.getByText("Imported 1 cards").waitFor();
  await p.waitForTimeout(600);
  assert.equal(
    state.body.personalWords[0].examples[0],
    "I look forward to seeing you.",
  );
  await file.setInputFiles({
    name: "words.csv",
    mimeType: "text/csv",
    buffer: csv,
  });
  await p.getByText("0 ready · 2 skipped").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS import preview, example mapping, mobile, storage, duplicate protection",
  );
} finally {
  await browser.close();
}
