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
  const open = () =>
    p.getByRole("button", { name: /Interactive interview/ }).click();
  await open();
  const panel = p.locator(".conversation"),
    field = panel.getByLabel("Interview answer");
  const voice = p.waitForResponse((r) => r.url().endsWith("/api/pronounce"));
  await panel.getByLabel("Read questions aloud locally").check();
  const audio = await voice;
  assert.equal(audio.status(), 200);
  assert.equal(audio.request().postDataJSON().mode, "local");
  await panel.locator("audio").first().waitFor();
  const upload = p.waitForResponse((r) => r.url().endsWith("/api/upload"));
  await panel
    .locator("input[type=file]")
    .setInputFiles("public/placement-1.wav");
  const name = await (await upload).json();
  assert(/^[a-f0-9]{32}\.webm$/.test(name));
  try {
    await p.waitForFunction(
      () => document.querySelector(".conversation textarea")?.value.length > 75,
      null,
      { timeout: 120000 },
    );
    assert(/tree|route/i.test(await field.inputValue()));
    await field.fill(
      "I go to our public library to study because I can borrow books and concentrate in the quiet reading room.",
    );
    const turn = p.waitForResponse((r) => r.url().endsWith("/api/tutor"), {
      timeout: 260000,
    });
    await panel.getByRole("button", { name: /Local.*Ask follow-up/ }).click();
    const response = await turn;
    assert.equal(response.status(), 200);
    await panel.getByText("AI follow-up", { exact: true }).waitFor();
    console.log("Generated question", await panel.locator("h3").innerText());
    await field.fill("I usually get there by bus because traffic is heavy.");
    await panel.getByText("Continue offline").click();
    assert((await panel.locator("h3").innerText()).includes("transport"));
    await field.fill(
      "A reliable service is especially important to people on lower incomes.",
    );
    await panel.getByText("Finish offline").click();
    await panel.getByText("New interview").waitFor();
    await p.waitForTimeout(500);
    assert.equal(state.body.dialogues.dialogue1.turns.length, 3);
    await p.reload();
    await tab("Speaking");
    await open();
    await panel.getByText("New interview").waitFor();
    await p.setViewportSize({ width: 390, height: 844 });
    await width();
    assert.deepEqual(errors, []);
    console.log(
      "PASS local speech, real follow-up, offline discussion, resume and mobile",
    );
  } finally {
    await p.request.delete(new URL("/api/clip/" + name, p.url()).href);
  }
} finally {
  await browser.close();
}
