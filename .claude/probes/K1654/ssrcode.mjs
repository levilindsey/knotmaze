import { createServer } from "vite";
import { writeFileSync } from "node:fs";
const s = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, cacheDir: "node_modules/.cache/k1654-ssr" });
const r = await s.environments.ssr.transformRequest(process.argv[2]);
writeFileSync(process.argv[3], r.code);
await s.close();
