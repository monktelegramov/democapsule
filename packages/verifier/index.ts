import { createServer } from "node:http";
import { chromium, type Page } from "playwright";
import { files } from "../vite-plugin/index.js";
import { generate, initial, type Config } from "../core/index.js";
import { extname } from "node:path";
import assert from "node:assert/strict";
export async function serve(dir: string, port = 0) {
  const content = files(dir);
  const misses: string[] = [];
  const mime: Record<string, string> = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".mp4": "video/mp4",
  };
  const server = createServer((req, res) => {
    const urlPath = new URL(req.url!, "http://localhost").pathname.slice(1);
    const path =
      !urlPath || urlPath.endsWith("/") ? urlPath + "index.html" : urlPath;
    if (path === "favicon.ico") {
      res.writeHead(204).end();
      return;
    }
    if (!Object.hasOwn(content, path) || req.method !== "GET") {
      misses.push(path);
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": mime[extname(path)] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(content[path]);
  });
  await new Promise<void>((ok, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", ok);
  });
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error("Server unavailable");
  return {
    url: "http://127.0.0.1:" + addr.port + "/",
    misses,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}
export async function ready(page: Page) {
  await page
    .locator('html[data-app="loaded"]')
    .waitFor({ state: "attached", timeout: 15000 });
}
export async function verify(dir: string, c: Config) {
  const server = await serve(dir);
  try {
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext();
      const violations: string[] = [];
      context.on("request", (req) => {
        if (/^https?:/.test(req.url()) && !req.url().startsWith(server.url))
          violations.push("external request");
      });
      await context.route("**/*", (r) =>
        r.request().url().startsWith(server.url) ? r.continue() : r.abort(),
      );
      const page = await context.newPage();
      await page.addInitScript(() => {
        window.addEventListener("democapsule:blocked", () =>
          console.error("DemoCapsule blocked a connection"),
        );
      });
      page.on("pageerror", (err) => violations.push(err.message));
      page.on("console", (m) => {
        if (m.text() === "DemoCapsule blocked a connection")
          violations.push("blocked external API attempt");
        if (/Content Security Policy/i.test(m.text()))
          violations.push("CSP violation");
      });
      await page.goto(server.url);
      await ready(page);
      const request = (path: string) =>
        page.evaluate(async (path) => {
          const r = await fetch(path);
          return [r.status, await r.json()];
        }, path);
      assert.equal((await request("/api/__unknown_demo_probe__"))[0], 404);
      for (const name of Object.keys(c.scenarios)) {
        const selected = page
          .locator("#democapsule")
          .getByLabel("Starting state");
        if ((await selected.inputValue()) !== name) {
          await page
            .locator("#democapsule")
            .getByText("Controls", { exact: true })
            .click();
          await Promise.all([
            page.waitForEvent("load"),
            selected.selectOption(name),
          ]);
          await ready(page);
        }
        for (const [path, rows] of Object.entries(initial(c, name))) {
          if (
            !c.resources[path].allow.includes("list") ||
            c.responses["GET " + path]
          )
            continue;
          assert.deepEqual(await request(path), [200, rows]);
          const resource = c.resources[path];
          const writable =
            resource.allow.includes("create") && !c.responses["POST " + path];
          if (writable) {
            const [probe] = generate({ ...resource, count: 1 }, c.seed + 1);
            const result = await page.evaluate(
              async ({ path, probe }) => {
                const { id: _id, ...data } = probe;
                const response = await fetch(path, {
                  method: "POST",
                  body: JSON.stringify(data),
                });
                return {
                  status: response.status,
                  record: await response.json(),
                };
              },
              { path, probe },
            );
            assert.equal(result.status, 201);
            assert.deepEqual(result.record, { ...probe, id: result.record.id });
            await page.reload();
            await ready(page);
            assert.deepEqual(await request(path), [
              200,
              [...rows, result.record],
            ]);
            await Promise.all([
              page.waitForEvent("load"),
              page
                .locator("#democapsule")
                .getByText("Reset demo", { exact: true })
                .click(),
            ]);
          } else await page.reload();
          await ready(page);
          assert.deepEqual(await request(path), [200, rows]);
        }
      }
      await page.waitForTimeout(300);
      assert.deepEqual(server.misses, []);
      assert.deepEqual(violations, []);
      console.log(
        "Verified scenarios, reloads, blocked route and network; no credential pattern matches.",
      );
    } finally {
      await browser.close();
    }
  } finally {
    server.close();
  }
}
