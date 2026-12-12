// K1805 s3: the WGSL table's entries, built from every default source (sources.ts) through the translator
// (translate.ts). The Vite plugin (vite_plugin.ts) emits them as hashed assets; the suite
// (test/render/gpu_field/wgsl_table.test.ts) builds the same list. Build and test code only.
import { gfDefaultSources, type GfSource } from "./sources";
import { wgCheck, wgKey, wgTranslate, type WgEntry, type WgNaga } from "./translate";

export interface GfWgslRow { key: string; name: string; src: string; entry: WgEntry }

/** One row per distinct default source, keyed by its text's SHA-256; every WGSL text re-validated (wgCheck). */
export async function gfWgslRows(naga: WgNaga, sources: GfSource[] = gfDefaultSources()): Promise<GfWgslRow[]> {
  const rows: GfWgslRow[] = [];
  for (const s of sources) {
    let entry: WgEntry;
    try {
      const { wgsl, layout } = wgTranslate(naga, s.src, s.stage);
      wgCheck(naga, wgsl);
      entry = { v: 1, stage: s.stage, wgsl, layout };
    } catch (e) {
      const msg = (e as { formatted?: string }).formatted ?? String(e);
      throw new Error(`gf wgsl: ${s.name} did not translate: ${msg}`);
    }
    rows.push({ key: await wgKey(s.src), name: s.name, src: s.src, entry });
  }
  return rows;
}
