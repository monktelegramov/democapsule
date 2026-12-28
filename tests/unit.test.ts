import { test, expect } from "vitest";
import { parse, initial, route } from "../packages/core/index.js";
import { importSpec } from "../packages/openapi/index.js";
import { scan } from "../packages/vite-plugin/index.js";
import { stringify } from "yaml";
const path = "/api/books";
const book = {
  type: "object",
  required: ["title"],
  properties: {
    id: { type: "integer" },
    title: { type: "string" },
    active: { type: "boolean" },
  },
};
const spec = {
  openapi: "3.0.3",
  components: { schemas: { Book: book } },
  paths: {
    [path]: {
      get: {
        responses: {
          200: {
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Book" },
                },
              },
            },
          },
        },
      },
      post: {},
    },
    [path + "/{id}"]: { get: {}, patch: {}, delete: {} },
  },
};
const c = importSpec(JSON.stringify(spec));
test("YAML and JSON use local component references and only declared verbs", () => {
  expect(importSpec(stringify(spec))).toEqual(c);
  expect(c.resources[path].allow).toEqual([
    "list",
    "create",
    "read",
    "update",
    "delete",
  ]);
  expect(() => importSpec("openapi: 3.0.0")).toThrow();
});
test("seed and scenarios", () => {
  expect(initial(c, "Empty")[path]).toEqual([]);
  expect(initial(c, "Default")).toEqual(initial(c, "Default"));
  expect(initial({ ...c, seed: 1 }, "Default")).not.toEqual(
    initial(c, "Default"),
  );
  expect(() =>
    parse({ ...c, scenarios: { Oops: { [path]: [{ id: 1 }] } } }),
  ).toThrow();
});
test("typed writes, filters, sorting, paging, viewer and blocked routes", () => {
  const db = initial(c, "Empty");
  const api = (method: string, suffix = "", data?: unknown, viewer = false) =>
    route(
      c,
      db,
      method,
      new URL("https://demo.invalid" + path + suffix),
      data,
      viewer,
    );
  expect(api("POST", "", { title: 3 }).status).toBe(422);
  for (const title of ["Atlas", "Astro", "Another", "No"])
    expect(api("POST", "", { title, active: true }).status).toBe(201);
  expect(
    api("GET", "?q=as&sort=title&order=desc&active=true&page=2&limit=1").body,
  ).toEqual([{ id: 2, title: "Astro", active: true }]);
  expect(api("PATCH", "/1", { title: "B" }).status).toBe(200);
  expect(api("GET", "/1").body).toMatchObject({ title: "B" });
  expect(api("PUT", "/1", {}).status).toBe(405);
  expect(api("DELETE", "/1", null, true).status).toBe(403);
  expect(api("DELETE", "/1").status).toBe(204);
  expect(api("GET", "/1").status).toBe(404);
  expect(api("GET", "/invoices/2").status).toBe(404);
});
test("explicit actions and no accidental fallback", () => {
  const demo = parse({
    ...c,
    responses: { "POST /api/send": { status: 202, body: { queued: true } } },
  });
  expect(
    route(demo, {}, "POST", new URL("http://localhost/api/send")).status,
  ).toBe(202);
  expect(() => scan("app.js", 'apiKey = "' + "x".repeat(20) + '"')).toThrow(
    /redacted/,
  );
});
