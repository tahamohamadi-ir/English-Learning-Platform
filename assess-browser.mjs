import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath:
    process.env.LOCALAPPDATA +
    "/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe",
});
try {
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let state = { rev: 0, body: {} },
    requests = 0;
  await p.route("**/api/state", (r) => {
    if (r.request().method() === "PUT") {
      state = r.request().postDataJSON();
      return r.fulfill({ json: ++state.rev });
    }
    return r.fulfill({ json: state });
  });
  await p.route("**/api/assess", (r) => {
    const data = r.request().postDataJSON();
    requests++;
    if (data.mode !== "local") return r.abort();
    return r.continue();
  });
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  await tab("Writing");
  const field = p.getByPlaceholder("Write your response…").first();
  const answer = fs
    .readFileSync("examples.ts", "utf8")
    .split(String.fromCharCode(96))[1]
    .replaceAll("evening classes", "public transport")
    .replaceAll("33%", "20%")
    .replaceAll("39%", "38%")
    .replaceAll("60%", "65%")
    .replaceAll("61%", "48%");
  await field.fill(answer);
  const pending = p.waitForResponse((r) => r.url().endsWith("/api/assess"), {
    timeout: 360000,
  });
  await p.getByRole("button", { name: "Assess response" }).first().click();
  const response = await pending;
  assert.equal(
    response.status(),
    200,
    JSON.stringify(await response.json()).slice(0, 200),
  );
  await p.locator(".rated").waitFor();
  const a = await response.json();
  assert(a.marks.every((m) => answer.includes(m.evidence)));
  assert.equal(a.marks.length, 4);
  await field.fill(answer + " More.");
  await p.getByText("Response changed.", { exact: false }).waitFor();
  await field.fill(answer);
  await p.waitForTimeout(1000);
  await p.reload();
  await tab("Writing");
  await p.locator(".rated").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));
  await tab("Progress");
  await p.getByText("AI feedback · recent practice", { exact: true }).waitFor();
  await tab("Settings");
  await p.getByText("Paid · OpenAI", { exact: true }).click();
  await tab("Writing");
  let consent = false;
  p.once("dialog", async (d) => {
    consent = true;
    await d.dismiss();
  });
  await p.getByRole("button", { name: "Assess again" }).first().click();
  assert(consent);
  assert.equal(requests, 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS real local marking, source references, stale marks, restore, mobile, paid cancellation",
  );
} finally {
  await b.close();
}
