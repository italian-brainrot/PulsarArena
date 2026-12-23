import { build as esbuild } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const templatePath = path.join(root, "src/index.html");
const outputPath = path.join(root, "PulsarArena.html");

export async function bundle() {
  const result = await esbuild({
    entryPoints: [path.join(root, "src/main.js")],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    target: ["es2020"],
    legalComments: "inline",
    logLevel: "warning",
  });
  return result.outputFiles[0].text;
}

export async function build() {
  const [template, script] = await Promise.all([
    readFile(templatePath, "utf8"),
    bundle(),
  ]);
  if (!template.includes("/*__GAME_BUNDLE__*/")) {
    throw new Error(
      "src/index.html is missing the /*__GAME_BUNDLE__*/ placeholder",
    );
  }
  const html = template.replace("/*__GAME_BUNDLE__*/", () => script);
  await writeFile(outputPath, html);
  return outputPath;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const output = await build();
  console.log(`Built ${path.relative(root, output)}`);
}
