import { cp, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { buildDemo } from "../dist/vite-plugin/index.js";
await mkdir("site", { recursive: true });
await cp("docs/web", "site", { recursive: true });
for (const file of ["showcase.mp4", "verification.json"])
  await cp("docs/" + file, "site/" + file);
for (const name of ["kanban", "supercar-store"]) {
  const dir = await buildDemo(resolve("examples", name));
  await cp(dir, "site/" + name, { recursive: true });
}
