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

  await tab("Settings");
  await p.getByText("Paid · OpenAI", { exact: true }).click();
  await tab("Speaking");
  await p.getByRole("button", { name: /Interactive interview/ }).click();
  const panel = p.locator(".conversation");
  let requests = 0;
  await p.route("**/api/tutor", (r) => {
    requests++;
    const data = r.request().postDataJSON();
    assert.equal(data.mode, "paid");
    assert(!data.clips);
    return r.fulfill({
      json: {
        feedback: "Use an example.",
        next_exercise: "Which books do you read most often?",
      },
    });
  });
  await panel
    .getByLabel("Interview answer")
    .fill("I borrow books at the library.");
  p.once("dialog", (d) => d.dismiss());
  await panel.getByRole("button", { name: /Paid.*Ask follow-up/ }).click();
  assert.equal(requests, 0);
  p.once("dialog", (d) => d.accept());
  await panel.getByRole("button", { name: /Paid.*Ask follow-up/ }).click();
  await panel.getByText("Which books do you read most often?").waitFor();
  assert.equal(requests, 1);
  assert.deepEqual(errors, []);
  console.log("PASS paid cancellation, text-only request and mocked follow-up");
} finally {
  await browser.close();
}
