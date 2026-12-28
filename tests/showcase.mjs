import { createServer } from "vite";
import { chromium } from "playwright";
import { resolve } from "node:path";
import { serve, ready } from "../dist/verifier/index.js";
import { buildDemo } from "../dist/vite-plugin/index.js";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = resolve("examples/supercar-store");
const out = resolve(".democapsule/recording");
await mkdir(out, { recursive: true });
const dir = await buildDemo(root);
const orders = [];
let calls = 0;
const api = await createServer({
  root,
  server: { host: "127.0.0.1", hmr: false },
  plugins: [
    {
      name: "test-orders",
      configureServer(server) {
        server.middlewares.use("/api/orders", async (req, res) => {
          calls++;
          res.setHeader("Content-Type", "application/json");
          if (req.method === "GET") return res.end(JSON.stringify(orders));
          let body = "";
          for await (const chunk of req) body += chunk;
          const order = { ...JSON.parse(body), id: orders.length + 1 };
          orders.push(order);
          res.statusCode = 201;
          res.end(JSON.stringify(order));
        });
      },
    },
  ],
});
await api.listen();
const url = api.resolvedUrls.local[0];
const staticDemo = await serve(dir);
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 900 },
  recordVideo: { dir: out, size: { width: 1280, height: 900 } },
});
const pause = (ms) => page.waitForTimeout(ms);
const place = async () => {
  await page.getByText("Place test order").click();
  await page.locator(".receipt").waitFor();
};
try {
  await page.goto(url);
  await page.locator("canvas[data-calls]").waitFor();
  await pause(1100);
  await place();
  await pause(1500);
  assert.equal(orders.length, 1);
  assert.ok(calls >= 2);
  await api.close();
  await assert.rejects(fetch(url + "api/orders"));
  const actual = calls;
  const external = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(staticDemo.url)) external.push(r.url());
  });
  await page.goto(staticDemo.url);
  await ready(page);
  await page.locator("canvas[data-calls]").waitFor();
  await pause(950);
  await page.mouse.move(370, 420);
  await page.mouse.down();
  await page.mouse.move(467, 410, { steps: 10 });
  await page.mouse.up();
  await pause(450);
  await page.getByLabel("Cobalt").click();
  await pause(650);
  await page.getByRole("button", { name: /Graphite/ }).click();
  await pause(500);
  await page.getByRole("button", { name: /Track/ }).click();
  await pause(700);
  await place();
  await pause(1700);
  await page.reload();
  await ready(page);
  assert.match(await page.locator(".receipt").innerText(), /Cobalt.*169,700/);
  await pause(1500);
  assert.equal(actual, calls);
  assert.deepEqual(staticDemo.misses, []);
  assert.deepEqual(external, []);
  const result = {
    testServer: "stopped",
    apiCallsBeforeStop: calls,
    apiCallsAfterStop: calls - actual,
    unexpectedStaticRequests: staticDemo.misses.length,
    externalRequests: external.length,
    reloadedOrder: await page.locator(".receipt").innerText(),
    geometry: await page
      .locator("canvas")
      .evaluate((canvas) => ({ ...canvas.dataset })),
  };
  console.log(result);
  await writeFile(resolve(out, "result.json"), JSON.stringify(result, null, 2));
  await page.setContent(
    '<body style="background:#13151a;color:#c1faac;padding:12%;font:24px monospace"><h1>✓ DemoCapsule / verification</h1><pre id="report"></pre></body>',
  );
  await page.locator("#report").evaluate((node, result) => {
    node.textContent = JSON.stringify(result, null, 2);
  }, result);
  await pause(2500);
} finally {
  await page.close();
  await page.video().saveAs(resolve(out, "showcase.webm"));
  await browser.close();
  staticDemo.close();
  await api.close();
}
