// K1654's copy (from K99) of K19-K20/vite.private-cache.config.ts: the SERVED
// checkout's vite config with a PRIVATE dep cache beside this file
// (K1654/vite-cache), so this agent's server never re-optimizes deps under
// another agent's server. Run from the checkout to serve:
//   npx vite --config .claude/probes/K1654/vite.private-cache.config.ts --port 5850 --strictPort --host 127.0.0.1
// Since K122 the checkout's vite.config.ts imports an extensionless .ts
// module (notices/vite_plugin), which a native import() cannot resolve, so
// this loads it through vite's own config loader (esbuild-bundled).
// The cache lands beside this file (vite-cache/).
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfigFromFile } from "vite";

const loaded = await loadConfigFromFile(
  { command: "serve", mode: "development" },
  resolve(process.cwd(), "vite.config.ts")
);

export default {
  ...(loaded?.config ?? {}),
  cacheDir: fileURLToPath(new URL("./vite-cache", import.meta.url)),
};
