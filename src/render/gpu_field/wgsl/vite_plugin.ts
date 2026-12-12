// K1805 s3: the Vite plugin that builds gf's WGSL table (docs/design/K1805_webgpu_port.md section 2).
//
// At build start it loads table_build.ts through Vite's module runner (the gf sources are TypeScript that imports
// half the renderer, so the config bundle does not carry them), translates every default source with naga-wasm's
// node entry and emits each entry as its own hashed asset, `assets/gfw-<key prefix>-<hash>.json`: in dist whether
// or not anything imports the table. The virtual module `virtual:gf-wgsl` maps each key (the GLSL text's SHA-256)
// to its asset's URL; only table.ts imports it, and nothing the default page loads imports table.ts, so a default
// load downloads none of this. A worker build that imports the table emits the entries it needs from its load
// hook (the main build's buildStart emits them all). The dev server answers `/@gf-wgsl/<key>.json` itself,
// translating on the first request, and drops its copy when a file the sources were built from changes.
//
// A translation failure fails the build: a default source without WGSL must not ship (the suite,
// test/render/gpu_field/wgsl_table.test.ts, says the same earlier).
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import type { Plugin, ViteDevServer } from "vite";

const VIRTUAL = "virtual:gf-wgsl";
const RESOLVED = "\0virtual:gf-wgsl";
const DEV_PREFIX = "/@gf-wgsl/";
const HERE = dirname(fileURLToPath(import.meta.url));
const TABLE_BUILD = resolve(HERE, "table_build.ts");
const ROOT = resolve(HERE, "../../../..");

// table_build.ts's rows, typed here so the config's type check does not take in the renderer
interface Row { key: string; name: string; entry: { stage: string; wgsl: string } }
interface TableBuild { gfWgslRows(naga: unknown): Promise<Row[]> }

let cache: Promise<{ rows: Row[]; deps: Set<string> }> | null = null;
function table(): Promise<{ rows: Row[]; deps: Set<string> }> {
  cache ??= (async () => {
    const naga = await import("naga-wasm");
    const { module, dependencies } = await runnerImport<TableBuild>(TABLE_BUILD, { root: ROOT, logLevel: "silent" });
    const rows = await module.gfWgslRows(naga);
    return { rows, deps: new Set([TABLE_BUILD, ...dependencies].map((f) => resolve(f))) };
  })();
  cache.catch(() => { cache = null; });
  return cache;
}

/** The asset name of a row (the key's first 16 hex digits; Vite adds the content hash). */
const assetName = (key: string): string => `gfw-${key.slice(0, 16)}.json`;

export interface GfWgslPluginOpts {
  /** Emit every entry at build start (the main build), so the table is in dist unreferenced. Default true. */
  emitAll?: boolean;
  /** The rows to emit in place of a translation here (the suite passes the ones it already made). */
  rows?: () => Promise<Row[]>;
}

export function gfWgsl(opts: GfWgslPluginOpts = {}): Plugin {
  const emitAll = opts.emitAll ?? true;
  const rowsOf = opts.rows;
  const get = rowsOf ? async () => ({ rows: await rowsOf(), deps: new Set<string>() }) : table;
  let serve = false;
  // per build: key -> emitted file reference
  let refs: Map<string, string> | null = null;
  const emit = async (ctx: { emitFile(f: { type: "asset"; name: string; source: string }): string }): Promise<Map<string, string>> => {
    if (refs) return refs;
    const m = new Map<string, string>();
    for (const r of (await get()).rows) m.set(r.key, ctx.emitFile({ type: "asset", name: assetName(r.key), source: JSON.stringify(r.entry) }));
    refs = m;
    return m;
  };
  return {
    name: "k1805-gf-wgsl",
    configResolved(c) { serve = c.command === "serve"; },
    async buildStart() {
      refs = null;
      if (!serve && emitAll) await emit(this);
    },
    resolveId(id) { return id === VIRTUAL ? RESOLVED : null; },
    async load(id) {
      if (id !== RESOLVED) return null;
      if (serve) {
        const { rows } = await get();
        return `export default {${rows.map((r) => `${JSON.stringify(r.key)}:${JSON.stringify(`${DEV_PREFIX}${r.key}.json`)}`).join(",")}};\n`;
      }
      const m = await emit(this);
      return `export default {${[...m].map(([k, ref]) => `${JSON.stringify(k)}:import.meta.ROLLUP_FILE_URL_${ref}`).join(",")}};\n`;
    },
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        const m = req.url?.match(/^\/@gf-wgsl\/([0-9a-f]{64})\.json$/);
        if (!m) return next();
        get().then(({ rows }) => {
          const r = rows.find((x) => x.key === m[1]);
          if (!r) { res.statusCode = 404; res.end(); return; }
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(r.entry));
        }, next);
      });
      server.watcher.on("change", (f) => {
        if (!cache) return;
        cache.then(({ deps }) => {
          if (!deps.has(resolve(f))) return;
          cache = null;
          const mod = server.moduleGraph.getModuleById(RESOLVED);
          if (mod) server.moduleGraph.invalidateModule(mod);
        }, () => {});
      });
    },
  };
}
