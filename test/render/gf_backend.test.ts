// K1805 s8: gf's backend decision (src/render/gpu_field/gf_backend.ts): the start table, the adapter's checks, the
// timeouts (K1833), the link keys and the remembered outcome. K1805 s9d: either canvas format, who writes the
// record, and the owner's device drop.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ADAPTER_TIMEOUT_MS,
  BUILD_DEFAULT,
  DROP_WAIT_MS,
  RECORD_KEY,
  RETRY_MS,
  SLOW_MS,
  WG_CANVAS_FORMATS,
  browserOf,
  checkAdapter,
  decideStart,
  dropDevice,
  gfStartBackend,
  gfWgEarly,
  gfWgPictured,
  noteOf,
  parseGfbKey,
  parseWgFault,
  readRecord,
  readsRecord,
  recordHolds,
  trackPipelines,
  withTimeout,
  writeRecord,
  type AdapterFacts,
  type RecordStore,
  type StartInput,
  type WgRecord,
} from "../../src/render/gpu_field/gf_backend";
import { withBackendNote } from "../../src/render/gpu_field/gf_status";

const NOW = 1_800_000_000_000;
const rec = (o: Partial<WgRecord> = {}): WgRecord => ({
  v: 1, build: "abc1234", browser: "Chrome/158", adapter: "nvidia", reason: "no WebGPU adapter", at: NOW - 1000, ...o,
});
const input = (o: Partial<StartInput> = {}): StartInput => ({
  key: null, dflt: "gl", hasGpu: true, record: null, build: "abc1234", browser: "Chrome/158", now: NOW, ...o,
});

describe("decideStart: which backend gf's prestart makes", () => {
  it("is WebGL without a key while the build's default is gl (the default does not change in s8)", () => {
    expect(BUILD_DEFAULT).toBe("gl");
    expect(decideStart(input())).toEqual({ backend: "gl", why: "build default" });
    // a record is not even consulted
    expect(decideStart(input({ record: rec({ at: NOW }) }))).toEqual({ backend: "gl", why: "build default" });
  });

  it("follows gfb=gl and gfb=wgpu", () => {
    expect(decideStart(input({ key: "gl" }))).toEqual({ backend: "gl", why: "key gfb=gl" });
    expect(decideStart(input({ key: "wgpu" }))).toEqual({ backend: "wgpu", why: "key gfb=wgpu" });
  });

  it("gfb=wgpu ignores the record", () => {
    expect(decideStart(input({ key: "wgpu", record: rec() })).backend).toBe("wgpu");
  });

  it("is WebGL without navigator.gpu, whatever asked for WebGPU", () => {
    for (const key of ["wgpu", "auto"] as const) {
      expect(decideStart(input({ key, hasGpu: false }))).toEqual({ backend: "gl", why: "no navigator.gpu" });
    }
    expect(decideStart(input({ dflt: "auto", hasGpu: false }))).toEqual({ backend: "gl", why: "no navigator.gpu" });
  });

  it("auto: WebGPU unless a record for this build and browser holds", () => {
    expect(decideStart(input({ key: "auto" }))).toEqual({ backend: "wgpu", why: "auto" });
    expect(decideStart(input({ key: "auto", record: rec() }))).toEqual({ backend: "gl", why: "remembered: no WebGPU adapter" });
    for (const r of [rec({ build: "def5678" }), rec({ browser: "Chrome/159" }), rec({ at: NOW - RETRY_MS })]) {
      expect(decideStart(input({ key: "auto", record: r })).backend).toBe("wgpu");
    }
  });

  it("the default auto (s11) reads like the key", () => {
    expect(decideStart(input({ dflt: "auto" }))).toEqual({ backend: "wgpu", why: "auto" });
    expect(decideStart(input({ dflt: "auto", record: rec() })).backend).toBe("gl");
    expect(decideStart(input({ dflt: "auto", key: "gl" })).backend).toBe("gl");
  });
});

describe("readsRecord (K1805 s9d): the loads that read the record, the only ones that write it", () => {
  it("auto, by its key or by the default", () => {
    expect(readsRecord("auto", "gl")).toBe(true);
    expect(readsRecord("auto", "auto")).toBe(true);
    expect(readsRecord(null, "auto")).toBe(true);
  });
  it("not gfb=wgpu (it ignores the record), gfb=gl or no key under the gl default", () => {
    for (const dflt of ["gl", "auto"] as const) {
      expect(readsRecord("wgpu", dflt)).toBe(false);
      expect(readsRecord("gl", dflt)).toBe(false);
    }
    expect(readsRecord(null, "gl")).toBe(false);
  });
});

