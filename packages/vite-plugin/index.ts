import { build, type Plugin } from "vite";
import { createHash } from "node:crypto";
import {
  readFileSync,
  existsSync,
  mkdirSync,
  renameSync,
  rmSync,
  lstatSync,
  readdirSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { parse, type Config } from "../core/index.js";
export function scan(name: string, text: string) {
  if (
    /cookie["']?\s*[:=]\s*["'][\w-]+=[^"';\s]{5,}/i.test(text) ||
    /AKIA[A-Z0-9]{16}/.test(text) ||
    /(?:gh[pousr]_[a-z\d]{28,}|github_pat_[\w]{45,}|sk-(?:live-|proj-)?[\w-]{25,}|sk_live_\w{16,}|-----BEGIN [\w ]*PRIVATE KEY-----|Bearer\s+[\w.-]{16,}|(?:api[_-]?key|password|access[_-]?token|secret|authorization)["']?\s*[:=]\s*["'][^"'\n]{6,}["']|:\/\/[^/\s:]+:[^/\s]+@)/i.test(
      text,
    )
  )
    throw Error("Possible credential in " + name + " (value redacted)");
}
export function files(dir: string) {
  const out: Record<string, Uint8Array> = {};
  for (const path of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    const file = join(dir, path);
    const stat = lstatSync(file);
    if (stat.isSymbolicLink()) throw Error("Symlinks not supported");
    if (stat.isDirectory()) continue;
    if (/(?:\.map|\.env.*|\.pem|\.sqlite|\.db|\.csv|\.sql)$/i.test(path))
      throw Error("Private file type: " + path);
    const data = readFileSync(file);
    scan(path, data.toString());
    out[path.replaceAll("\\", "/")] = data;
  }
  return out;
}
export function capsulePlugin(config: Config): Plugin {
  const json = JSON.stringify(config);
  const rev = createHash("sha256").update(json).digest("hex").slice(0, 12);
  return {
    name: "democapsule",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
        const src = scripts[0]?.match(/src="(\.\/assets\/[\w.-]+\.js)"/)?.[1];
        if (
          !/<head[\s>]/i.test(html) ||
          !src ||
          scripts.length !== 1 ||
          /<base\b|\s(?:src|href)=["'](?:https?:)?\/\//i.test(html)
        )
          throw Error(
            "Expected one local Vite module, no external scripts, links or base tag",
          );
        const csp =
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";
        return html
          .replace(
            /<head[^>]*>/i,
            (m) =>
              m +
              '<meta http-equiv="Content-Security-Policy" content="' +
              csp +
              '"><meta name="referrer" content="no-referrer">',
          )
          .replace(
            scripts[0],
            '<script type="module" src="./capsule.js" data-entry="' +
              src +
              '"></script>',
          );
      },
    },
    generateBundle() {
      for (const fileName of [
        "browser.js",
        "mockServiceWorker.js",
        "runtime-licenses.md",
      ])
        this.emitFile({
          type: "asset",
          fileName,
          source: readFileSync(
            new URL("../runtime/" + fileName, import.meta.url),
          ),
        });
      this.emitFile({
        type: "asset",
        fileName: "capsule.js",
        source: `import {start} from './browser.js';
try {await start(${json},'${rev}');await import(document.querySelector('[data-entry]').dataset.entry);document.documentElement.dataset.app='loaded'}
catch(error){document.body.textContent='Demo unavailable — '+error.message;throw error}`,
      });
    },
  };
}
export function configAt(root: string) {
  const content = readFileSync(join(root, "democapsule.json"), "utf8");
  scan("democapsule.json", content);
  return parse(JSON.parse(content));
}
export async function buildDemo(
  root: string,
  dir = resolve(root, ".democapsule"),
) {
  const config = configAt(root);
  if (existsSync(dir) && lstatSync(dir).isSymbolicLink())
    throw Error("Refusing linked output");
  mkdirSync(dir, { recursive: true });
  const dest = join(dir, "dist");
  if (
    existsSync(dest) &&
    (lstatSync(dest).isSymbolicLink() || !existsSync(join(dest, "capsule.js")))
  )
    throw Error("Refusing to overwrite unknown directory");
  const stage = join(dir, "build-" + crypto.randomUUID());
  try {
    await build({
      root,
      configFile: false,
      envFile: false,
      envPrefix: "__DEMOCAPSULE_DISABLED__",
      publicDir: false,
      base: "./",
      plugins: [capsulePlugin(config)],
      logLevel: "error",
      build: {
        license: { fileName: "app-licenses.md" },
        outDir: stage,
        emptyOutDir: false,
        sourcemap: false,
      },
    });
    files(stage);
    if (existsSync(dest)) rmSync(dest, { recursive: true });
    renameSync(stage, dest);
    return dest;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
