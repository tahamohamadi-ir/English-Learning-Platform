import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath:
    process.env.LOCALAPPDATA +
    "/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe",
});
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(6000);
  const errors = [],
    sent = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let state = { rev: 0, body: {} };
  await p.route("**/api/state", (r) => {
    if (r.request().method() === "PUT") {
      state = r.request().postDataJSON();
      return r.fulfill({ json: ++state.rev });
    }
    return r.fulfill({ json: state });
  });
  await p.route("**/api/word-card", (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({
      json: { fa: "آزمایشی", examples: ["A different example."] },
    });
  });
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  await p.locator(".hamb").click();
  await p
    .locator("aside button")
    .filter({ hasText: "Vocabulary" })
    .first()
    .click();
  const box = p.locator("#text-cards");
  await box.locator("summary").click();
  const source = box.getByLabel("Source passage");
  const sentence = "My sibling studies coastal erosion.";
  await source.fill(sentence + " We study coastal erosion.");
  await box.getByText("Find words").click();
  await box.getByLabel("Text filter").selectOption("all");
  await box.getByRole("button", { name: /sibling × 1/ }).click();
  assert(
    (await box.getByLabel("Example sentences").inputValue()).startsWith(
      sentence,
    ),
  );
  await box.getByText(/Save card/).click();
  await box.getByRole("status").filter({ hasText: "sibling" }).waitFor();
  await source.fill("We saw a lake. This saw is sharp.");
  await box.getByText("Find words").click();
  await box.getByLabel("Text filter").selectOption("forms");
  await box.getByRole("button", { name: /saw × 2.*see/ }).click();
  await box.getByRole("button", { name: /^see ·/ }).click();
  const lines = await box.getByLabel("Example sentences").inputValue();
  assert(lines.startsWith("We saw a lake."));
  assert(!lines.includes("This saw is sharp."));
  await box.getByText("Cancel").click();
  await source.fill(
    "We measure tidal sediment exchange. Keep this line private.",
  );
  await source.evaluate((el) => el.setSelectionRange(11, 34));
  await box.getByText("Use selection").click();
  await p.waitForTimeout(2000);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].word, "tidal sediment exchange");
  assert(!JSON.stringify(sent).includes("private"));
  assert.equal(
    await box.getByLabel("Example sentences").inputValue(),
    "We measure tidal sediment exchange.",
  );
  await box.getByLabel("معنی فارسی").fill("تبادل رسوب جزر و مدی");
  await box.getByText(/Save card/).click();
  await p.waitForTimeout(650);
  assert.equal(
    state.body.cards["tidal sediment exchange"].back,
    "We measure tidal sediment exchange.",
  );
  assert(!JSON.stringify(state).includes("Keep this line private"));
  assert.deepEqual(errors, []);
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));
  console.log(
    "PASS text mining, context preservation, local lookup, privacy and mobile",
  );
} finally {
  await b.close();
}