describe("recordHolds", () => {
  it("holds for the same build and browser until RETRY_MS", () => {
    expect(recordHolds(null, "abc1234", "Chrome/158", NOW)).toBe(false);
    expect(recordHolds(rec({ at: NOW }), "abc1234", "Chrome/158", NOW)).toBe(true);
    expect(recordHolds(rec({ at: NOW - RETRY_MS + 1 }), "abc1234", "Chrome/158", NOW)).toBe(true);
    expect(recordHolds(rec({ at: NOW - RETRY_MS }), "abc1234", "Chrome/158", NOW)).toBe(false);
    expect(recordHolds(rec(), "abc1234+", "Chrome/158", NOW)).toBe(false);
    expect(recordHolds(rec(), "abc1234", "Edg/158", NOW)).toBe(false);
  });

  it("does not hold a record from the future (a clock set back)", () => {
    expect(recordHolds(rec({ at: NOW + 60_000 }), "abc1234", "Chrome/158", NOW)).toBe(false);
  });
});

describe("checkAdapter: 3.2's adapter checks", () => {
  const ok: AdapterFacts = { fallback: false, features: ["shader-f16", "subgroups"], maxUbo: 65536, windows: true, format: "bgra8unorm" };
  it("passes the desktop's adapter", () => {
    expect(checkAdapter(ok, 65536)).toBeNull();
  });
  it("refuses no adapter, a fallback adapter, FXC, a small limit and another canvas format", () => {
    expect(checkAdapter(null, 65536)).toBe("no WebGPU adapter");
    expect(checkAdapter({ ...ok, fallback: true }, 65536)).toMatch(/fallback/);
    expect(checkAdapter({ ...ok, features: [] }, 65536)).toMatch(/^FXC/);
    expect(checkAdapter({ ...ok, maxUbo: 16384 }, 65536)).toBe("maxUniformBufferBindingSize 16384 < 65536");
    expect(checkAdapter({ ...ok, format: "rgba16float" }, 65536)).toBe("canvas format rgba16float: gf composites into bgra8unorm or rgba8unorm");
  });
  it("takes Android's rgba8unorm canvas as the desktop's bgra8unorm (K1805 s9d)", () => {
    expect(WG_CANVAS_FORMATS).toEqual(["bgra8unorm", "rgba8unorm"]);
    expect(checkAdapter({ ...ok, format: "rgba8unorm" }, 65536)).toBeNull();
    // a phone: no Windows, no DXC features, the core default limit
    expect(checkAdapter({ fallback: false, features: [], maxUbo: 65536, windows: false, format: "rgba8unorm" }, 65536)).toBeNull();
  });
  it("reads either DXC feature as DXC on Windows, and does not ask off Windows", () => {
    expect(checkAdapter({ ...ok, features: ["subgroups"] }, 65536)).toBeNull();
    expect(checkAdapter({ ...ok, features: ["shader-f16"] }, 65536)).toBeNull();
    expect(checkAdapter({ ...ok, features: [], windows: false }, 65536)).toBeNull();
  });
  it("checks in order: the first refusal is the reason", () => {
    expect(checkAdapter({ fallback: true, features: [], maxUbo: 1, windows: true, format: "rgba8unorm" }, 65536)).toMatch(/fallback/);
  });
});

describe("withTimeout (K1833)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("passes a prompt answer through", async () => {
    await expect(withTimeout(Promise.resolve(7), 50, "x")).resolves.toBe(7);
    await expect(withTimeout(Promise.reject(new Error("no")), 50, "x")).rejects.toThrow("no");
  });

  it("rejects a request that never answers, and hands a late answer to `late`", async () => {
    vi.useFakeTimers();
    let answer: (v: string) => void = () => {};
    const slow = new Promise<string>((r) => { answer = r; });
    const late = vi.fn();
    const p = withTimeout(slow, ADAPTER_TIMEOUT_MS, "requestAdapter", late);
    const caught = p.catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(ADAPTER_TIMEOUT_MS - 1);
    expect(late).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await caught).toBe(`requestAdapter timed out after ${ADAPTER_TIMEOUT_MS} ms`);
    answer("device");
    await vi.advanceTimersByTimeAsync(0);
    expect(late).toHaveBeenCalledWith("device");
  });
});

