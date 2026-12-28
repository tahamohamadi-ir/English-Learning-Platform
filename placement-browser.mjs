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
  const click = async (text) =>
    p.getByRole("button", { name: text }).first().click();
  await click("Start assessment");
  await width();
  await p.locator("fieldset").first().locator("label").first().click();
  await p.waitForFunction(() =>
    document.querySelector(".placeTabs").innerText.includes("1/10"),
  );
  await p.waitForTimeout(600);
  await p.reload();
  await click("Start assessment");
  assert.equal(await p.locator("input:checked").count(), 1);
  for (let i = 0; i < 4; i++) {
    await width();
    if (i === 3)
      for (const audio of await p.locator(".placement audio").all()) {
        await audio.evaluate(async (a) => {
          await a.play();
          a.pause();
        });
        assert(await audio.evaluate((a) => a.duration > 10));
      }
    for (const f of await p.locator("fieldset").all())
      await f.locator("label").first().click();
    await click("Next ·");
  }
  await width();
  assert.equal(await p.locator(".placement textarea").count(), 2);
  await click("Next ·");
  await width();
  assert(
    await p.getByText("Record all three parts", { exact: false }).isVisible(),
  );
  await click("Next ·");
  await click("Save provisional plan");
  await width();
  await click("Grammar 10/10");
  assert(await p.locator("fieldset input").first().isDisabled());
  await click("Gap report");
  await p.waitForTimeout(600);
  const b = state.body;
  const prefix = "placement-1-";
  const clips = ["one.webm", "two.webm", "three.webm"];
  clips.forEach((v, i) => (b.clips[prefix + "s" + i] = v));
  b.assessed = {};
  for (const [suffix, average] of [
    ["w0", 5],
    ["w1", 8],
    ["interview", 6],
  ]) {
    const id = prefix + suffix;
    const source =
      suffix === "interview" ? clips.join("|") : (b.draft[id] = "A test draft");
    b.assessed[id] = [
      {
        model: "test",
        average,
        source,
        marks: Array.from({ length: 4 }, () => ({
          band: average,
          improve: "Review evidence",
        })),
        time: Date.now(),
        stats: [],
      },
    ];
  }
  await p.reload();
  await click("Starting assessment");
  assert(await p.getByText(/All sections rated/).isVisible());
  assert(await p.getByText(/Writing .*7.00.*Speaking .*—/).isVisible());
  assert.equal(await p.locator("summary").filter({hasText:"Pronunciation"}).count(),0);
  state.body.assessed[prefix+"interview"][0].direct = true;
  await p.reload();
  await click("Starting assessment");
  assert(await p.getByText(/Writing .*7.00.*Speaking .*6.00/).isVisible());
  await click("Update daily plan");
  await click("Writing 2/2");
  await p.locator(".placement textarea").first().fill("Changed response");
  await click("Gap report");
  assert(await p.getByText(/Gap report · Provisional/).isVisible());
  await click("Daily plan →");
  await click("Starting assessment");
  p.once("dialog", (d) => d.accept());
  await click("Retake assessment");
  assert.equal(await p.locator("input:checked").count(), 0);
  await p.setViewportSize({ width: 1280, height: 840 });
  await click("Gap report");
  assert(await p.getByText(/Saved #1/).isVisible());
  assert.deepEqual(errors, []);
  console.log("Placement resume, audio, mobile, plan, locks and retest passed");
} finally {
  await browser.close();
}
