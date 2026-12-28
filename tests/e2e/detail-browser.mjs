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

  await tab("Listening");
const lab=p.locator("#listening-details");
await lab.locator("summary").click();
p.setDefaultTimeout(5000);
await lab.locator("audio").evaluate(async a=>{await a.play();a.pause()});
const submit=async a=>{
 await lab.getByLabel("Detail answer").fill(a);
 await lab.getByText("Check detail").click();
};
await submit("50");
await lab.locator("[data-verdict=wrong]").waitFor();
await lab.getByText("Next detail").click();
await lab.getByText("Retry details · 1").click();
await submit("15");
await lab.locator("[data-verdict=correct]").waitFor();
await lab.getByText(/Times ·/).click();
await submit("08.45 a.m.");
await lab.locator("[data-verdict=correct]").waitFor();
await p.waitForTimeout(650);
assert(state.body.correctionLog[0].fixed);
await p.reload();
await tab("Listening");
await lab.locator("summary").click();
await lab.getByText("Times · 1/6").waitFor();
await p.setViewportSize({width:390,height:844});
await width();
assert.deepEqual(errors,[]);
console.log("PASS playback, distraction, retry, error resolution, persistence, mobile");
}finally{await browser.close()}
