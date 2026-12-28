import { build } from "vite";
import { copyFile, chmod } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
await build({
  configFile: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    license: { fileName: "runtime-licenses.md" },
    lib: {
      entry: "packages/runtime/index.ts",
      formats: ["es"],
      fileName: () => "browser.js",
    },
    outDir: "dist/runtime",
    emptyOutDir: false,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
await copyFile(
  require.resolve("msw/mockServiceWorker.js"),
  "dist/runtime/mockServiceWorker.js",
);
await chmod("dist/cli/index.js", 0o755);
