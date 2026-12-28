import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve, ready, verify } from "../dist/verifier/index.js";
import { buildDemo, configAt } from "../dist/vite-plugin/index.js";
import { resolve } from "node:path";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const app of ["kanban", "supercar-store"]) {
    const root = resolve("examples", app);
    const dir = await buildDemo(root);
    await verify(dir, configAt(root));
    const server = await serve(dir);
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("request", (req) => {
      if (!req.url().startsWith(server.url)) errors.push(req.url());
    });
    page.setDefaultTimeout(12000);
    const click = (text) => page.getByText(text, { exact: true }).click();
    const reload = async () => {
      await page.reload();
      await ready(page);
    };
    try {
      await page.goto(server.url);
      await ready(page);
      if (app === "kanban") {
        await click("New task");
        await page.getByLabel("Task title").fill("Release candidate");
        await click("Save task");
        await click("Release candidate");
        await page.getByLabel("Task title").fill("Ship today");
        await click("Save task");
        const task = page.getByText("Ship today");
        await task.waitFor();
        await page.locator(".task").filter({ hasText: "Ship today" }).hover();
        const end = await page.locator('[data-lane="Done"] h2').boundingBox();
        await page.mouse.down();
        await page.mouse.move(end.x + 38, end.y + 14, { steps: 24 });
        await page.mouse.move(end.x + 43, end.y + 13);
        await page.mouse.up();
        const done = page.locator('[data-lane="Done"]').getByText("Ship today");
        await done.waitFor();
        await reload();
        await done.waitFor();
        await page.getByPlaceholder("Search tasks").fill("Ship today");
        assert.equal(await page.locator(".task").count(), 1);
        await done.click();
        await click("Delete");
        await task.waitFor({ state: "detached" });
        await reload();
        await page.locator(".task").first().waitFor();
        assert.equal(await page.locator(".task").count(), 9);
        await click("Controls");
        await page.getByLabel("Test role").selectOption("Viewer");
        const status = () =>
          page.evaluate(
            async () =>
              (await fetch("/api/tasks/1", { method: "DELETE" })).status,
          );
        assert.equal(await status(), 403);
        await page.getByLabel("Force HTTP 503").check();
        assert.equal(await status(), 503);
        await page.getByLabel("Force HTTP 503").uncheck();
        await page.getByLabel("Test role").selectOption("Editor");
        assert.equal(await status(), 204);
        assert.equal(
          await page.evaluate(
            async () => (await fetch("https://example.invalid/api")).status,
          ),
          403,
        );
        assert.equal(
          await page.evaluate(
            () =>
              new Promise((resolve) => {
                const xhr = new XMLHttpRequest();
                xhr.open("GET", "/api/unknown");
                xhr.onload = () => resolve(xhr.status);
                xhr.send();
              }),
          ),
          404,
        );
      } else {
        await page.locator("canvas[data-triangles]").waitFor();
        await page.getByLabel("Citron").click();
        await page.getByRole("button", { name: /Graphite/ }).click();
        await page.getByRole("button", { name: /Track/ }).click();
        await click("Place test order");
        await page.locator(".receipt").waitFor();
        await reload();
        assert.match(
          await page.locator(".receipt").innerText(),
          /Citron.*Graphite.*Track.*171,500/,
        );
      }
      await Promise.all([page.waitForEvent("load"), click("Reset demo")]);
      await ready(page);
      const path = app === "kanban" ? "/api/tasks" : "/api/orders";
      const rows = await page.evaluate(
        async (path) => (await fetch(path)).json(),
        path,
      );
      assert.equal(rows.length, app === "kanban" ? 9 : 0);
      if (app === "kanban") assert.equal(rows[0].id, "1");
      assert.deepEqual(errors, []);
      assert.deepEqual(server.misses, []);
      console.log(app, "passed");
    } finally {
      await page.close();
      server.close();
    }
  }
} finally {
  await browser.close();
}
