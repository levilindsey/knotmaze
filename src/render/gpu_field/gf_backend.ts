// K1805 s8: which backend gf starts on, and why (docs/design/K1805_webgpu_port.md 3.2 and 3.3; K1833).
//
// One decision in two steps, both pure (test/render/gf_backend.test.ts):
// - decideStart, at boot before app.init and gfPrestart (main.ts gfStartBackend): the link key `gfb`, the build's
//   default, navigator.gpu and the remembered outcome say which backend gf's prestart makes.
// - checkAdapter, once requestAdapter answers (gf_wgpu.ts start, through openWgDevice): a fallback adapter, FXC, the
//   limit, the canvas format. A refusal there, a timed-out request (K1833), a canvas context that cannot be made or a
//   pipeline error demotes gf to WebGL before anything of gf compiled on WebGL (gf_app.ts wgFailed), in the same load.
//
// The remembered outcome (a localStorage record: build, browser, adapter, reason) is written when WebGPU had to fall
// back, ended on WebGL after a lost device, or drew its first picture later than WebGL's cold time. `gfb=auto` (the
// default s11 will make) reads it and goes straight to WebGL; it is retried on another build, another browser major
// version, or after RETRY_MS. K1805 s9d: it is written only by a load that reads it (auto: the key, or the default
// once s11 makes it auto), so a `gfb=wgpu` load, which ignores it, never writes it either: a forced run (`gfw=`, a
// probe, the phone stage) cannot send the next week's auto loads to WebGL. `gfb=gl` and no key never read it.
//
// The reason is on globalThis.__knotGfBackendWhy (probes) and the status line's tail (gf_status.ts: the panel and
// the stamp, never the player's screen). `gfw=<fault>` forces a WebGPU failure for checking each path (debug, no
// param; separate from `gfx=` so the prestart still runs as it does unforced).

/** The link key `gfb`: gl forces WebGL, wgpu asks for WebGPU (falling back when it cannot run), auto is WebGPU where
 *  nothing refused it before (s11's default), absent is the build's default. */
export type GfbKey = "gl" | "wgpu" | "auto" | null;
export type Backend = "gl" | "wgpu";

/** The build's default with no key: WebGL until s11 (Levi's call) makes it "auto". */
export const BUILD_DEFAULT: "gl" | "auto" = "gl";

/** K1833: the longest requestAdapter / requestDevice may take (the desktop: 0.3-0.6 s and 0.03 s cold, s6). One load
 *  hung 900 s when the GPU process died mid-request. */
export const ADAPTER_TIMEOUT_MS = 5000;
export const DEVICE_TIMEOUT_MS = 5000;
/** 3.2 step 4: a WebGPU first picture later than this (WebGL's cold first picture on the desktop, s6: 15-16 s) is
 *  remembered as slow, when the page stayed visible throughout. */
export const SLOW_MS = 15000;
/** A record older than this is retried. */
export const RETRY_MS = 7 * 24 * 3600 * 1000;
export const RECORD_KEY = "knotmaze.gfWgpu";

export interface WgRecord {
  v: 1;
  build: string;
  browser: string;
  adapter: string;
  reason: string;
  at: number; // Date.now()
}

export interface StartInput {
  key: GfbKey;
  dflt: "gl" | "auto";
  hasGpu: boolean;
  record: WgRecord | null;
  build: string;
  browser: string;
  now: number; // Date.now()
}

export interface StartChoice {
  backend: Backend;
  why: string;
}

/** Whether a record still sends this load to WebGL: same build, same browser, and younger than RETRY_MS. */
export function recordHolds(r: WgRecord | null, build: string, browser: string, now: number): boolean {
  return !!r && r.build === build && r.browser === browser && now - r.at >= 0 && now - r.at < RETRY_MS;
}

/** 3.2: the backend gf's prestart makes, and why. */
export function decideStart(i: StartInput): StartChoice {
  const want = i.key ?? (i.dflt === "auto" ? "auto" : "gl");
  if (want === "gl") return { backend: "gl", why: i.key === "gl" ? "key gfb=gl" : "build default" };
  if (!i.hasGpu) return { backend: "gl", why: "no navigator.gpu" };
  if (want === "wgpu") return { backend: "wgpu", why: "key gfb=wgpu" };
  if (recordHolds(i.record, i.build, i.browser, i.now)) return { backend: "gl", why: `remembered: ${i.record!.reason}` };
  return { backend: "wgpu", why: i.record ? "auto (the record is for another build or browser, or old)" : "auto" };
}

