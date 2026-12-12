// K1805 s2: gf's passes through WebGPU, behind the link key `gfb=wgpu` (gf_status.ts gfBackend); off by default, and
// without the key nothing here runs. The pass (gf_pass.ts) keeps building and uploading its tables as before and
// mirrors each upload here (GfPass.wgUp); its full programs' GLSL (the same text the WebGL path links) is ported to
// GLSL 450 and translated to WGSL by naga in workers (gf_wgpu_worker.ts), then made pipelines with
// createRenderPipelineAsync. The composite draws into a canvas of its own, stacked over Pixi's (the body's first
// child: every positioned element, the loader and the chrome, stays over it; Pixi's canvas, unpositioned, under it).
// Any failure before or after the first frame calls `onFail` once (gf_app.ts: a console warning, then WebGL).
import { COMP_FS, packComp, type GfLookComp, type GfWgHook, type GfWgStep } from "./gf_pass";
import { LOOK_COMP_FS } from "./gf_look";
import { wgLaneKind, wgLanes, type WgLayout } from "./gf_wgpu_port";

const VS = "@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {\n"
  + "  return vec4<f32>(select(-1.0, 3.0, i == 1u), select(-1.0, 3.0, i == 2u), 0.0, 1.0);\n}\n";
const MAX_WORKERS = 4;
const UBO_BYTES = 65536;

interface WgProg {
  layout: WgLayout;
  pipe: GPURenderPipeline;
  bgl: GPUBindGroupLayout;
  loose: GPUBuffer;
  ab: ArrayBuffer;
  f: Float32Array;
  i: Int32Array;
  u: Uint32Array;
}
interface WgJob { kind: string; at: number; tMs: number; tAt: number; readyAt: number; prog: WgProg | null }
type TxMsg = { id: number; wgsl?: string; layout?: WgLayout; ms?: number; error?: string };

/** The probes' view (globalThis.__knotGfWg): the timeline (performance.now() ms) and the adapter. */
export interface GfWgStats {
  startAt: number;
  adapterAt: number;
  deviceAt: number;
  adapter: Record<string, unknown> | null;
  jobs: { kind: string; at: number; translateMs: number; translatedAt: number; readyAt: number }[];
  firstDrawAt: number;
  firstCompAt: number;
  draws: number;
  comps: number;
  fail: string | null;
}

export class GfWg implements GfWgHook {
  readonly stats: GfWgStats = { startAt: performance.now(), adapterAt: -1, deviceAt: -1, adapter: null, jobs: [], firstDrawAt: -1, firstCompAt: -1, draws: 0, comps: 0, fail: null };
  /** told once, on the first failure (nothing here draws after it) */
  onFail: ((why: string) => void) | null = null;
  /** told when a pipeline becomes ready (gf_app: a frame) */
  onReady: (() => void) | null = null;
  private dead = false;
  private dev: GPUDevice | null = null;
  private devP: Promise<GPUDevice>;
  private vsMod: GPUShaderModule | null = null;
  private jobs = new Map<string, WgJob>();
  private inflight = 0;
  private workers: { w: Worker; n: number }[] = [];
  private txId = 0;
  private txWait = new Map<number, (m: TxMsg) => void>();
  private texs = new Map<string, GPUTexture>();
  private pendTex = new Map<string, { fmt: GPUTextureFormat; w: number; h: number; data: Float32Array }>();
  private uboBuf: GPUBuffer | null = null;
  private pendUbo: { data: Float32Array; bytes: number; size: number } | null = null;
  private dummyF: GPUTexture | null = null;
  private dummyU: GPUTexture | null = null;
  private smp: GPUSampler | null = null;
  private tg: { cj: GPUTexture; half: GPUTexture; out: GPUTexture; w: number; h: number } | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private cx: GPUCanvasContext | null = null;
  private fmt: GPUTextureFormat = "bgra8unorm";
  private readonly compSrc = packComp(COMP_FS);
  private readonly lcompSrc = packComp(LOOK_COMP_FS);

