// K1638: extensionless -> .ts resolution for plain Node type-stripping runs
// (scripts/run_node.mjs needs Vite/Rolldown, whose native binding in the shared
// node_modules junction was unavailable on 2026-11-30).
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve as pathResolve } from "node:path";

export async function resolve(specifier, context, nextResolve) {
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.(ts|mts|js|mjs|json)$/.test(specifier)) {
    const parent = context.parentURL ? dirname(fileURLToPath(context.parentURL)) : process.cwd();
    for (const cand of [`${specifier}.ts`, `${specifier}/index.ts`]) {
      const p = pathResolve(parent, cand);
      if (existsSync(p)) return { url: pathToFileURL(p).href, shortCircuit: true };
    }
  }
  return nextResolve(specifier, context);
}