/** What checkAdapter reads of an adapter. */
export interface AdapterFacts {
  fallback: boolean;
  features: readonly string[];
  maxUbo: number;
  windows: boolean;
  format: string; // navigator.gpu.getPreferredCanvasFormat()
}

/** K1805 s9d: the canvas formats gf's composites draw into: the spec's two preferred formats (Windows and macOS
 *  prefer bgra8unorm, Android rgba8unorm). Every target in the canvas's format (the composites, the ripple's one
 *  image) follows it; the backdrop's effect texture, the under-weave and pluck overlay textures stay rgba8unorm. */
export const WG_CANVAS_FORMATS: readonly string[] = ["bgra8unorm", "rgba8unorm"];

/** 3.2 steps 2-3: null when gf can run on the adapter, else why not. FXC is inferred (JavaScript cannot ask which
 *  compiler Dawn uses): on Windows Dawn exposes shader-f16 and subgroups on D3D12 only where it compiles with DXC.
 *  Confirmed in s8 (.claude/probes/K1805/s8/dxc8.mjs, the desktop's RDNA 2): Chrome with
 *  --disable-dawn-features=use_dxc drops shader-f16, subgroups, subgroup-size-control and atomic-vec2u-min-max (22
 *  features to 18), and nothing else changes (limits, format, fallback). */
export function checkAdapter(a: AdapterFacts | null, needUbo: number): string | null {
  if (!a) return "no WebGPU adapter";
  if (a.fallback) return "a fallback (software) adapter";
  if (a.windows && !a.features.includes("shader-f16") && !a.features.includes("subgroups")) {
    return "FXC: the adapter has neither shader-f16 nor subgroups";
  }
  if (a.maxUbo < needUbo) return `maxUniformBufferBindingSize ${a.maxUbo} < ${needUbo}`;
  // K1805 s9d: either preferred format (Android's is rgba8unorm); anything else is named
  if (!WG_CANVAS_FORMATS.includes(a.format)) return `canvas format ${a.format}: gf composites into ${WG_CANVAS_FORMATS.join(" or ")}`;
  return null;
}

/** `p`, or a rejection naming `what` after `ms` (K1833). A late value goes to `late` (a device is destroyed). */
export function withTimeout<T>(p: Promise<T>, ms: number, what: string, late?: (v: T) => void): Promise<T> {
  return new Promise<T>((res, rej) => {
    let done = false;
    const t = setTimeout(() => {
      done = true;
      rej(new Error(`${what} timed out after ${ms} ms`));
    }, ms);
    p.then(
      (v) => {
        if (done) { try { late?.(v); } catch { /* gone */ } return; }
        done = true; clearTimeout(t); res(v);
      },
      (e) => { if (done) return; done = true; clearTimeout(t); rej(e); },
    );
  });
}

// ---- the link keys ----

export function parseGfbKey(search: string): GfbKey {
  const v = new URLSearchParams(search).get("gfb");
  return v === "gl" || v === "wgpu" || v === "auto" ? v : null;
}

/** `gfw=<fault>`: noad (requestAdapter answers null, as Chrome does when it cannot make its WebGPU context provider),
 *  soft (a fallback adapter), fxc (no shader-f16, no subgroups), limit (a 16 KiB uniform limit), fmt (a canvas format
 *  gf does not composite into, rgba16float), hang / devhang (requestAdapter / requestDevice never answer), ctx (no
 *  canvas context), wgsl (a shader with an error), pipe (every pipeline rejected once its compile has ended: 3.3's late
 *  case). K1805 s9d: rgba is no failure: the canvas format forced to rgba8unorm (Android's), to check on the desktop
 *  that gf draws the same picture into it. */
export type WgFault = "noad" | "soft" | "fxc" | "limit" | "fmt" | "hang" | "devhang" | "ctx" | "wgsl" | "pipe" | "rgba";
const WG_FAULTS: readonly WgFault[] = ["noad", "soft", "fxc", "limit", "fmt", "hang", "devhang", "ctx", "wgsl", "pipe", "rgba"];

