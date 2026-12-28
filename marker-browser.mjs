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
    assert(!Object.hasOwn(data, "teacherBand"));
    assert(!Object.hasOwn(data, "teacherMarks"));
    return r.fulfill({
      json: {
        model: data.model,
        mode: "local",
        kind: data.kind,
        average: 6.25,
        marks: [6, 6, 6, 7].map((band) => ({
          band,
          reason: "reason",
          improve: "tip",
        })),
        words: 167,
        stats: [],
        exercise: "Review",
      },
    });
  });
  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:8390");
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  await tab("Writing");
  const field = p.getByPlaceholder("Write your response…").first();
  await field.fill("The share fell from 21% in 2010 to 38% in 2015.");
  await p
    .getByText(/Check figures/)
    .first()
    .click({ timeout: 3000 });
  await p.getByText(/عدد دوم بزرگ‌تر/).waitFor({ timeout: 3000 });
  await p.getByText(/مقادیر دقیق Survey/).waitFor({ timeout: 3000 });
  await field.fill("The share rose from 20% in 2010 to 38% in 2015.");
  await p.getByText(/تغییر برحسب/).waitFor({ timeout: 3000 });
  assert.equal(await p.getByText(/مقادیر دقیق Survey/).count(), 0);
  assert.equal(requests, 0);
  await field.fill("A test draft with a specific argument.");
  await p.getByRole("button", { name: "Assess response" }).first().click();
  const compare = async () =>
    p.getByText("Compare with a teacher", { exact: false }).first().click();
  await compare();
  await p.getByLabel("Teacher band").selectOption("7");
  await p
    .getByLabel(/Teacher criterion/)
    .nth(2)
    .selectOption("8");
  for (const i of [0, 1, 3])
    await p
      .getByLabel(/Teacher criterion/)
      .nth(i)
      .selectOption("6");
  await p.getByText(/میانگین چهار معیار مدرس · 6.5/).waitFor({ timeout: 3000 });
  await p.getByText(/اختلاف بیش از/).waitFor({ timeout: 3000 });
  await p.getByRole("button", { name: "Assess again" }).first().click();
  await p.waitForTimeout(600);
  await p.reload();
  await tab("Writing");
  await compare();
  assert.equal(await p.getByLabel("Teacher band").inputValue(), "7");
  assert.equal(
    await p
      .getByLabel(/Teacher criterion/)
      .nth(2)
      .inputValue(),
    "8",
  );
  await field.fill("A different answer for the same task.");
  await p.getByRole("button", { name: "Assess response" }).first().click();
  await compare();
  assert.equal(await p.getByLabel("Teacher band").inputValue(), "");
  assert.equal(
    await p
      .getByLabel(/Teacher criterion/)
      .nth(2)
      .inputValue(),
    "",
  );
  await tab("Progress");
  await p.getByText("Teacher comparison").waitFor();
  await p.getByText(/legacy · Lexis/).waitFor({ timeout: 4000 });
  assert.equal(requests, 3);
  assert.deepEqual(errors, []);
  console.log(
    "PASS teacher comparison, no disclosure, persistence, edited response, progress",
  );
} finally {
  await b.close();
}
