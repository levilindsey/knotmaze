// K1805 s2: gf's WGSL translator (gfb=wgpu only), the fallback for a program the build's table lacks (s6). Takes a
// program's GLSL ES 300 text and translates it as the table's build does (wgsl/translate.ts wgTranslate: the port,
// then naga's GLSL frontend, validator and WGSL writer), off main. One message in: { id, src }; one out per message:
// { id, wgsl, layout, ms } or { id, error }.
import { init, parseGlsl, parseWgsl, validate, writeWgsl } from "naga-wasm";
import wasmUrl from "naga-wasm/naga_bg.wasm?url";
import { wgTranslate, type WgNaga } from "./wgsl/translate";

const ready = init({ module_or_path: wasmUrl });
ready.catch(() => {});
const naga: WgNaga = { parseGlsl, parseWgsl, validate, writeWgsl: (m, i) => writeWgsl(m, i) };

self.onmessage = async (e: MessageEvent<{ id: number; src: string }>) => {
  const { id, src } = e.data;
  try {
    await ready;
    const t0 = performance.now();
    const { wgsl, layout } = wgTranslate(naga, src, "fragment");
    (self as unknown as Worker).postMessage({ id, wgsl, layout, ms: performance.now() - t0 });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
