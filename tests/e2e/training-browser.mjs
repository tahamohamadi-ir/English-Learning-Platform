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
  let state = {
    rev: 0,
    body: {
      baseline: true,
      correctionLog: [
        {
          spec: { id: "initial", topic: "Verbs", task: "She play tennis." },
          answer: "play",
          correction: "plays",
          category: "agreement",
          at: Date.now() - 2000,
        },
      ],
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
  p.setDefaultTimeout(5000);
  const tab = async (t) => {
    if (p.viewportSize().width < 760) await p.locator(".hamb").click();
    await p.locator("aside button").filter({ hasText: t }).first().click();
  };
  const panel = p.locator(".training");
  await panel.getByText(/1 due/).waitFor();
  if (process.env.LIVE_DRILLS) {
    p.setDefaultTimeout(200000);
    for (const model of ["qwen3.5:4b", "qwen3.5:9b"]) {
      for (const category of ["agreement", "reading", "listening"]) {
        state.body = {
          baseline: true,
          mode: "local",
          model,
          correctionLog: [
            {
              spec: {
                id: category,
                topic: category,
                task: "Select the correct answer.",
              },
              answer: "A",
              correction: "B",
              category,
              at: Date.now() - 2000,
            },
          ],
        };
        await p.reload();
        await panel.getByText(/Local AI/).click();
        await panel.locator("h3").waitFor();
        const source = await panel.getByText(/Guided/).count();
        assert(
          source,
          model + " " + category + " " + (await panel.innerText()),
        );
        assert.equal(
          await panel.locator(".option").count(),
          category === "reading" ? 4 : 3,
        );
        console.log(model, category, await panel.locator("h3").innerText());
      }
    }
    assert.deepEqual(errors, []);
  } else {
    await p
      .getByText(/Targeted recall/)
      .first()
      .waitFor();
    await panel.getByText(/Instant practice/).click();
    await panel.getByText("check", { exact: true }).click();
    await panel.locator('[data-verdict="wrong"]').waitFor();
    await p.waitForTimeout(500);
    assert.equal(state.body.trainingHistory.length, 1);
    await p.reload();
    await panel.locator('[data-verdict="wrong"]').waitFor();
    await panel.getByText(/Next focus/).click();
    await tab("Review");
    await p
      .locator(".errorBook .journalRow")
      .getByText("checks", { exact: true })
      .click();
    await p.waitForTimeout(500);
    assert(state.body.correctionLog.at(-1).fixed);
    const data = {
      context: "",
      question: "He ___ at home.",
      answer: "works",
      wrong1: "work",
      wrong2: "working",
      why: "فاعل سوم شخص مفرد است.",
    };
    let count = 0;
    await p.route("**/api/drill", (r) => {
      count++;
      const q = r.request().postDataJSON();
      assert.equal(q.category, "agreement");
      if (q.mode === "local") {
        if (count === 1) {
          assert(q.frames.length > 0);
          return r.fulfill({
            json: { frame: 0, setting: "research", form: "completion" },
          });
        }
        return r.fulfill({ status: 503, json: {} });
      }
      assert(q.consent);
      return r.fulfill({ json: data });
    });
    await panel.getByText(/Local AI/).click();
    await panel.getByText(/Guided/).waitFor();
    const firstQuestion = await panel.locator("h3").innerText();
    await panel.getByText(/Skip/).click();
    await panel.getByText(/Local AI/).click();
    await panel.getByText(/جایگزین شد/).waitFor();
    assert.notEqual(await panel.locator("h3").innerText(), firstQuestion);
    await panel.getByText(/Skip/).click();
    await tab("Settings");
    await p.getByText("Paid · OpenAI", { exact: true }).click();
    await tab("Today");
    p.once("dialog", (d) => d.dismiss());
    await panel.getByText(/OpenAI/).click();
    assert.equal(count, 2);
    p.once("dialog", (d) => d.accept());
    await panel.getByText(/OpenAI/).click();
    await panel.getByText(/Write instead/).click();
    await p.route("**/api/correct", (r) =>
      r.fulfill({
        json: {
          verdict: "correct",
          why: "Correct paraphrase",
          category: "none",
        },
      }),
    );
    await panel.getByLabel("Recall answer").fill("does his job");
    p.once("dialog", (d) => d.accept());
    await panel.getByText(/Smart check/).click();
    await panel.getByText("Correct paraphrase").waitFor();
    await panel.locator('[data-verdict="correct"]').first().waitFor();
    await p.waitForTimeout(500);
    assert.equal(state.body.trainingHistory.at(-1).valid, false);
    assert.equal(count, 3);
    await p.setViewportSize({ width: 390, height: 844 });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 2));
    await tab("Progress");
    await panel.getByText(/0 due/).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS training, journal retry, fallback, paid consent and cancellation, restore, mobile",
    );
  }
} finally {
  await browser.close();
}
