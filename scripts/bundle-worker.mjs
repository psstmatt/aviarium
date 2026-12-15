import { build } from "esbuild";
import { rmSync, mkdirSync, writeFileSync } from "node:fs";
const result = await build({
  entryPoints: ["dist/server/server.js"],
  bundle: true,
  platform: "neutral",
  conditions: ["workerd", "worker", "browser", "production"],
  mainFields: ["module", "main"],
  external: ["node:*"],
  format: "esm",
  target: "es2022",
  minify: true,
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
});
if (result.outputFiles.length !== 1) throw new Error("Expected a single Worker module");
rmSync("dist/server", { recursive: true });
mkdirSync("dist/server");
writeFileSync("dist/server/index.js", result.outputFiles[0].contents);
