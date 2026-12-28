#!/usr/bin/env node
import { Command } from "commander";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmSync,
} from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { zipSync } from "fflate";
import { chromium } from "playwright";
import { parse } from "../core/index.js";
import { importSpec } from "../openapi/index.js";
import { buildDemo, configAt, files } from "../vite-plugin/index.js";
import { serve, verify } from "../verifier/index.js";
const cli = new Command()
  .name("democapsule")
  .version("0.1.0")
  .option("-C, --root <path>", "React + Vite project", ".");
const root = () => resolve(cli.opts().root);
function inspect() {
  const pkg = join(root(), "package.json");
  const manifest = JSON.parse(readFileSync(pkg, "utf8"));
  const deps = { ...manifest.devDependencies, ...manifest.dependencies };
  if (!deps.react || !deps.vite || !existsSync(join(root(), "index.html")))
    throw Error("Expected React, Vite and index.html");
  return createRequire(pkg);
}
cli
  .command("init")
  .option("--openapi <file>")
  .option("--write", "create democapsule.json after review")
  .action((options) => {
    inspect();
    const resources: Record<string, unknown> = {};
    const src = join(root(), "src");
    if (!options.openapi && existsSync(src))
      for (const file of readdirSync(src, {
        recursive: true,
        encoding: "utf8",
      })) {
        if (!/\.[jt]sx?$/.test(file)) continue;
        const code = readFileSync(join(src, file), "utf8");
        for (const match of code.matchAll(/['"`](\/api\/[\w-]+)(?=[?/'"`])/g))
          resources[match[1]] = {
            fields: { id: { type: "string" }, title: { type: "string" } },
          };
      }
    if (!Object.keys(resources).length)
      resources["/api/items"] = {
        fields: { id: { type: "string" }, title: { type: "string" } },
      };
    const config = options.openapi
      ? importSpec(readFileSync(resolve(options.openapi), "utf8"))
      : parse({ resources });
    const text = JSON.stringify(config, null, 2) + "\n";
    console.log(
      "--- /dev/null\n+++ democapsule.json\n" +
        text
          .trim()
          .split("\n")
          .map((l) => "+" + l)
          .join("\n"),
    );
    if (options.write)
      writeFileSync(join(root(), "democapsule.json"), text, { flag: "wx" });
    else
      console.log(
        "Dry run. Review inferred paths and placeholder fields. Pass --write to create this file.",
      );
  });
cli.command("doctor").action(() => {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 12))
    throw Error("Use Node 22.12+");
  console.log("Node", process.version, " • CLI ready");
  if (existsSync(join(root(), "index.html"))) {
    const req = inspect();
    req.resolve("react");
    req.resolve("vite");
    console.log("React + Vite installed");
  }
  if (!existsSync(chromium.executablePath()))
    throw Error("Run npx playwright@1.66.1 install chromium");
  console.log("Chromium installed");
});
async function make() {
  inspect();
  return buildDemo(root());
}
cli.command("build").action(async () => {
  console.log(await make());
});
cli
  .command("verify")
  .action(async () => verify(await make(), configAt(root())));
cli.command("export").action(async () => {
  const dir = await make();
  const out = join(dir, "..", "demo.zip");
  const tmp = out + "." + crypto.randomUUID();
  try {
    writeFileSync(tmp, zipSync(files(dir), { level: 6 }), { flag: "wx" });
    renameSync(tmp, out);
  } finally {
    rmSync(tmp, { force: true });
  }
  console.log(out);
});
async function preview(dir: string, port: string) {
  console.log("Demo ready at", (await serve(dir, Number(port))).url);
}
cli
  .command("preview")
  .option("-p, --port <number>", "port", "4173")
  .action(async (o) => preview(await make(), o.port));
cli
  .command("demo")
  .argument("[name]", "kanban or supercar-store", "kanban")
  .option("-p, --port <number>", "port", "4173")
  .action(async (name, o) => {
    if (!["kanban", "supercar-store"].includes(name))
      throw Error("Choose kanban or supercar-store");
    const temp = mkdtempSync(join(tmpdir(), "democapsule-"));
    await preview(
      await buildDemo(
        fileURLToPath(new URL("../../examples/" + name + "/", import.meta.url)),
        temp,
      ),
      o.port,
    );
  });
cli.parseAsync().catch((error) => {
  console.error("DemoCapsule:", error.message);
  process.exitCode = 1;
});
