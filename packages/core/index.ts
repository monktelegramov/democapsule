import { z } from "zod";
const key = z
  .string()
  .regex(/^[A-Za-z][\w-]*$/)
  .refine((k) => !Object.hasOwn(Object.prototype, k));
const path = z.string().regex(/^\/(?:[\w-]+\/)*[\w-]+$/);
const field = z
  .object({
    type: z.enum(["string", "number", "integer", "boolean"]),
    optional: z.boolean().optional(),
    choices: z.array(z.string()).nonempty().optional(),
  })
  .strict();
export const methods = [
  "list",
  "read",
  "create",
  "update",
  "replace",
  "delete",
] as const;
const resource = z
  .object({
    fields: z.record(key, field),
    count: z.number().int().min(0).max(500).default(4),
    allow: z.array(z.enum(methods)).default([...methods]),
  })
  .strict();
const row = z.record(key, z.union([z.string(), z.number(), z.boolean()]));
export const schema = z
  .object({
    seed: z.number().int().default(42),
    resources: z.record(path, resource),
    scenarios: z
      .record(key, z.record(path, z.array(row)))
      .default({ Default: {}, Empty: {} }),
    responses: z
      .record(
        z.string().regex(/^(GET|POST|PUT|PATCH|DELETE) \/[\w/-]+$/),
        z.object({
          status: z.number().int().min(200).max(599),
          body: z.unknown(),
        }),
      )
      .default({}),
  })
  .strict();
export type Config = z.infer<typeof schema>;
export type Resource = Config["resources"][string];
export type Row = z.infer<typeof row>;
export type Tables = Record<string, Row[]>;
export function validate(r: Resource, input: unknown) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const [k, f] of Object.entries(r.fields)) {
    let type: z.ZodTypeAny = f.choices
      ? z.enum(f.choices)
      : f.type === "string"
        ? z.string()
        : f.type === "boolean"
          ? z.boolean()
          : f.type === "integer"
            ? z.number().int()
            : z.number().finite();
    if (f.optional && k !== "id") type = type.optional();
    shape[k] = type;
  }
  return z.object(shape).strict().safeParse(input);
}
export function generate(r: Resource, seed: number): Row[] {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: r.count }, (_, i) =>
    Object.fromEntries(
      Object.entries(r.fields).map(([k, f]) => {
        const n = Math.floor(random() * 1000);
        return [
          k,
          k === "id"
            ? f.type === "string"
              ? String(i + 1)
              : i + 1
            : f.choices
              ? f.choices[n % f.choices.length]
              : f.type === "string"
                ? k + " " + n
                : f.type === "boolean"
                  ? n % 2 === 0
                  : n,
        ];
      }),
    ),
  );
}
export function initial(c: Config, name: string): Tables {
  const scenario = c.scenarios[name];
  if (!scenario) throw Error("Missing scenario " + name);
  return Object.fromEntries(
    Object.entries(c.resources).map(([p, r]) => [
      p,
      structuredClone(
        scenario[p] ?? (name === "Empty" ? [] : generate(r, c.seed)),
      ),
    ]),
  );
}
export function parse(input: unknown) {
  const c = schema.parse(input);
  if (!Object.keys(c.resources).length || !Object.keys(c.scenarios).length)
    throw Error("Define resources and at least one scenario");
  for (const [path, r] of Object.entries(c.resources)) {
    if (!r.fields.id || r.fields.id.type === "boolean" || r.fields.id.choices)
      throw Error("Expected string or numeric id for " + path);
    for (const f of Object.values(r.fields))
      if (f.choices && f.type !== "string")
        throw Error("Expected string choices");
  }
  for (const [name, sets] of Object.entries(c.scenarios))
    for (const [path, rows] of Object.entries(sets)) {
      if (
        !c.resources[path] ||
        new Set(rows.map((v) => String(v.id))).size !== rows.length ||
        rows.some(
          (v) =>
            !validate(c.resources[path], v).success ||
            !/^[-\w]+$/.test(String(v.id)),
        )
      )
        throw Error("Invalid fixtures in " + name + " " + path);
    }
  return c;
}
function failure(status: number, error: string) {
  return { status, body: { error } };
}
export function route(
  c: Config,
  tables: Tables,
  method: string,
  url: URL,
  input?: unknown,
  viewer = false,
): { status: number; body: unknown; total?: number } {
  const p = url.pathname.replace(/\/$/, "");
  if (viewer && method !== "GET") return failure(403, "Viewer is read only");
  const response = c.responses[method + " " + p];
  if (response) return { status: response.status, body: response.body };
  const path = c.resources[p] ? p : p.slice(0, p.lastIndexOf("/"));
  const r = c.resources[path];
  if (!r) return failure(404, "Demo blocked an unknown route");
  const rows = tables[path];
  const id = p === path ? null : p.slice(path.length + 1);
  const op =
    method === "GET"
      ? id === null
        ? "list"
        : "read"
      : id === null
        ? method === "POST"
          ? "create"
          : null
        : method === "PATCH"
          ? "update"
          : method === "PUT"
            ? "replace"
            : method === "DELETE"
              ? "delete"
              : null;
  if (!op || !r.allow.includes(op))
    return failure(405, "Unsupported demo operation");
  if (op === "list") {
    const q = url.searchParams;
    const search = q.get("q")?.toLowerCase() ?? "";
    const result = rows.filter(
      (v) =>
        Object.values(v).some((x) =>
          String(x).toLowerCase().includes(search),
        ) &&
        [...q].every(
          ([k, s]) => !Object.hasOwn(r.fields, k) || String(v[k]) === s,
        ),
    );
    const sort = q.get("sort");
    if (sort && Object.hasOwn(r.fields, sort))
      result.sort(
        (a, b) =>
          String(a[sort]).localeCompare(String(b[sort]), "en", {
            numeric: true,
          }) * (q.get("order") === "desc" ? -1 : 1),
      );
    const limit = Math.max(
      1,
      Math.trunc(Number(q.get("limit"))) || result.length,
    );
    const start =
      (Math.max(1, Math.trunc(Number(q.get("page"))) || 1) - 1) * limit;
    return {
      status: 200,
      body: result.slice(start, start + limit),
      total: result.length,
    };
  }
  const i = rows.findIndex((v) => String(v.id) === id);
  if (op !== "create" && i < 0) return failure(404, "Record missing");
  if (op === "read") return { status: 200, body: rows[i] };
  if (op === "delete") {
    rows.splice(i, 1);
    return { status: 204, body: null };
  }
  if (!input || typeof input !== "object" || Array.isArray(input))
    return failure(400, "JSON object required");
  const next =
    1 +
    Math.max(
      0,
      ...rows.map((v) =>
        Number.isSafeInteger(Number(v.id)) ? Number(v.id) : 0,
      ),
    );
  const record = {
    ...(op === "update" ? rows[i] : {}),
    ...input,
    id:
      op === "create"
        ? r.fields.id.type === "string"
          ? String(next)
          : next
        : rows[i].id,
  };
  const check = validate(r, record);
  if (!check.success)
    return failure(
      422,
      "Schema mismatch: " +
        check.error.issues.map((x) => x.path.join(".")).join(", "),
    );
  rows[op === "create" ? rows.length : i] = record;
  return { status: op === "create" ? 201 : 200, body: record };
}