describe("the link keys", () => {
  it("gfb", () => {
    expect(parseGfbKey("?4.FGH1HtvQeDjm6e4BII&gfb=wgpu")).toBe("wgpu");
    expect(parseGfbKey("?daily=1&gfb=gl")).toBe("gl");
    expect(parseGfbKey("?gfb=auto")).toBe("auto");
    expect(parseGfbKey("?gfb=webgpu")).toBeNull();
    expect(parseGfbKey("")).toBeNull();
  });
  it("gfw (the forced WebGPU failures, and s9d's rgba8unorm canvas)", () => {
    for (const f of ["noad", "soft", "fxc", "limit", "fmt", "hang", "devhang", "ctx", "wgsl", "pipe", "rgba"]) {
      expect(parseWgFault(`?1&gfb=wgpu&gfw=${f}`)).toBe(f);
    }
    expect(parseWgFault("?1&gfw=compile")).toBeNull();
    expect(parseWgFault("?1")).toBeNull();
  });
});

describe("browserOf", () => {
  it("names the browser and its major version", () => {
    const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.7000.12 Safari/537.36";
    expect(browserOf(chrome)).toBe("Chrome/158");
    expect(browserOf(`${chrome} Edg/158.0.3000.1`)).toBe("Edg/158");
    expect(browserOf("Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/150.0 Mobile Safari/537.36")).toBe("SamsungBrowser/29");
    expect(browserOf("Mozilla/5.0 (Windows NT 10.0; rv:150.0) Gecko/20100101 Firefox/150.0")).toBe("Firefox/150");
    expect(browserOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15")).toBe("Safari/26");
  });
});

describe("the record", () => {
  const mem = (v: string | null = null): RecordStore & { v: string | null } => {
    const s = { v, read: () => s.v, write: (x: string) => { s.v = x; } };
    return s;
  };
  it("round-trips", () => {
    const s = mem();
    writeRecord(s, rec());
    expect(readRecord(s)).toEqual(rec());
  });
  it("reads nothing from no storage, nothing stored, junk or another version", () => {
    expect(readRecord(null)).toBeNull();
    expect(readRecord(mem())).toBeNull();
    expect(readRecord(mem("{"))).toBeNull();
    expect(readRecord(mem(JSON.stringify({ ...rec(), v: 2 })))).toBeNull();
    expect(readRecord(mem(JSON.stringify({ ...rec(), at: "yesterday" })))).toBeNull();
  });
  it("survives storage that throws", () => {
    const bad: RecordStore = { read: () => { throw new Error("denied"); }, write: () => { throw new Error("quota"); } };
    expect(readRecord(bad)).toBeNull();
    expect(() => writeRecord(bad, rec())).not.toThrow();
  });
  it("has its own key", () => {
    expect(RECORD_KEY).toBe("knotmaze.gfWgpu");
  });
});

describe("dropDevice: a failed device goes once its pipelines settle", () => {
  type G = { __knotGfWgDevice?: unknown };
  afterEach(() => {
    vi.useRealTimers();
    (globalThis as G).__knotGfWgDevice = undefined;
  });
  const fake = () => {
    let settle: () => void = () => {};
    const dev = {
      destroy: vi.fn(),
      createRenderPipelineAsync: vi.fn(() => new Promise<unknown>((r) => { settle = () => r({}); })),
    };
    return { dev, settle: () => settle() };
  };

  it("destroys at once when nothing compiles", () => {
    const f = fake();
    trackPipelines(f.dev as unknown as GPUDevice);
    (globalThis as G).__knotGfWgDevice = f.dev;
    dropDevice(f.dev as unknown as GPUDevice);
    expect(f.dev.destroy).toHaveBeenCalledTimes(1);
    expect((globalThis as G).__knotGfWgDevice).toBeNull();
  });

  it("drops the device its owner names, not the last one opened (K1805 s9d)", () => {
    const old = fake();
    const now = fake();
    trackPipelines(old.dev as unknown as GPUDevice);
    trackPipelines(now.dev as unknown as GPUDevice);
    (globalThis as G).__knotGfWgDevice = now.dev; // the probes' global holds the newer device
    dropDevice(old.dev as unknown as GPUDevice);
    expect(old.dev.destroy).toHaveBeenCalledTimes(1);
    expect(now.dev.destroy).not.toHaveBeenCalled();
    expect((globalThis as G).__knotGfWgDevice).toBe(now.dev);
  });

  it("drops a device once, however often it is named (a failure, then the dispose)", () => {
    const f = fake();
    trackPipelines(f.dev as unknown as GPUDevice);
    dropDevice(f.dev as unknown as GPUDevice);
    dropDevice(f.dev as unknown as GPUDevice);
    expect(f.dev.destroy).toHaveBeenCalledTimes(1);
    expect(() => dropDevice(null)).not.toThrow();
  });

  it("waits for a pipeline in flight, then destroys once", async () => {
    const f = fake();
    trackPipelines(f.dev as unknown as GPUDevice);
    void (f.dev as unknown as GPUDevice).createRenderPipelineAsync({} as GPURenderPipelineDescriptor);
    dropDevice(f.dev as unknown as GPUDevice);
    await Promise.resolve();
    expect(f.dev.destroy).not.toHaveBeenCalled();
    f.settle();
    await new Promise((r) => setTimeout(r, 0));
    expect(f.dev.destroy).toHaveBeenCalledTimes(1);
  });

  it("destroys after DROP_WAIT_MS if a pipeline never settles", async () => {
    vi.useFakeTimers();
    const f = fake();
    trackPipelines(f.dev as unknown as GPUDevice);
    void (f.dev as unknown as GPUDevice).createRenderPipelineAsync({} as GPURenderPipelineDescriptor);
    dropDevice(f.dev as unknown as GPUDevice);
    await vi.advanceTimersByTimeAsync(DROP_WAIT_MS - 1);
    expect(f.dev.destroy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(f.dev.destroy).toHaveBeenCalledTimes(1);
    f.settle();
    await vi.advanceTimersByTimeAsync(0);
    expect(f.dev.destroy).toHaveBeenCalledTimes(1);
  });
});

describe("K1805 s11b: the early start (the loader's boot asks for WebGPU's adapter and device)", () => {
  const ge = globalThis as { __knotGfWgEarly?: unknown };
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/158.0.0.0 Safari/537.36";
  const fake = (o: { records?: string | null; features?: string[] } = {}) => {
    const dev = { destroy: vi.fn() };
    const ad = {
      info: {}, features: new Set(o.features ?? ["shader-f16"]), limits: { maxUniformBufferBindingSize: 65536 },
      requestDevice: vi.fn(async () => dev),
    };
    const gpu = { requestAdapter: vi.fn(async () => ad), getPreferredCanvasFormat: () => "bgra8unorm" };
    vi.stubGlobal("navigator", { userAgent: UA, gpu });
    const items = new Map<string, string>();
    if (o.records) items.set(RECORD_KEY, o.records);
    vi.stubGlobal("localStorage", { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => items.set(k, v) });
    return { gpu, ad, dev };
  };
  afterEach(() => { vi.unstubAllGlobals(); delete ge.__knotGfWgEarly; });

  it("asks nothing without a key (the build's default is gl), under gfb=gl, or with a gfw= fault", () => {
    for (const q of ["", "?4.FGH1HtvQeDjm6e4BII", "?daily=1", "?1&tlk=border&gfb=gl", "?1&gfb=wgpu&gfw=soft", "?1&gfb=auto&gfw=hang"]) {
      const f = fake();
      gfWgEarly(q);
      expect(f.gpu.requestAdapter).not.toHaveBeenCalled();
      expect(ge.__knotGfWgEarly).toBeUndefined();
      vi.unstubAllGlobals();
    }
  });
  it("asks for the adapter, then the device at gf's uniform need, under gfb=wgpu and gfb=auto with no record", async () => {
    for (const q of ["?1&gfb=wgpu", "?1&gfb=auto"]) {
      const f = fake();
      gfWgEarly(q);
      gfWgEarly(q); // once
      expect(f.gpu.requestAdapter).toHaveBeenCalledTimes(1);
      await (ge.__knotGfWgEarly as { device: Promise<unknown> }).device;
      expect(f.ad.requestDevice).toHaveBeenCalledTimes(1);
      expect(f.ad.requestDevice).toHaveBeenCalledWith({ requiredLimits: { maxUniformBufferBindingSize: 65536 } });
      delete ge.__knotGfWgEarly;
      vi.unstubAllGlobals();
    }
  });
  it("auto: nothing while a record for this browser is young enough to send the load to WebGL", () => {
    const r = JSON.stringify(rec({ browser: "Chrome/158", at: Date.now() - 1000 }));
    const f = fake({ records: r });
    gfWgEarly("?1&gfb=auto");
    expect(f.gpu.requestAdapter).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    const old = JSON.stringify(rec({ browser: "Chrome/158", at: Date.now() - RETRY_MS - 1 }));
    const g2 = fake({ records: old });
    gfWgEarly("?1&gfb=auto");
    expect(g2.gpu.requestAdapter).toHaveBeenCalledTimes(1);
  });
  it("asks for no device on an adapter checkAdapter refuses", async () => {
    const f = fake({ features: [] }); // Windows, neither shader-f16 nor subgroups: FXC
    gfWgEarly("?1&gfb=wgpu");
    expect(await (ge.__knotGfWgEarly as { device: Promise<unknown> }).device).toBeNull();
    expect(f.ad.requestDevice).not.toHaveBeenCalled();
  });
  it("gfStartBackend: a load that draws with WebGL destroys the early device; a WebGPU load without one asks", async () => {
    const r = JSON.stringify(rec({ browser: "Chrome/158", build: "zzz9999", at: Date.now() - 1000 }));
    const f = fake({ records: r });
    gfWgEarly("?1&gfb=auto"); // the boot cannot know the build: the record holds for this browser, so it waits
    expect(f.gpu.requestAdapter).not.toHaveBeenCalled();
    expect(gfStartBackend("?1&gfb=auto", "abc1234").backend).toBe("wgpu"); // another build: WebGPU, asked now
    expect(f.gpu.requestAdapter).toHaveBeenCalledTimes(1);
    delete ge.__knotGfWgEarly;
    vi.unstubAllGlobals();
    const g2 = fake();
    gfWgEarly("?1&gfb=auto");
    const early = ge.__knotGfWgEarly as { device: Promise<unknown> };
    // (decideStart sends this load to WebGL only through a record; here a gfb=gl start after the boot asked)
    expect(gfStartBackend("?1&gfb=gl", "abc1234").backend).toBe("gl");
    await early.device;
    await Promise.resolve();
    expect(g2.dev.destroy).toHaveBeenCalledTimes(1);
    expect(ge.__knotGfWgEarly).toBeNull();
  });
  it("K1805 s11c: a slow first picture is WebGPU's own time (gf_app passes it from its GfWg's start), once a load", () => {
    const gr = globalThis as { __knotGfWgRemembered?: WgRecord | null };
    fake();
    gfStartBackend("?1&gfb=auto", "abc1234");
    gfWgPictured(4700); // s11c rev_au: WebGPU started 65.0 s into a held navigation and drew 4.7 s later
    expect(gr.__knotGfWgRemembered).toBeNull();
    gfWgPictured(SLOW_MS + 1); // checked once a load
    expect(gr.__knotGfWgRemembered).toBeNull();
    gfStartBackend("?1&gfb=auto", "abc1234");
    gfWgPictured(SLOW_MS + 1);
    expect(gr.__knotGfWgRemembered?.reason).toBe("slow first picture (15.0 s)");
    expect(JSON.parse(localStorage.getItem(RECORD_KEY) ?? "{}").reason).toBe("slow first picture (15.0 s)");
    delete gr.__knotGfWgRemembered;
  });
});

describe("the status line's note", () => {
  it("adds the backend after the line, and nothing without a key", () => {
    expect(withBackendNote("New renderer: on", "")).toBe("New renderer: on");
    expect(withBackendNote("New renderer: on", "WebGPU")).toBe("New renderer: on · WebGPU");
    expect(withBackendNote("New renderer: compiling, 3 s", "WebGL (WebGPU fell back: no WebGPU adapter)")).toBe(
      "New renderer: compiling, 3 s · WebGL (WebGPU fell back: no WebGPU adapter)"
    );
    expect(withBackendNote("", "WebGPU")).toBe("");
  });
  it("keeps the reason's first line, at most 120 characters", () => {
    expect(noteOf("wgpu", "key gfb=wgpu")).toBe("WebGPU");
    expect(noteOf("gl", "WebGPU fell back: no WebGPU adapter")).toBe("WebGL (WebGPU fell back: no WebGPU adapter)");
    expect(noteOf("gl", "WebGPU fell back: uncaptured error: Error while parsing WGSL: :358:16 error\nfn gfw_broken( {\n  ^")).toBe(
      "WebGL (WebGPU fell back: uncaptured error: Error while parsing WGSL: :358:16 error)"
    );
    const n = noteOf("gl", "x".repeat(300));
    expect(n).toBe(`WebGL (${"x".repeat(119)}…)`);
  });
});
