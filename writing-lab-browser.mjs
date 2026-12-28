import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath:
    process.env.LOCALAPPDATA +
    "/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe",
});

try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 910 } });
  const errors = [];
  let state = { rev: 0, body: {} };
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
  p.setDefaultTimeout(6000);
  await p.locator("h1").first().waitFor();
  await p.locator("aside button").filter({ hasText: "Writing" }).first().click();
  await p.getByText("Extra writing practice · 8 formats").click();
  await p.getByText("Model response · پاسخ نمونه و تحلیل فارسی").click();
  await p.getByText("The line graph compares the percentage of commuters").waitFor();
  await p.getByText("واحد درصد").first().waitFor();
  await p.getByLabel("Writing format").selectOption("5");
  await p.getByText("Model response · پاسخ نمونه و تحلیل فارسی").click();
  await p.getByText("single-person households have become noticeably more common").waitFor();
  await p.getByRole("heading", { name: /Two-part essay/ }).waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log("writing-lab-browser ok");
} finally {
  await browser.close();
}