export function parseWgFault(search: string): WgFault | null {
  const v = new URLSearchParams(search).get("gfw");
  return v && (WG_FAULTS as readonly string[]).includes(v) ? (v as WgFault) : null;
}

/** The browser part of the record: its name and major version from the user agent. */
export function browserOf(ua: string): string {
  // the most specific name first: Edge and Samsung's UAs carry Chrome's too
  for (const name of ["Edg", "OPR", "SamsungBrowser", "Chrome", "Firefox"]) {
    const m = new RegExp(`${name}/(\\d+)`).exec(ua);
    if (m) return `${name}/${m[1]}`;
  }
  const s = /Version\/(\d+).*Safari/.exec(ua);
  return s ? `Safari/${s[1]}` : ua.slice(0, 40);
}

// ---- the record ----

export interface RecordStore {
  read(): string | null;
  write(v: string): void;
}

export function localRecordStore(): RecordStore | null {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    return { read: () => s.getItem(RECORD_KEY), write: (v) => s.setItem(RECORD_KEY, v) };
  } catch {
    return null;
  }
}

export function readRecord(store: RecordStore | null): WgRecord | null {
  try {
    const t = store?.read();
    if (!t) return null;
    const r = JSON.parse(t) as Partial<WgRecord>;
    if (r?.v !== 1 || typeof r.build !== "string" || typeof r.browser !== "string" || typeof r.reason !== "string" || typeof r.at !== "number") return null;
    return { v: 1, build: r.build, browser: r.browser, adapter: typeof r.adapter === "string" ? r.adapter : "", reason: r.reason, at: r.at };
  } catch {
    return null;
  }
}

export function writeRecord(store: RecordStore | null, r: WgRecord): void {
  try {
    store?.write(JSON.stringify(r));
  } catch {
    // no storage: nothing is remembered
  }
}

// ---- the page's state (main.ts gfStartBackend; gf_wgpu.ts, gf_app.ts) ----

type G = {
  __knotGfBackend?: string;
  __knotGfBackendWhy?: string;
  __knotGfBackendNote?: string;
  __knotGfWgFault?: WgFault | null;
  __knotGfWgDevice?: unknown;
  __knotGfWgRecord?: WgRecord | null;
  __knotGfWgRemembered?: WgRecord | null;
  __knotGfWgEarly?: unknown; // K1805 s11b: gfWgEarly's requests (GE)
};
const g = globalThis as G;
let boot = { build: "", browser: "", adapter: "", key: null as GfbKey, remembers: false, everHidden: false, slowChecked: false };

/** K1805 s9d: whether a load with this key reads the record, and so writes it (the default auto, or the key auto):
 *  the one rule both use. */
export function readsRecord(key: GfbKey, dflt: "gl" | "auto"): boolean {
  return key === "auto" || (key === null && dflt === "auto");
}

/** main.ts, once, before app.init and gfPrestart: decides, and sets the backend gf_status.ts gfBackend reads. */
export function gfStartBackend(search: string, build: string): StartChoice {
  const key = parseGfbKey(search);
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { gpu?: unknown }) : null;
  const browser = browserOf(nav?.userAgent ?? "");
  const store = localRecordStore();
  const remembers = readsRecord(key, BUILD_DEFAULT);
  const record = remembers ? readRecord(store) : null;
  const c = decideStart({ key, dflt: BUILD_DEFAULT, hasGpu: !!nav?.gpu, record, build, browser, now: Date.now() });
  boot = { build, browser, adapter: "", key, remembers, everHidden: false, slowChecked: false };
  g.__knotGfBackend = c.backend;
  g.__knotGfBackendWhy = c.why;
  g.__knotGfWgFault = parseWgFault(search);
  g.__knotGfWgRecord = record;
  g.__knotGfWgRemembered = null;
  // the status line's tail: only when a key or the default asked for WebGPU (no key today: the line is unchanged)
  g.__knotGfBackendNote = key === null && BUILD_DEFAULT === "gl" ? "" : noteOf(c.backend, c.why);
  if (typeof document !== "undefined") {
    boot.everHidden = document.hidden;
    document.addEventListener("visibilitychange", () => { if (document.hidden) boot.everHidden = true; });
  }
  // K1805 s11b: WebGPU's adapter and device now, if the loader's boot did not ask (gfWgEarly); a load that draws with
  // WebGL drops what the boot asked for
  if (c.backend === "wgpu") { if (g.__knotGfWgFault === null) startWgEarly(WG_EARLY_UBO); } else dropWgEarly();
  return c;
}