  constructor() {
    (globalThis as { __knotGfWg?: GfWgStats }).__knotGfWg = this.stats;
    this.devP = this.start();
    this.devP.then(() => {
      for (const [slot, t] of this.pendTex) this.upTex(slot, t.fmt, t.w, t.h, t.data);
      this.pendTex.clear();
      if (this.pendUbo) { this.ubo(this.pendUbo.data, this.pendUbo.bytes, this.pendUbo.size); this.pendUbo = null; }
    }, (e) => this.fail(e instanceof Error ? e.message : String(e)));
    this.want(this.compSrc, "comp");
    this.want(this.lcompSrc, "lcomp");
  }

  private async start(): Promise<GPUDevice> {
    const gpu = (navigator as Navigator & { gpu?: GPU }).gpu;
    if (!gpu) throw new Error("WebGPU is absent (no navigator.gpu)");
    const adapter = await gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) throw new Error("no WebGPU adapter");
    this.stats.adapterAt = performance.now();
    const info = (adapter as GPUAdapter & { info?: Record<string, unknown> }).info ?? {};
    const fallbackAd = !!(info.isFallbackAdapter ?? (adapter as unknown as { isFallbackAdapter?: boolean }).isFallbackAdapter);
    const features = [...adapter.features].sort();
    this.stats.adapter = { vendor: info.vendor, architecture: info.architecture, device: info.device, description: info.description, fallback: fallbackAd, features };
    console.info("K1805 gf wgpu: adapter", JSON.stringify(this.stats.adapter));
    if (fallbackAd) throw new Error("a fallback (software) adapter");
    // Inferred, not checked against Dawn's source: Chrome exposes subgroups on D3D12 only where its shaders compile with
    // DXC (SM 6.0 wave ops); an adapter without them would compile gf's WGSL with FXC (the spike's 11 s class of cost)
    if (/Windows/.test(navigator.userAgent) && !adapter.features.has("subgroups")) throw new Error("the adapter lacks subgroups: its D3D12 shaders would compile with FXC (inferred)");
    const lim = adapter.limits.maxUniformBufferBindingSize;
    if (lim < UBO_BYTES) throw new Error(`maxUniformBufferBindingSize ${lim} < ${UBO_BYTES}`);
    const dev = await adapter.requestDevice({ requiredLimits: { maxUniformBufferBindingSize: UBO_BYTES } });
    this.stats.deviceAt = performance.now();
    dev.lost.then((l) => this.fail(`device lost (${l.reason}: ${l.message})`));
    dev.addEventListener("uncapturederror", (e) => this.fail(`uncaptured error: ${(e as GPUUncapturedErrorEvent).error.message}`));
    this.vsMod = dev.createShaderModule({ code: VS });
    this.smp = dev.createSampler({ magFilter: "nearest", minFilter: "nearest" });
    const dummy = (format: GPUTextureFormat): GPUTexture => dev.createTexture({ size: [1, 1], format, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
    this.dummyF = dummy("rgba32float");
    this.dummyU = dummy("rgba32uint");
    this.dev = dev;
    return dev;
  }

  private fail(why: string): void {
    if (this.dead) return;
    this.dead = true;
    this.stats.fail = why;
    for (const { w } of this.workers) w.terminate();
    this.workers = [];
    this.canvas?.remove();
    this.canvas = null;
    const f = this.onFail;
    this.onFail = null;
    f?.(why);
  }

  get failed(): boolean { return this.dead; }

  /** Ends the backend for good (no onFail call). */
  dispose(): void {
    if (this.dead) return;
    this.onFail = null;
    this.fail("disposed");
    try { this.dev?.destroy(); } catch { /* gone */ }
  }

  // ---- translation (workers) and pipelines ----

  private translate(src: string): Promise<TxMsg> {
    if (!this.workers.length || (this.workers.every((x) => x.n > 0) && this.workers.length < MAX_WORKERS)) {
      const w = new Worker(new URL("./gf_wgpu_worker.ts", import.meta.url), { type: "module", name: "knot-gf-wgsl" });
      const rec = { w, n: 0 };
      w.onmessage = (e: MessageEvent<TxMsg>) => { rec.n--; const r = this.txWait.get(e.data.id); this.txWait.delete(e.data.id); r?.(e.data); };
      w.onerror = (e) => this.fail(`translator worker: ${e.message || "error"}`);
      this.workers.push(rec);
    }
    const rec = this.workers.reduce((a, b) => (b.n < a.n ? b : a));
    const id = ++this.txId;
    rec.n++;
    return new Promise((res) => { this.txWait.set(id, res); rec.w.postMessage({ id, src }); });
  }

  want(src: string, kind = "pass"): void {
    if (this.dead || this.jobs.has(src)) return;
    const job: WgJob = { kind, at: performance.now(), tMs: -1, tAt: -1, readyAt: -1, prog: null };
    this.jobs.set(src, job);
    this.inflight++;
    const comp = kind !== "pass";
    void (async () => {
      const r = await this.translate(src);
      if (r.error || !r.wgsl || !r.layout) throw new Error(`translate (${kind}): ${r.error ?? "no output"}`);
      job.tMs = r.ms ?? -1; job.tAt = performance.now();
      const dev = await this.devP;
      if (this.dead) return;
      const L = r.layout;
      const entries: GPUBindGroupLayoutEntry[] = [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }];
      if (L.ubo) entries.push({ binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } });
      for (const t of L.tex) entries.push({ binding: t.binding, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: t.u ? "uint" : "unfilterable-float" } });
      entries.push({ binding: L.smpBinding, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "non-filtering" } });
      const bgl = dev.createBindGroupLayout({ entries });
      const module = dev.createShaderModule({ code: r.wgsl });
      let pipe: GPURenderPipeline;
      try {
        pipe = await dev.createRenderPipelineAsync({
          layout: dev.createPipelineLayout({ bindGroupLayouts: [bgl] }),
          vertex: { module: this.vsMod!, entryPoint: "vs" },
          fragment: { module, entryPoint: "main", targets: [{ format: comp ? this.fmt : "rgba32uint" }] },
          primitive: { topology: "triangle-list" },
        });
      } catch (e) {
        const info = await module.getCompilationInfo().catch(() => null);
        const m = info?.messages.find((x) => x.type === "error");
        throw new Error(`pipeline (${kind}): ${e instanceof Error ? e.message : String(e)}${m ? ` [${m.lineNum}:${m.linePos} ${m.message}]` : ""}`);
      }
      const ab = new ArrayBuffer(L.size);
      job.prog = { layout: L, pipe, bgl, loose: dev.createBuffer({ size: L.size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), ab, f: new Float32Array(ab), i: new Int32Array(ab), u: new Uint32Array(ab) };
      job.readyAt = performance.now();
      this.stats.jobs.push({ kind, at: job.at, translateMs: job.tMs, translatedAt: job.tAt, readyAt: job.readyAt });
    })().then(() => { this.inflight--; this.onReady?.(); }, (e) => { this.inflight--; this.fail(e instanceof Error ? e.message : String(e)); });
  }

  has(src: string): boolean { return !this.dead && !!this.jobs.get(src)?.prog; }
  pending(): boolean { return !this.dead && (this.inflight > 0 || !this.dev); }
  compReady(look: boolean): boolean { return this.has(look ? this.lcompSrc : this.compSrc); }

  // ---- tables ----

  tex(slot: string, fmt: "rgba32float" | "r32float", w: number, h: number, data: Float32Array): void {
    if (this.dead) return;
    if (!this.dev) { this.pendTex.set(slot, { fmt, w, h, data: data.slice() }); return; }
    this.upTex(slot, fmt, w, h, data);
  }
  private upTex(slot: string, fmt: GPUTextureFormat, w: number, h: number, data: Float32Array): void {
    const dev = this.dev!;
    let t = this.texs.get(slot);
    if (!t || t.width !== w || t.height !== h || t.format !== fmt) {
      t?.destroy();
      t = dev.createTexture({ size: [w, h], format: fmt, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
      this.texs.set(slot, t);
    }
    const bpp = fmt === "r32float" ? 4 : 16;
    dev.queue.writeTexture({ texture: t }, data.buffer as ArrayBuffer, { offset: data.byteOffset, bytesPerRow: w * bpp, rowsPerImage: h }, [w, h]);
  }
  ubo(data: Float32Array, bytes: number, size: number): void {
    if (this.dead) return;
    if (!this.dev) { this.pendUbo = { data: data.slice(), bytes, size }; return; }
    if (!this.uboBuf) this.uboBuf = this.dev.createBuffer({ size: UBO_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    if (size > UBO_BYTES) { this.fail(`uniform block ${size} B > ${UBO_BYTES}`); return; }
    if (bytes > 0) this.dev.queue.writeBuffer(this.uboBuf, 0, data.buffer as ArrayBuffer, data.byteOffset, bytes);
  }

  // ---- drawing ----

  private writeLoose(p: WgProg, vals: Record<string, number | ArrayLike<number>>): void {
    for (const m of p.layout.loose) {
      const v = vals[m.name];
      if (v === undefined) continue; // as GL: a uniform not set this draw keeps its last value
      const k = wgLaneKind(m.type);
      const view = k === "f" ? p.f : k === "i" ? p.i : p.u;
      const lanes = wgLanes(m.type);
      const base = m.offset / 4;
      if (typeof v === "number") { view[base] = v; continue; }
      if (m.n) for (let e = 0; e < m.n; e++) for (let l = 0; l < lanes; l++) view[base + e * 4 + l] = v[e * lanes + l] ?? 0;
      else for (let l = 0; l < lanes; l++) view[base + l] = v[l] ?? 0;
    }
  }

  private bind(p: WgProg, tex: Record<string, string>, extra: Record<string, GPUTexture>): GPUBindGroup {
    const dev = this.dev!;
    const L = p.layout;
    const entries: GPUBindGroupEntry[] = [{ binding: 0, resource: { buffer: p.loose } }];
    if (L.ubo) {
      if (!this.uboBuf) this.uboBuf = dev.createBuffer({ size: UBO_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      entries.push({ binding: 1, resource: { buffer: this.uboBuf } });
    }
    for (const t of L.tex) {
      const slot = tex[t.name];
      const g = (slot !== undefined ? extra[slot] ?? this.texs.get(slot) : undefined) ?? (t.u ? this.dummyU! : this.dummyF!);
      entries.push({ binding: t.binding, resource: g.createView() });
    }
    entries.push({ binding: L.smpBinding, resource: this.smp! });
    return dev.createBindGroup({ layout: p.bgl, entries });
  }

  private targets(w: number, h: number): { cj: GPUTexture; half: GPUTexture; out: GPUTexture } {
    if (this.tg && this.tg.w === w && this.tg.h === h) return this.tg;
    if (this.tg) { this.tg.cj.destroy(); this.tg.half.destroy(); this.tg.out.destroy(); }
    const mk = (): GPUTexture => this.dev!.createTexture({ size: [w, h], format: "rgba32uint", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    this.tg = { cj: mk(), half: mk(), out: mk(), w, h };
    return this.tg;
  }

  draw(steps: GfWgStep[], w: number, h: number, sc: [number, number, number, number]): boolean {
    if (this.dead || !this.dev) return false;
    const progs = steps.map((s) => this.jobs.get(s.src)?.prog ?? null);
    if (progs.some((p) => !p) || w <= 0 || h <= 0) return false;
    const dev = this.dev;
    const tg = this.targets(w, h);
    const x = Math.max(0, Math.min(w, Math.floor(sc[0])));
    const y = Math.max(0, Math.min(h, Math.floor(sc[1])));
    const sw = Math.max(0, Math.min(w - x, Math.ceil(sc[2])));
    const sh = Math.max(0, Math.min(h - y, Math.ceil(sc[3])));
    const enc = dev.createCommandEncoder();
    steps.forEach((s, k) => {
      const p = progs[k]!;
      this.writeLoose(p, s.vals);
      dev.queue.writeBuffer(p.loose, 0, p.ab);
      const bg = this.bind(p, s.tex, { cj: tg.cj, half: tg.half });
      const [r, g, b, a] = s.clear;
      const rp = enc.beginRenderPass({ colorAttachments: [{ view: tg[s.out].createView(), loadOp: "clear", clearValue: { r, g, b, a }, storeOp: "store" }] });
      if (sw > 0 && sh > 0) {
        rp.setPipeline(p.pipe);
        rp.setBindGroup(0, bg);
        rp.setScissorRect(x, y, sw, sh);
        rp.draw(3);
      }
      rp.end();
    });
    dev.queue.submit([enc.finish()]);
    this.stats.draws++;
    if (this.stats.firstDrawAt < 0) this.stats.firstDrawAt = performance.now();
    return true;
  }

  /** The composite into the overlay canvas over `host` (Pixi's), the size of the last draw's targets. false: not
   *  ready (no draw yet, or the composite's pipeline still compiles). */
  composite(host: HTMLCanvasElement, fill: [number, number, number], ink: [number, number, number], look: GfLookComp | null): boolean {
    if (this.dead || !this.dev || !this.tg) return false;
    const p = this.jobs.get(look ? this.lcompSrc : this.compSrc)?.prog;
    if (!p) return false;
    const dev = this.dev;
    const { w, h } = this.tg;
    if (!this.canvas) {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      c.style.cssText = "position:fixed;pointer-events:none;display:block;margin:0;padding:0;border:0;";
      document.body.prepend(c);
      const cx = c.getContext("webgpu");
      if (!cx) { this.fail("no webgpu canvas context"); return false; }
      this.fmt = (navigator as Navigator & { gpu: GPU }).gpu.getPreferredCanvasFormat();
      if (this.fmt !== "bgra8unorm") { this.fail(`canvas format ${this.fmt}: the composites were made for bgra8unorm`); return false; }
      cx.configure({ device: dev, format: this.fmt, alphaMode: "premultiplied" });
      this.canvas = c; this.cx = cx;
    }
    const c = this.canvas;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const r = host.getBoundingClientRect();
    const st = c.style;
    if (st.visibility) st.visibility = "";
    const px = (n: number): string => `${n}px`;
    if (st.left !== px(r.left)) st.left = px(r.left);
    if (st.top !== px(r.top)) st.top = px(r.top);
    if (st.width !== px(r.width)) st.width = px(r.width);
    if (st.height !== px(r.height)) st.height = px(r.height);
    const v: Record<string, number | ArrayLike<number>> = { uFill: fill, uInk: ink, uFlip: 0 };
    if (look) { v.uLook = look.mode; v.uBd = look.bd; v.uRvFx = look.fx ? 1 : 0; v.uGapM = look.gm ?? 0; }
    this.writeLoose(p, v);
    dev.queue.writeBuffer(p.loose, 0, p.ab);
    const bg = this.bind(p, { uC: "out" }, { out: this.tg.out });
    const enc = dev.createCommandEncoder();
    const rp = enc.beginRenderPass({ colorAttachments: [{ view: this.cx!.getCurrentTexture().createView(), loadOp: "clear", clearValue: { r: 0, g: 0, b: 0, a: 0 }, storeOp: "store" }] });
    rp.setPipeline(p.pipe);
    rp.setBindGroup(0, bg);
    rp.draw(3);
    rp.end();
    dev.queue.submit([enc.finish()]);
    this.stats.comps++;
    if (this.stats.firstCompAt < 0) this.stats.firstCompAt = performance.now();
    return true;
  }

  /** Shows or hides the overlay (gf_app's detach hides it). */
  show(on: boolean): void { if (this.canvas) this.canvas.style.visibility = on ? "" : "hidden"; }
}
