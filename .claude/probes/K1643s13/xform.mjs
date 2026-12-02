// K1643 s13: dump vite's SSR transform of a module (what run_node.mjs runs), so a Node .cpuprofile's line numbers can
// be read against the code they count.   node .claude/probes/K1643s13/xform.mjs <src path> <out file>
import { createServer } from "vite";
import { writeFileSync } from "node:fs";
const [, , src, out] = process.argv;
const server = await createServer({ configFile: false, logLevel: "error", server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: "node_modules/.cache/k1643s13-xform" });
const r = await server.transformRequest("/" + src.replace(/\\/g, "/"), { ssr: true });
writeFileSync(out, r.code);
await server.close();
console.log(`wrote ${out}: ${r.code.split("\n").length} lines`);