// ---- K1805 s11b: the early start ----

/** What the early start asked for: the adapter, and the device on it (null when the adapter fails checkAdapter or
 *  the request fails: openWgDevice then asks as before). */
interface WgEarly {
  need: number;
  adapter: Promise<GPUAdapter | null>;
  device: Promise<GPUDevice | null>;
}
type GE = { __knotGfWgEarly?: WgEarly | null };
/** gf_wgpu.ts's UBO_BYTES: the uniform limit the early device asks for (openWgDevice adopts it only at that need) */
export const WG_EARLY_UBO = 65536;

/** K1805 s11b: the loader's boot (src/loader/loader_boot.ts, ~13 ms into the load), with the query it loaded with.
 *  Asks for WebGPU's adapter and device at once when this load will draw with WebGPU: `gfb=wgpu`, or `gfb=auto` (or
 *  an auto default) with no record for this browser young enough to send it to WebGL (the boot cannot know the
 *  build: such a load waits for gfStartBackend, which asks then if it decides WebGPU). Never with a `gfw=` fault (its
 *  path is openWgDevice's own) or without navigator.gpu. Traced (s11b tr1): asked at main's prestart, the adapter
 *  came only after the boot's long task (0.49 s), the device at 0.51 s and the pass pipelines were issued at 0.53 s;
 *  each takes the driver 0.9-1.4 s whenever it starts. No key (BUILD_DEFAULT gl): nothing is asked. */
export function gfWgEarly(search: string): void {
  try {
    if ((globalThis as GE).__knotGfWgEarly !== undefined) return;
    if (parseWgFault(search) !== null) return;
    const key = parseGfbKey(search);
    const want = key ?? (BUILD_DEFAULT === "auto" ? "auto" : "gl");
    if (want === "gl") return;
    if (want === "auto") {
      const r = readRecord(localRecordStore());
      const now = Date.now();
      if (r && r.browser === browserOf(navigator.userAgent) && now - r.at >= 0 && now - r.at < RETRY_MS) return;
    }
    startWgEarly(WG_EARLY_UBO);
  } catch {
    // gfStartBackend asks again
  }
}

function startWgEarly(need: number): void {
  const ge = globalThis as GE;
  if (ge.__knotGfWgEarly !== undefined) return;
  const gpu = typeof navigator !== "undefined" ? (navigator as Navigator & { gpu?: GPU }).gpu : undefined;
  if (!gpu) return;
  const adapter = gpu.requestAdapter({ powerPreference: "high-performance" }).catch(() => null);
  const device = adapter.then((ad) => {
    if (!ad || checkAdapter(factsOf(ad, null).facts, need) !== null) return null;
    return ad.requestDevice({ requiredLimits: { maxUniformBufferBindingSize: need } }).catch(() => null);
  }).catch(() => null);
  ge.__knotGfWgEarly = { need, adapter, device };
}

/** openWgDevice: the early start's requests, once (null when there were none, or at another need). */
function takeWgEarly(need: number): WgEarly | null {
  const ge = globalThis as GE;
  const e = ge.__knotGfWgEarly ?? null;
  if (!e || e.need !== need) return null;
  ge.__knotGfWgEarly = null;
  return e;
}

/** A load that draws with WebGL: the early device, if one opens, goes. */
function dropWgEarly(): void {
  const ge = globalThis as GE;
  const e = ge.__knotGfWgEarly;
  if (!e) return;
  ge.__knotGfWgEarly = null;
  void e.device.then((d) => { try { d?.destroy(); } catch { /* gone */ } });
}

/** The status line's note: "WebGPU", or "WebGL (<why>)" with only the reason's first line, at most 120 characters (a
 *  WGSL parse error runs to a dozen lines; `__knotGfBackendWhy` keeps it whole). */
export function noteOf(b: Backend, why: string): string {
  if (b === "wgpu") return "WebGPU";
  const line = why.split("\n", 1)[0].trim();
  return `WebGL (${line.length > 120 ? `${line.slice(0, 119)}…` : line})`;
}

