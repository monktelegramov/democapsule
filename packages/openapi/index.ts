import { parse as yaml } from "yaml";
import { parse, type Resource } from "../core/index.js";
import { z } from "zod";
const object = z.record(z.unknown());
const asObject = (v: unknown) => object.parse(v ?? {});
export function importSpec(source: string) {
  const doc = asObject(yaml(source, { maxAliasCount: 20 }));
  if (!String(doc.openapi).startsWith("3.")) throw Error("Expected OpenAPI 3");
  function resolve(v: unknown) {
    const obj = asObject(v);
    if (!obj.$ref) return obj;
    const match =
      /^#\/components\/(schemas|responses|requestBodies)\/([\w.-]+)$/.exec(
        String(obj.$ref),
      );
    if (!match) throw Error("Only local component references are supported");
    return object.parse(asObject(asObject(doc.components)[match[1]])[match[2]]);
  }
  function payload(v: unknown) {
    return resolve(
      asObject(asObject(resolve(v).content)["application/json"]).schema,
    );
  }
  const paths = asObject(doc.paths);
  const resources: Record<string, Resource> = {};
  for (const [path, value] of Object.entries(paths)) {
    if (!/^\/(?:[\w-]+\/)*[\w-]+$/.test(path)) continue;
    const ops = asObject(value);
    const item = asObject(paths[path + "/{id}"]);
    const list = payload(asObject(asObject(ops.get).responses)["200"]);
    const read = payload(asObject(asObject(item.get).responses)["200"]);
    const schema =
      list.type === "array"
        ? resolve(list.items)
        : read.properties
          ? read
          : payload(asObject(ops.post).requestBody);
    const props = asObject(schema.properties);
    if (!props.id) continue;
    const fields: Resource["fields"] = {};
    for (const [k, v] of Object.entries(props)) {
      const f = resolve(v);
      if (!["string", "number", "integer", "boolean"].includes(String(f.type)))
        throw Error("Unsupported field " + path + "." + k);
      fields[k] = {
        type: f.type as Resource["fields"][string]["type"],
        optional:
          k !== "id" &&
          !(Array.isArray(schema.required) && schema.required.includes(k)),
        choices: f.enum
          ? z.array(z.string()).nonempty().parse(f.enum)
          : undefined,
      };
    }
    const allow: Resource["allow"] = [];
    if (ops.get && list.type === "array") allow.push("list");
    if (ops.post) allow.push("create");
    for (const [verb, op] of Object.entries({
      get: "read",
      put: "replace",
      patch: "update",
      delete: "delete",
    } as const))
      if (item[verb]) allow.push(op);
    resources[path] = { fields, count: 4, allow };
  }
  if (!Object.keys(resources).length)
    throw Error(
      "No supported collections with id. Supply JSON array responses or POST request bodies.",
    );
  return parse({ resources });
}
