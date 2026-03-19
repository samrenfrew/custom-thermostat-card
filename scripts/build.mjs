import { mkdir } from "node:fs/promises";
import { build, context } from "esbuild";

const watch = process.argv.includes("--watch");

const options = {
  entryPoints: ["src/custom-thermostat.ts"],
  bundle: true,
  target: "es2020",
  format: "esm",
  sourcemap: false,
  minify: false,
  outfile: "dist/custom-thermostat.js",
  logLevel: "info",
  legalComments: "none",
};

await mkdir("dist", { recursive: true });

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  // Keep process alive in watch mode.
  // eslint-disable-next-line no-console
  console.log("Watching for changes...");
} else {
  await build(options);
}