export function wgFault(): WgFault | null {
  return g.__knotGfWgFault ?? null;
}

/** gf_app.ts: WebGPU failed for good this load (before its first picture, or a second lost device): WebGL from here,
 *  and the record. */
export function gfWgFellBack(reason: string): void {
  const why = `WebGPU fell back: ${reason}`;
  g.__knotGfBackend = "gl";
  g.__knotGfBackendWhy = why;
  if (g.__knotGfBackendNote !== "") g.__knotGfBackendNote = noteOf("gl", why);
  remember(reason);
}

/** gf_app.ts, at WebGPU's first picture, with WebGPU's own time to it (ms from its GfWg's start): a slow one is
 *  remembered (3.2 step 4). K1805 s11c: never the time since navigation. A page whose navigation the GPU process held
 *  (a closed tab's cold WebGL compiles still running: 20-86 s on the desktop) started WebGPU 65 s in and drew 4.7 s
 *  later, and the record blamed WebGPU for 69.8 s and sent the next 7 days of loads to WebGL. */
export function gfWgPictured(ms: number): void {
  if (boot.slowChecked) return;
  boot.slowChecked = true;
  if (ms > SLOW_MS && !boot.everHidden && !(typeof document !== "undefined" && document.hidden)) {
    remember(`slow first picture (${(ms / 1000).toFixed(1)} s)`);
  }
}

/** The record, written only by a load that reads it (K1805 s9d); `__knotGfWgRemembered` (probes) is what this load
 *  wrote, null when it wrote nothing. */
function remember(reason: string): void {
  if (!boot.remembers) return;
  const r: WgRecord = { v: 1, build: boot.build, browser: boot.browser, adapter: boot.adapter, reason: reason.slice(0, 160), at: Date.now() };
  writeRecord(localRecordStore(), r);
  g.__knotGfWgRemembered = r;
}

/** The facts of a real adapter (the `gfw=` faults bend them). */
function factsOf(a: GPUAdapter, fault: WgFault | null): { facts: AdapterFacts; info: Record<string, unknown> } {
  const info = ((a as GPUAdapter & { info?: Record<string, unknown> }).info ?? {}) as Record<string, unknown>;
  const fallback = !!(info.isFallbackAdapter ?? (a as unknown as { isFallbackAdapter?: boolean }).isFallbackAdapter);
  const gpu = (navigator as Navigator & { gpu: GPU }).gpu;
  const facts: AdapterFacts = {
    fallback: fallback || fault === "soft",
    features: fault === "fxc" ? [] : [...a.features].sort(),
    maxUbo: fault === "limit" ? 16384 : a.limits.maxUniformBufferBindingSize,
    windows: /Windows/.test(navigator.userAgent),
    format: fault === "fmt" ? "rgba16float" : fault === "rgba" ? "rgba8unorm" : gpu.getPreferredCanvasFormat(),
  };
  return { facts, info };
}

export interface WgOpened {
  dev: GPUDevice;
  /** K1805 s9d: the canvas format the composites draw into (checkAdapter passed it; a context was configured on it) */
  format: GPUTextureFormat;
}

/** gf_wgpu.ts start(): the adapter (checked), the device and a canvas context that can be configured on it, each
 *  request under its timeout. `adapter` hears the adapter's description as soon as it answers (the probes' view). */
