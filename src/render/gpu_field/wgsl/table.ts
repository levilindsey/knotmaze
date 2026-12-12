// K1805 s3: the run-time lookup of gf's WGSL table (vite_plugin.ts builds it). gfWgsl(glsl) hashes the GLSL text
// the pass built and fetches that entry's asset, or answers null when the text has no entry (a form the default
// configurations never build: the caller translates it at run time, docs/design/K1805_webgpu_port.md section 2).
// Importing this module pulls in the key -> URL map (about 2 kB), never an entry: each is fetched on demand.
// Nothing on the default page imports it.
import table from "virtual:gf-wgsl";
import { wgKey, type WgEntry } from "./translate";

const got = new Map<string, Promise<WgEntry | null>>();

/** The table entry for this GLSL text, or null without one (or when its fetch fails). */
export function gfWgsl(glsl: string): Promise<WgEntry | null> {
  let p = got.get(glsl);
  if (!p) {
    p = (async () => {
      const url = table[await wgKey(glsl)];
      if (!url) return null;
      const r = await fetch(new URL(url, import.meta.url));
      if (!r.ok) return null;
      const e = (await r.json()) as WgEntry;
      return e.v === 1 ? e : null;
    })().catch(() => null);
    got.set(glsl, p);
  }
  return p;
}

/** How many entries the table holds (probes). */
export const gfWgslSize = (): number => Object.keys(table).length;
