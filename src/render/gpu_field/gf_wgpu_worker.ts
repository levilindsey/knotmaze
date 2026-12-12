// K1805 s2: gf's WGSL translator (gfb=wgpu only). Takes a program's GLSL ES 300 text, ports it (gf_wgpu_port.ts) and
// translates the GLSL 450 to WGSL through naga (naga-wasm), off main. One message in: { id, src }; one out per message:
// { id, wgsl, layout, ms } or { id, error }.
import { init, translate } from "naga-wasm";
import wasmUrl from "naga-wasm/naga_bg.wasm?url";
import { wgPort } from "./gf_wgpu_port";

const ready = init({ module_or_path: wasmUrl });
ready.catch(() => {});

self.onmessage = async (e: MessageEvent<{ id: number; src: string }>) => {
  const { id, src } = e.data;
  try {
    await ready;
    const t0 = performance.now();
    const { glsl450, layout } = wgPort(src);
    const wgsl = translate({ from: "glsl", to: "wgsl", source: glsl450, parseOptions: { stage: "fragment" } });
    (self as unknown as Worker).postMessage({ id, wgsl, layout, ms: performance.now() - t0 });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