export async function openWgDevice(needUbo: number, adapter?: (d: Record<string, unknown>) => void): Promise<WgOpened> {
  const fault = wgFault();
  const gpu = (navigator as Navigator & { gpu?: GPU }).gpu;
  if (!gpu) throw new Error("WebGPU is absent (no navigator.gpu)");
  const never = <T>(): Promise<T> => new Promise<T>(() => {});
  // K1805 s11b: the loader's boot (or gfStartBackend) may have asked already (gfWgEarly); a fault asks here
  const early = fault === null ? takeWgEarly(needUbo) : null;
  const ad0 = await withTimeout(fault === "hang" ? never<GPUAdapter | null>() : early ? early.adapter : gpu.requestAdapter({ powerPreference: "high-performance" }), ADAPTER_TIMEOUT_MS, "requestAdapter");
  const ad = fault === "noad" ? null : ad0;
  let facts: AdapterFacts | null = null;
  if (ad) {
    const f = factsOf(ad, fault);
    facts = f.facts;
    const d = { vendor: f.info.vendor, architecture: f.info.architecture, device: f.info.device, description: f.info.description, fallback: facts.fallback, features: facts.features, maxUbo: facts.maxUbo, format: facts.format };
    boot.adapter = [f.info.vendor, f.info.architecture, f.info.description].filter((x) => typeof x === "string" && x).join(" ").slice(0, 120);
    adapter?.(d);
  }
  const no = checkAdapter(facts, needUbo);
  if (no) throw new Error(no);
  const ask = (): Promise<GPUDevice> => ad!.requestDevice({ requiredLimits: { maxUniformBufferBindingSize: needUbo } });
  const req = fault === "devhang" ? never<GPUDevice>() : early ? early.device.then((d) => d ?? ask()) : ask();
  const dev = await withTimeout(req, DEVICE_TIMEOUT_MS, "requestDevice", (d) => d.destroy());
  try {
    // the context, made and configured on a small canvas of its own now, not at the first composite seconds later
    const cx = fault === "ctx" ? null : document.createElement("canvas").getContext("webgpu");
    if (!cx) throw new Error("no webgpu canvas context");
    cx.configure({ device: dev, format: facts!.format as GPUTextureFormat, alphaMode: "premultiplied" });
    cx.unconfigure();
  } catch (e) {
    dev.destroy();
    throw e;
  }
  if (fault === "wgsl") {
    const make = dev.createShaderModule.bind(dev);
    let n = 0;
    dev.createShaderModule = (d: GPUShaderModuleDescriptor) => make(n++ === 1 ? { ...d, code: `${d.code}\nfn gfw_broken( {` } : d);
  } else if (fault === "pipe") {
    const make = dev.createRenderPipelineAsync.bind(dev);
    dev.createRenderPipelineAsync = (d: GPURenderPipelineDescriptor) =>
      make(d).then(() => { throw new Error("forced pipeline error (gfw=pipe)"); });
  }
  trackPipelines(dev);
  g.__knotGfWgDevice = dev; // probes only (device.destroy(), a failing pipeline): the app drops a device by its owner
  return { dev, format: facts!.format as GPUTextureFormat };
}

/** The pipelines each device still compiles (createRenderPipelineAsync's promises, until they settle). */
const inFlight = new WeakMap<GPUDevice, Set<Promise<unknown>>>();

export function trackPipelines(dev: GPUDevice): void {
  const set = new Set<Promise<unknown>>();
  inFlight.set(dev, set);
  const make = dev.createRenderPipelineAsync.bind(dev);
  dev.createRenderPipelineAsync = (d: GPURenderPipelineDescriptor) => {
    const p = make(d);
    const t: Promise<unknown> = p.then(() => undefined, () => undefined).finally(() => set.delete(t));
    set.add(t);
    return p;
  };
}

/** The longest a failed device waits for its pipelines before it is destroyed anyway. */
export const DROP_WAIT_MS = 60000;
const dropping = new WeakSet<GPUDevice>();

/** gf_wgpu.ts, when a GfWg fails or is disposed (or its device opens after that): its own device goes. K1805 s9d: the
 *  owner passes it (s8 read a global holding the last device opened, which a second GfWg replaces). Destroyed once
 *  the pipelines it still compiles have settled: a destroy() while Dawn compiles holds the GPU process's main thread
 *  until they end (measured in s8: gfw=pipe's WebGL picture came 4 s later), the WebGPU form of K1738's
 *  compile-worker stall. */
export function dropDevice(d: GPUDevice | null | undefined): void {
  if (!d || dropping.has(d)) return; // a failure, then the dispose: one drop
  dropping.add(d);
  if (g.__knotGfWgDevice === d) g.__knotGfWgDevice = null;
  const end = (): void => {
    try {
      d.destroy();
    } catch {
      // gone
    }
  };
  const set = inFlight.get(d);
  if (!set || set.size === 0) {
    end();
    return;
  }
  let done = false;
  const once = (): void => { if (!done) { done = true; end(); } };
  void Promise.allSettled([...set]).then(once);
  setTimeout(once, DROP_WAIT_MS);
}
