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
  let state = {
    rev: 0,
    body: {
      mocks: {
        0: {
          part: 4,
          edition: 2,
          flags: {},
          responses: { "0-3": "18:30", "0-4": "10" },
          raw: [0, 0],
          scores: [0, 0, 0, 0],
          started: 1,
          finished: 2,
        },
      },
    },
  };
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

  p.setDefaultTimeout(5000);
  await tab("Exam center");
  await p.getByText(/با کلید فعلی نتیجه/).waitFor();
  await p.getByRole("button", { name: "Listening · 1 / 40" }).click();
  await p.locator("#question0-3 .correct").waitFor();
  assert(
    (await p.locator("#question0-4 .miss").innerText()).includes("ده هفته"),
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await width();
  state.body.mocks[0].edition = 3;
  state.body.mocks[0].responses["1-7"] = "C";
  await p.reload();
  await tab("Exam center");
  await p.getByRole("button", { name: "Reading · 1 / 40" }).click();
  const choice = p.locator("#question1-7");
  await choice.locator(".correct").waitFor();
  assert.equal(await choice.locator("select option").count(), 5);
  assert.equal(await choice.locator("ol li").count(),4);
  assert((await choice.locator("option").last().innerText()).startsWith("D. "));
  assert((await choice.innerText()).includes("پشت حصار"));
  await width();
  assert.deepEqual(errors, []);
  console.log("PASS mock review, current scoring, distractor feedback, mobile");
} finally {
  await browser.close();
}
