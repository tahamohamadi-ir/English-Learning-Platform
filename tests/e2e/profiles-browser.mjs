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
  p.on("pageerror", (e) => errors.push(e.message));

  let activeId = "default";
  const store = new Map([
    [
      "default",
      {
        id: "default",
        name: "Taha",
        targetBand: 7.0,
        avatarColor: "#ffd496",
        rev: 0,
        body: { day: 3, done: { "seed-1": "2026-12-01" } },
      },
    ],
  ]);

  const listPayload = () => ({
    activeId,
    profiles: [...store.values()].map((x) => ({
      id: x.id,
      name: x.name,
      targetBand: x.targetBand,
      avatarColor: x.avatarColor,
      rev: x.rev,
      day: x.body.day || 1,
      xp: Object.keys(x.body.done || {}).length * 10,
      active: x.id === activeId,
      syncUrl: x.syncUrl || "",
      hasSyncToken: false,
      lastSyncedRev: 0,
      lastSyncedAt: "",
    })),
  });

  await p.route("**/api/state", (route) => {
    const cur = store.get(activeId);
    if (route.request().method() === "PUT") {
      const payload = route.request().postDataJSON();
      cur.body = payload.body;
      cur.rev++;
      return route.fulfill({ json: cur.rev });
    }
    return route.fulfill({ json: { rev: cur.rev, body: cur.body } });
  });

  await p.route("**/api/profiles**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const parts = url.pathname.split("/").filter(Boolean); // ['api','profiles', ...]
    if (parts.length === 2 && method === "GET") {
      return route.fulfill({ json: listPayload() });
    }
    if (parts.length === 2 && method === "POST") {
      const d = route.request().postDataJSON();
      const id = "u" + store.size + 1;
      store.set(id, {
        id,
        name: d.name,
        targetBand: d.targetBand,
        avatarColor: d.avatarColor || "#6be0b5",
        rev: 0,
        body: { day: 1, done: {} },
      });
      if (d.activate) activeId = id;
      return route.fulfill({ json: listPayload() });
    }
    if (parts.length === 4 && parts[3] === "select" && method === "POST") {
      activeId = parts[2];
      const cur = store.get(activeId);
      return route.fulfill({
        json: { ...listPayload(), state: { rev: cur.rev, body: cur.body } },
      });
    }
    if (parts.length === 3 && method === "PATCH") {
      const d = route.request().postDataJSON();
      const target = store.get(parts[2]);
      if (d.name) target.name = d.name;
      if (d.targetBand) target.targetBand = d.targetBand;
      if (d.avatarColor) target.avatarColor = d.avatarColor;
      if (d.syncUrl !== undefined) target.syncUrl = d.syncUrl;
      return route.fulfill({ json: listPayload() });
    }
    if (parts.length === 3 && method === "DELETE") {
      store.delete(parts[2]);
      if (activeId === parts[2]) activeId = [...store.keys()][0];
      return route.fulfill({ json: listPayload() });
    }
    return route.fulfill({ status: 404, json: { detail: "Not found" } });
  });

  await p.goto(process.env.ACADEMY_URL || "http://127.0.0.1:18390");
  await p.getByRole("heading", { name: "Welcome back, Taha" }).waitFor();

  // Open profile modal from sidebar
  await p.getByLabel("Manage learner profiles").click();
  await p.getByRole("dialog", { name: "Learner profiles" }).waitFor();

  // Create Sara (Band 7.5)
  await p.getByLabel("New profile name").fill("Sara");
  await p.getByLabel("Target band").selectOption("7.5");
  await p.getByRole("button", { name: /Create & switch/ }).click();
  await p.getByRole("heading", { name: "Welcome back, Sara" }).waitFor();
  assert.ok(await p.getByText("7.5").first().isVisible());

  // Close modal via Esc and verify isolated state (Day 1 / 90)
  await p.keyboard.press("Escape");
  assert.ok(await p.getByText("Day 1 / 90").isVisible());

  // Switch back to Taha (Day 3 / 90 preserved!)
  await p.getByLabel("Manage learner profiles").click();
  await p.locator(".profileCard").filter({ hasText: "Taha" }).getByRole("button", { name: "Switch" }).click();
  await p.getByRole("heading", { name: "Welcome back, Taha" }).waitFor();
  assert.ok(await p.getByText("Day 3 / 90").isVisible());

  // Edit Sara -> Sara M., then delete Sara
  await p.getByLabel("Manage learner profiles").click();
  await p.getByLabel("Edit Sara").click();
  await p.getByLabel("Edit profile name").fill("Sara M.");
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await p.locator(".profileCard").filter({ hasText: "Sara M." }).waitFor();

  // Mobile overflow check inside modal
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(200);
  const overflow = await p.evaluate(() => ({
    scrollWidth: document.body.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(overflow.scrollWidth <= overflow.innerWidth, `Mobile overflow: ${overflow.scrollWidth} > ${overflow.innerWidth}`);

  p.once("dialog", (d) => d.accept());
  await p.getByLabel("Delete Sara M.").click();
  await p.waitForTimeout(200);
  assert.equal(await p.locator(".profileCard").count(), 1);

  assert.deepEqual(errors, []);
  console.log("PASS profiles create, isolate, switch, rename, delete and mobile");
} finally {
  await browser.close();
}
