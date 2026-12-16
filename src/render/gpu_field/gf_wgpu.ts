// K1805 s2: gf's passes through WebGPU, behind the link key `gfb=wgpu` (gf_status.ts gfBackend); off by default, and
// without the key nothing here runs. The pass (gf_pass.ts) keeps building and uploading its tables as before and
// mirrors each upload here (GfPass.wgUp); its full programs' GLSL (the same text the WebGL path links) finds its
// WGSL in the build's table (K1805 s6: wgsl/table.ts, imported only here, on first use) and, on a miss, is ported
// and translated by naga in workers (gf_wgpu_worker.ts, wgsl/translate.ts); then each is made a pipeline with
// createRenderPipelineAsync. The composite draws into a canvas of its own UNDER Pixi's (K1805 s6, the plan's layout
// (b): position fixed, z-index -1, so it paints over the page's own background and under everything else, Pixi's
// canvas, the loader and the chrome), so the markers and Pixi's other layers draw over the threads as on WebGL.
// Pixi's canvas is see-through (backgroundAlpha 0) but for its CSS background, the page ink: that moves to gf's
// canvas while it shows and back when it hides (takeBg / giveBg); gf_app.ts stops drawing the backdrop, the one Pixi
// layer below the knot, meanwhile (s7 moves it into gf's canvas).
// Any failure before or after the first frame calls `onFail` once (gf_app.ts: a console warning, then WebGL).
// K1805 s7: gf's canvas draws the backdrop too (`bg`, background.ts backgroundMirror: the same effect program and
// uniforms, rendered into an effect texture of Pixi's size each time Pixi renders its own, then the blit), and the
// composite is bent by the live pluck ripples (`ripples`, pluck_ripple.ts rippleUniformValues; gf_backdrop.ts).
// K1805 s9a (K1838): and the under-weave layer between the two (`under`, gf_app.ts: fabric.underContainer's sprites,
// one draw each by UNDER_FRAG), while gf_app hides the Pixi layer.
import { COMP_FS, packComp, type GfLookComp, type GfWgHook, type GfWgStep } from "./gf_pass";
import { LOOK_COMP_FS } from "./gf_look";
import { dropDevice, openWgDevice } from "./gf_backend";
import { wgKey, wgLaneKind, wgLanes, type WgEntry, type WgLayout } from "./wgsl/translate";
import { BEND_FRAG, BG_VS, BLIT_WG, POV_FRAG, UNDER_FRAG, fringeWg, rippleComp, type UnderQuad } from "./gf_backdrop";
import { effectFragment } from "../background_shaders";
import type { BgMirror } from "../background";
import type { RippleValues } from "../pluck_ripple";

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
/** `issued` (K1805 s11b): settles once the job's createRenderPipelineAsync has been called, or the job has ended */
interface WgJob { kind: string; at: number; tMs: number; tAt: number; readyAt: number; prog: WgProg | null; issued: Promise<void>; issue: () => void }
type TxMsg = { id: number; wgsl?: string; layout?: WgLayout; ms?: number; error?: string };

/** The probes' view (globalThis.__knotGfWg): the timeline (performance.now() ms) and the adapter. */
export interface GfWgStats {
  startAt: number;
  adapterAt: number;
  deviceAt: number;
  adapter: Record<string, unknown> | null;
  /** K1805 s9d: the canvas format the composites draw into ("" until the device is open) */
  format: string;
  /** per pipeline: `from` the build's table or a worker (a miss); translateMs is the worker's naga time (-1: table) */
  jobs: { kind: string; at: number; from: "table" | "worker"; translateMs: number; translatedAt: number; readyAt: number }[];
  /** the table misses: kind and key prefix */
  misses: string[];
  firstDrawAt: number;
  firstCompAt: number;
  draws: number;
  comps: number;
  /** K1805 s7: effect passes drawn, composites over the backdrop, composites bent by a ripple */
  bgPasses: number;
  bgComps: number;
  rippleComps: number;
  /** K1805 s9a: under-weave sprites drawn */
  underDraws: number;
  /** K1805 s9c: ripple composites drawn as one image (bentImages), and those with the pluck overlay laid on (povDraws);
   *  the overlay's copies from Pixi's canvas (povCopies) */
  bentImages: number;
  povDraws: number;
  povCopies: number;
  fail: string | null;
}

/** K1805 s9a: an under-weave sprite: its draw (gf_backdrop.ts underQuad, device px) and its texture's image, keyed by
 *  Pixi's texture source (uploaded once; the layer's textures are page-lifetime). premul: Pixi premultiplies it on
 *  upload. */
export interface GfUnderSprite extends UnderQuad {
  key: object;
  img: HTMLCanvasElement | HTMLImageElement | ImageBitmap | OffscreenCanvas;
  w: number;
  h: number;
  premul: boolean;
}

/** K1805 s7: the composites' blend, premultiplied "over" (GL's composite blends so over the cleared canvas) */
const OVER: GPUBlendState = {
  color: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
  alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
};

export class GfWg implements GfWgHook {
  readonly stats: GfWgStats = { startAt: performance.now(), adapterAt: -1, deviceAt: -1, adapter: null, format: "", jobs: [], misses: [], firstDrawAt: -1, firstCompAt: -1, draws: 0, comps: 0, bgPasses: 0, bgComps: 0, rippleComps: 0, underDraws: 0, bentImages: 0, povDraws: 0, povCopies: 0, fail: null };
  /** K1805 s7: the page's backdrop as Pixi draws it (gf_app: background.ts backgroundMirror); null: none */
  bg: (() => BgMirror | null) | null = null;
  /** K1805 s7: the live ripples' uniforms, as Pixi's filter draws them (gf_app: pluck_ripple.ts rippleUniformValues) */
  ripples: (() => Readonly<RippleValues> | null) | null = null;
  /** K1805 s9a: the under-weave layer's sprites to draw between the backdrop and the knot (gf_app: the visible
   *  sprites of fabric.underContainer while gf hides it; `all`: whether or not it is hidden yet, for compReady) */
  under: ((all: boolean) => GfUnderSprite[]) | null = null;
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
  private table: Promise<typeof import("./wgsl/table") | null> | null = null;
  private texs = new Map<string, GPUTexture>();
  /** K1805 s10: each program's last bind group and what it bound; each texture's view */
  private bgs = new WeakMap<WgProg, { res: GPUTexture[]; ubo: GPUBuffer | null; bg: GPUBindGroup }>();
  private views = new WeakMap<GPUTexture, GPUTextureView>();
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
  // K1805 s6: Pixi's canvas and the CSS background taken from it (the page ink), and the one gf's canvas wears
  private host: HTMLCanvasElement | null = null;
  private hostBg = "";
  private ownBg = "";
  private readonly compSrc = packComp(COMP_FS);
  private readonly lcompSrc = fringeWg(packComp(LOOK_COMP_FS));
  // K1805 s7: the composites bent by the ripple (asked for at the first composite), the backdrop's vertex module
  // (the table's BG_VS), its filtering sampler, the effect texture and what it last held (Pixi's render count,
  // program and size), and the effect programs' texts by program id
  private readonly rcompSrc = rippleComp(this.compSrc);
  private readonly rlcompSrc = rippleComp(this.lcompSrc);
  private bgVs: Promise<GPUShaderModule> | null = null;
  private smpLin: GPUSampler | null = null;
  private bgTex: GPUTexture | null = null;
  private bgKey = "";
  private bgSrcs = new Map<string, string>();
  // K1805 s9a: the under-weave sprites' textures (by Pixi's texture source) and one uniform buffer and bind group per
  // sprite slot (each draw of a pass needs its own: a buffer written twice before the submit holds the last write)
  private uTex = new WeakMap<object, GPUTexture>();
  private uSlots: { prog: WgProg; tex: GPUTexture | null; bg: GPUBindGroup | null }[] = [];
  // K1805 s9c (K1844): the ripple's one image (iTex, the canvas's size and format) and the pluck overlay's copy (pTex),
  // and whether pTex holds this frame's overlay (set by overlay(), spent by the next composite)
  private iTex: GPUTexture | null = null;
  private pTex: GPUTexture | null = null;
  private povFresh = false;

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
    this.want(UNDER_FRAG, "under"); // K1805 s9a: from the table, beside the composites
  }

  private async start(): Promise<GPUDevice> {
    // K1805 s8: the adapter's checks (fallback, FXC, the limit, the canvas format), each request under its timeout
    // (K1833) and the canvas context: gf_backend.ts openWgDevice. Its throw is this backend's failure (onFail).
    const { dev, format } = await openWgDevice(UBO_BYTES, (a) => {
      this.stats.adapterAt = performance.now();
      this.stats.adapter = a;
      console.info("K1805 gf wgpu: adapter", JSON.stringify(a));
    });
    // K1805 s9d: disposed (or failed) while the device opened: it goes now, by its owner
    if (this.dead) { dropDevice(dev); throw new Error("disposed while the device opened"); }
    this.stats.deviceAt = performance.now();
    // K1805 s9d: the canvas's format (bgra8unorm, or Android's rgba8unorm), set before any pipeline is made: want()
    // reads it once the device is here
    this.fmt = format;
    this.stats.format = format;
    dev.lost.then((l) => this.fail(`device lost (${l.reason}: ${l.message})`));
    dev.addEventListener("uncapturederror", (e) => this.fail(`uncaptured error: ${(e as GPUUncapturedErrorEvent).error.message}`));
    this.vsMod = dev.createShaderModule({ code: VS });
    this.smp = dev.createSampler({ magFilter: "nearest", minFilter: "nearest" });
    this.smpLin = dev.createSampler({ magFilter: "linear", minFilter: "linear" }); // K1805 s7: the blit's (Pixi's RT: linear, clamped)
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
    // K1805 s9d: this backend's own device goes (once its pipelines settle: gf_backend.ts dropDevice); s8 had gf_app
    // drop the last device opened through a global
    dropDevice(this.dev);
    this.giveBg();
    this.canvas?.remove();
    this.canvas = null;
    const f = this.onFail;
    this.onFail = null;
    f?.(why);
  }

  get failed(): boolean { return this.dead; }

  /** Ends the backend for good (no onFail call); its device goes as a failed one does (K1805 s9d: once its pipelines
   *  settle, where s2 destroyed it at once). */
  dispose(): void {
    if (this.dead) return;
    this.onFail = null;
    this.fail("disposed");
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

  /** The build's table entry for this GLSL text, or null (no entry, or the table or entry failed to load). */
  private lookup(src: string): Promise<WgEntry | null> {
    this.table ??= import("./wgsl/table").catch(() => null);
    return this.table.then((m) => (m ? m.gfWgsl(src) : null));
  }

  /** The WGSL and layout of this GLSL text: the table's, else a worker's translation (logged: a miss costs naga). */
  private async wgslOf(src: string, kind: string, job: WgJob): Promise<{ wgsl: string; layout: WgLayout; from: "table" | "worker" }> {
    const e = await this.lookup(src);
    if (e) return { wgsl: e.wgsl, layout: e.layout, from: "table" };
    const key = (await wgKey(src).catch(() => "?")).slice(0, 16);
    this.stats.misses.push(`${kind}:${key}`);
    console.warn(`K1805 gf wgpu: no table entry for a ${kind} program (${key}): translating it in a worker`);
    const r = await this.translate(src);
    if (r.error || !r.wgsl || !r.layout) throw new Error(`translate (${kind}): ${r.error ?? "no output"}`);
    job.tMs = r.ms ?? -1;
    return { wgsl: r.wgsl, layout: r.layout, from: "worker" };
  }

  want(src: string, kind = "pass"): void {
    if (this.dead || this.jobs.has(src)) return;
    let issue = (): void => {};
    const issued = new Promise<void>((r) => { issue = r; });
    const job: WgJob = { kind, at: performance.now(), tMs: -1, tAt: -1, readyAt: -1, prog: null, issued, issue };
    this.jobs.set(src, job);
    this.inflight++;
    // K1805 s7: "bg" (an effect, into the effect texture) and "blit" draw with the table's BG_VS (its top-down vUV);
    // the composites ("comp", "lcomp", their ripple forms "rcomp", "rlcomp") blend over the blit; K1805 s9a: so do
    // the under-weave sprites ("under"), with BG_VS's triangle; K1805 s9c: and the ripple's one image's lay-on of the
    // pluck overlay ("pov") and its bend ("bend")
    const bgPass = kind === "bg" || kind === "blit" || kind === "under" || kind === "pov" || kind === "bend";
    const blend = kind === "pass" || kind === "bg" || kind === "blit" ? undefined : OVER;
    void (async () => {
      const r = await this.wgslOf(src, kind, job);
      job.tAt = performance.now();
      const dev = await this.devP;
      if (this.dead) return;
      // K1805 s9d: the canvas's format is known once the device is (start() sets it): the composites, asked for in the
      // constructor, waited for it here
      const format: GPUTextureFormat = kind === "pass" ? "rgba32uint" : kind === "bg" ? "rgba8unorm" : this.fmt;
      const L = r.layout;
      const entries: GPUBindGroupLayoutEntry[] = [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }];
      if (L.ubo) entries.push({ binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } });
      for (const t of L.tex) entries.push({ binding: t.binding, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: t.sample } });
      entries.push({ binding: L.smpBinding, visibility: GPUShaderStage.FRAGMENT, sampler: { type: L.filter ? "filtering" : "non-filtering" } });
      const bgl = dev.createBindGroupLayout({ entries });
      const module = dev.createShaderModule({ code: r.wgsl });
      const vmod = bgPass ? await this.bgVsModule(dev) : this.vsMod!;
      if (this.dead) return;
      let pipe: GPURenderPipeline;
      try {
        const asked = dev.createRenderPipelineAsync({
          layout: dev.createPipelineLayout({ bindGroupLayouts: [bgl] }),
          vertex: { module: vmod, entryPoint: bgPass ? "main" : "vs" },
          fragment: { module, entryPoint: "main", targets: [blend ? { format, blend } : { format }] },
          primitive: { topology: "triangle-list" },
        });
        job.issue();
        pipe = await asked;
      } catch (e) {
        const info = await module.getCompilationInfo().catch(() => null);
        const m = info?.messages.find((x) => x.type === "error");
        throw new Error(`pipeline (${kind}): ${e instanceof Error ? e.message : String(e)}${m ? ` [${m.lineNum}:${m.linePos} ${m.message}]` : ""}`);
      }
      const ab = new ArrayBuffer(L.size);
      job.prog = { layout: L, pipe, bgl, loose: dev.createBuffer({ size: L.size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), ab, f: new Float32Array(ab), i: new Int32Array(ab), u: new Uint32Array(ab) };
      job.readyAt = performance.now();
      this.stats.jobs.push({ kind, at: job.at, from: r.from, translateMs: job.tMs, translatedAt: job.tAt, readyAt: job.readyAt });
    })().then(() => { job.issue(); this.inflight--; this.onReady?.(); }, (e) => { job.issue(); this.inflight--; this.fail(e instanceof Error ? e.message : String(e)); });
  }

  /** K1805 s11b: settles once every pipeline asked for so far has been issued to the device (or its job ended, or
   *  this backend failed). gf_app.ts gfPrestart: main waits for it before the boot's long task, so the pipelines
   *  reach the GPU process (Chromium sends WebGPU's commands at the end of a microtask checkpoint) before it. */
  issued(): Promise<void> {
    return Promise.all([...this.jobs.values()].map((j) => j.issued)).then(() => undefined);
  }

  /** K1805 s7: the backdrop's vertex module, the table's translation of BG_VS (never a worker's: it is always built). */
  private bgVsModule(dev: GPUDevice): Promise<GPUShaderModule> {
    return (this.bgVs ??= this.lookup(BG_VS).then((e) => {
      if (!e) throw new Error("no table entry for the backdrop's vertex shader");
      return dev.createShaderModule({ code: e.wgsl });
    }));
  }

  has(src: string): boolean { return !this.dead && !!this.jobs.get(src)?.prog; }
  pending(): boolean { return !this.dead && (this.inflight > 0 || !this.dev); }
  /** The composite can draw: its pipeline, and (K1805 s7) with an active backdrop the blit's and the effect's, so the
   *  takeover never shows a frame without the backdrop. They come from the table and build beside the pass's. */
  compReady(look: boolean): boolean {
    if (!this.has(look ? this.lcompSrc : this.compSrc)) return false;
    // K1805 s9a: with sprites in the under-weave layer, their pipeline too (gf hides Pixi's layer from the takeover)
    if (!this.has(UNDER_FRAG) && (this.under?.(true).length ?? 0) > 0) return false;
    const fx = this.wantBackdrop();
    return fx === null || (this.has(BLIT_WG) && this.has(fx));
  }

  /** K1805 s7: asks for the backdrop's pipelines (the blit, and the effect program Pixi draws next); gf_app calls it
   *  every frame from the start, so they build long before the takeover. Returns the effect's text, null: none. */
  wantBackdrop(): string | null {
    const m = this.bg?.();
    if (this.dead || !m || !m.active || !m.next) return null;
    this.want(BLIT_WG, "blit");
    const fx = this.bgSrc(m.next);
    this.want(fx, "bg");
    return fx;
  }

  private bgSrc(program: string): string {
    let s = this.bgSrcs.get(program);
    if (s === undefined) { s = effectFragment(program); this.bgSrcs.set(program, s); }
    return s;
  }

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

  /** K1805 s10: a program's bind group, made again only when one of its textures is another (a table or target that
   *  grew); each texture's view is made once. */
  private bind(p: WgProg, tex: Record<string, string>, extra: Record<string, GPUTexture>): GPUBindGroup {
    const dev = this.dev!;
    const L = p.layout;
    if (L.ubo && !this.uboBuf) this.uboBuf = dev.createBuffer({ size: UBO_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const res: GPUTexture[] = [];
    for (const t of L.tex) {
      const slot = tex[t.name];
      res.push((slot !== undefined ? extra[slot] ?? this.texs.get(slot) : undefined) ?? (t.u ? this.dummyU! : this.dummyF!));
    }
    const ubo = L.ubo ? this.uboBuf : null;
    const hit = this.bgs.get(p);
    if (hit && hit.ubo === ubo && hit.res.length === res.length && hit.res.every((g, i) => g === res[i])) return hit.bg;
    const entries: GPUBindGroupEntry[] = [{ binding: 0, resource: { buffer: p.loose } }];
    if (ubo) entries.push({ binding: 1, resource: { buffer: ubo } });
    L.tex.forEach((t, i) => entries.push({ binding: t.binding, resource: this.viewOf(res[i]) }));
    entries.push({ binding: L.smpBinding, resource: L.filter ? this.smpLin! : this.smp! });
    const bg = dev.createBindGroup({ layout: p.bgl, entries });
    this.bgs.set(p, { res, ubo, bg });
    return bg;
  }
  /** K1805 s10: a texture's whole view, made once. */
  private viewOf(g: GPUTexture): GPUTextureView {
    let v = this.views.get(g);
    if (!v) { v = g.createView(); this.views.set(g, v); }
    return v;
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
      const rp = enc.beginRenderPass({ colorAttachments: [{ view: this.viewOf(tg[s.out]), loadOp: "clear", clearValue: { r, g, b, a }, storeOp: "store" }] });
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
   *  ready (no draw yet, or the composite's pipeline still compiles). K1805 s7: the backdrop first (the effect pass
   *  into its own texture when Pixi's layer made a new one, then the blit), and the knot over it, bent by the live
   *  ripples once their composite is built (until then the plain one: a ripple's first frames go unbent). */
  composite(host: HTMLCanvasElement, fill: [number, number, number], ink: [number, number, number], look: GfLookComp | null): boolean {
    if (this.dead || !this.dev || !this.tg) return false;
    const plain = this.jobs.get(look ? this.lcompSrc : this.compSrc)?.prog;
    if (!plain) return false;
    const rv = this.ripples?.() ?? null;
    // K1805 s9c (K1844): a live ripple bends one image (bendOne below) once its two pipelines are built; until then
    // the knot's own bent composite (rippleComp), the other layers unbent
    const one = !!rv && rv.uCount > 0 && this.oneBuilt();
    let p = plain;
    if (rv && rv.uCount > 0 && !one) {
      const rsrc = look ? this.rlcompSrc : this.rcompSrc;
      this.want(rsrc, look ? "rlcomp" : "rcomp");
      p = this.jobs.get(rsrc)?.prog ?? plain;
    }
    const dev = this.dev;
    const { w, h } = this.tg;
    if (!this.canvas) {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      c.style.cssText = "position:fixed;z-index:-1;pointer-events:none;display:block;margin:0;padding:0;border:0;";
      if (host.parentNode) host.before(c); else document.body.prepend(c);
      const cx = c.getContext("webgpu");
      if (!cx) { this.fail("no webgpu canvas context"); return false; }
      // K1805 s9d: the format start() took from openWgDevice (the preferred one, or gfw=rgba's), which every pipeline
      // drawing into the canvas was made for
      cx.configure({ device: dev, format: this.fmt, alphaMode: "premultiplied" });
      this.canvas = c; this.cx = cx;
    }
    const c = this.canvas;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const r = host.getBoundingClientRect();
    const st = c.style;
    if (st.visibility) st.visibility = "";
    this.takeBg(host);
    const px = (n: number): string => `${n}px`;
    if (st.left !== px(r.left)) st.left = px(r.left);
    if (st.top !== px(r.top)) st.top = px(r.top);
    if (st.width !== px(r.width)) st.width = px(r.width);
    if (st.height !== px(r.height)) st.height = px(r.height);
    const v: Record<string, number | ArrayLike<number>> = { uFill: fill, uInk: ink, uFlip: 0 };
    if (look) { v.uLook = look.mode; v.uBd = look.bd; v.uRvFx = look.fx ? 1 : 0; v.uGapM = look.gm ?? 0; }
    // Pixi's filter reads px = its output frame + vTextureCoord x its input size: CSS px from the canvas's
    // top left, as gl_FragCoord / (device px per CSS px) here (rows top-down on both)
    const dpr = r.width > 0 ? c.width / r.width : 1;
    if (p !== plain && rv) {
      v.uRip = rv.uRip; v.uAmp = rv.uAmp; v.uCount = rv.uCount;
      v.uDpr = dpr;
      this.stats.rippleComps++;
    }
    this.writeLoose(p, v);
    dev.queue.writeBuffer(p.loose, 0, p.ab);
    const bg = this.bind(p, { uC: "out" }, { out: this.tg.out });
    const enc = dev.createCommandEncoder();
    const blit = this.backdrop(enc, c.height);
    const under = this.underDraws(c.width, c.height);
    const bend = one && rv ? this.bendOne(enc, under, p, bg, rv, dpr) : null;
    this.povFresh = false;
    const rp = enc.beginRenderPass({ colorAttachments: [{ view: this.cx!.getCurrentTexture().createView(), loadOp: "clear", clearValue: { r: 0, g: 0, b: 0, a: 0 }, storeOp: "store" }] });
    if (blit) {
      rp.setPipeline(blit.pipe);
      rp.setBindGroup(0, blit.bg);
      rp.draw(3);
      this.stats.bgComps++;
    }
    if (bend) {
      rp.setPipeline(bend.pipe);
      rp.setBindGroup(0, bend.bg);
      rp.draw(3);
    } else {
      this.drawUnder(rp, under, c.width, c.height);
      rp.setPipeline(p.pipe);
      rp.setBindGroup(0, bg);
      rp.draw(3);
    }
    rp.end();
    dev.queue.submit([enc.finish()]);
    this.stats.comps++;
    if (this.stats.firstCompAt < 0) this.stats.firstCompAt = performance.now();
    // K1805 s7b: the ripple's pipelines build once the first picture is up, as Pixi's filter warms at load
    // (pluck_ripple.ts warm). Asked for at the first ripple, a cold build (s7b's composite: four composite
    // evaluations) outlasted the wave's frames, and the first plucks drew unbent. K1805 s9c: the one image's two
    // (small, from the table); the knot's own bent composite only if a ripple comes before they are built
    this.want(POV_FRAG, "pov");
    this.want(BEND_FRAG, "bend");
    return true;
  }

  /** K1805 s9a: the under-weave sprites, in Pixi's order, each blended over what is below it. */
  private drawUnder(rp: GPURenderPassEncoder, under: { bg: GPUBindGroup; x: number; y: number; w: number; h: number }[], cw: number, ch: number): void {
    if (!under.length) return;
    rp.setPipeline(this.jobs.get(UNDER_FRAG)!.prog!.pipe);
    for (const u of under) {
      rp.setBindGroup(0, u.bg);
      rp.setScissorRect(u.x, u.y, u.w, u.h);
      rp.draw(3);
    }
    rp.setScissorRect(0, 0, cw, ch);
    this.stats.underDraws += under.length;
  }

  /** K1805 s9c (K1844): the ripple's two pipelines are built. */
  private oneBuilt(): boolean { return this.has(POV_FRAG) && this.has(BEND_FRAG); }

  /** K1805 s9c (K1844): a live ripple's composites draw as one image now (gf_app's frame then hands this frame's
   *  pluck overlay to overlay() and hides Pixi's layer). */
  oneReady(): boolean { return !this.dead && !!this.dev && !!this.tg && !!this.canvas && this.oneBuilt(); }

  /** K1805 s9c (K1844): this frame's pluck overlay, drawn alone on Pixi's canvas (gf_app's frame, before Pixi's own
   *  render clears it), copied as it stands into the overlay texture the next composite lays on. false: not taken
   *  (not ready, or not the canvas's size: gf_app leaves Pixi's layer drawing). */
  overlay(src: HTMLCanvasElement): boolean {
    if (!this.oneReady() || !this.canvas) return false;
    const w = src.width, h = src.height;
    if (w <= 0 || h <= 0 || w !== this.canvas.width || h !== this.canvas.height) return false;
    const dev = this.dev!;
    if (!this.pTex || this.pTex.width !== w || this.pTex.height !== h) {
      this.pTex?.destroy();
      this.pTex = dev.createTexture({ size: [w, h], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
    }
    // Pixi's canvas is premultiplied, as the texture holds it: copied unconverted
    dev.queue.copyExternalImageToTexture({ source: src }, { texture: this.pTex, premultipliedAlpha: true }, [w, h]);
    this.povFresh = true;
    this.stats.povCopies++;
    return true;
  }

  /** K1805 s9c (K1844): the ripple's one image, as Pixi's filter holds its texture below the over layer: cleared, the
   *  under-weave sprites, the knot's plain composite, the pluck overlay when this frame's was copied, each "over" in
   *  8 bits; returns the bend's draw (over the backdrop, into the canvas) with the live ripples' uniforms. */
  private bendOne(enc: GPUCommandEncoder, under: { bg: GPUBindGroup; x: number; y: number; w: number; h: number }[], knot: WgProg, knotBg: GPUBindGroup,
    rv: Readonly<RippleValues>, dpr: number): { pipe: GPURenderPipeline; bg: GPUBindGroup } {
    const dev = this.dev!;
    const c = this.canvas!;
    const w = c.width, h = c.height;
    if (!this.iTex || this.iTex.width !== w || this.iTex.height !== h) {
      this.iTex?.destroy();
      this.iTex = dev.createTexture({ size: [w, h], format: this.fmt, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    }
    const ra = enc.beginRenderPass({ colorAttachments: [{ view: this.iTex.createView(), loadOp: "clear", clearValue: { r: 0, g: 0, b: 0, a: 0 }, storeOp: "store" }] });
    this.drawUnder(ra, under, w, h);
    ra.setPipeline(knot.pipe);
    ra.setBindGroup(0, knotBg);
    ra.draw(3);
    if (this.povFresh && this.pTex && this.pTex.width === w && this.pTex.height === h) {
      const pv = this.jobs.get(POV_FRAG)!.prog!;
      ra.setPipeline(pv.pipe);
      ra.setBindGroup(0, this.bind(pv, { uP: "p" }, { p: this.pTex }));
      ra.draw(3);
      this.stats.povDraws++;
    }
    ra.end();
    const bp = this.jobs.get(BEND_FRAG)!.prog!;
    this.writeLoose(bp, { uRip: rv.uRip, uAmp: rv.uAmp, uCount: rv.uCount, uDpr: dpr });
    dev.queue.writeBuffer(bp.loose, 0, bp.ab);
    this.stats.rippleComps++;
    this.stats.bentImages++;
    return { pipe: bp.pipe, bg: this.bind(bp, { uI: "i" }, { i: this.iTex }) };
  }

  /** K1805 s7: the backdrop's blit for this composite, or null (no active layer, no pass of Pixi's yet, or its
   *  pipelines still build: the canvas then shows the page's CSS background, as Pixi's canvas did before its
   *  layer's first pass). A new pass of Pixi's layer (its count, program or texture size changed) is drawn again
   *  here, by the same program, uniforms and texture size, into the effect texture the blit reads; an effect
   *  pipeline still building keeps the last texture. */
  private backdrop(enc: GPUCommandEncoder, canvasH: number): { pipe: GPURenderPipeline; bg: GPUBindGroup } | null {
    const fx = this.wantBackdrop();
    const m = fx === null ? null : this.bg?.();
    if (!m || m.renders <= 0 || m.rtW <= 0 || m.rtH <= 0 || !m.program) return null;
    const blit = this.jobs.get(BLIT_WG)?.prog;
    if (!blit) return null;
    const dev = this.dev!;
    if (!this.bgTex || this.bgTex.width !== m.rtW || this.bgTex.height !== m.rtH) {
      this.bgTex?.destroy();
      this.bgTex = dev.createTexture({ size: [m.rtW, m.rtH], format: "rgba8unorm", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
      this.bgKey = "";
    }
    const key = `${m.renders}|${m.program}|${m.rtW}|${m.rtH}`;
    if (key !== this.bgKey) {
      const src = this.bgSrc(m.program);
      this.want(src, "bg");
      const e = this.jobs.get(src)?.prog;
      if (e) {
        const u = m.values;
        this.writeLoose(e, { uView: u.uView, uParams: u.uParams, uInk: u.uInk, uA1: u.uA1, uA2: u.uA2, uA3: u.uA3, uShape: u.uShape, uShape2: u.uShape2 });
        dev.queue.writeBuffer(e.loose, 0, e.ab);
        const rp = enc.beginRenderPass({ colorAttachments: [{ view: this.bgTex.createView(), loadOp: "clear", clearValue: { r: 0, g: 0, b: 0, a: 1 }, storeOp: "store" }] });
        rp.setPipeline(e.pipe);
        rp.setBindGroup(0, this.bind(e, {}, {}));
        rp.draw(3);
        rp.end();
        this.bgKey = key;
        this.stats.bgPasses++;
      } else if (!this.bgKey) return null; // nothing drawn into the texture yet
    }
    this.writeLoose(blit, { uBlitH: canvasH });
    dev.queue.writeBuffer(blit.loose, 0, blit.ab);
    return { pipe: blit.pipe, bg: this.bind(blit, { uBgTex: "bg" }, { bg: this.bgTex }) };
  }

  /** K1805 s9a: this composite's under-weave draws (none while its pipeline builds: compReady holds the takeover
   *  for it): each sprite's uniforms into its slot's buffer, its texture uploaded on first sight, its box clamped to
   *  the canvas as the scissor (an empty box draws nothing). */
  private underDraws(cw: number, ch: number): { bg: GPUBindGroup; x: number; y: number; w: number; h: number }[] {
    const prog = this.jobs.get(UNDER_FRAG)?.prog;
    const list = prog ? this.under?.(false) ?? [] : [];
    const out: { bg: GPUBindGroup; x: number; y: number; w: number; h: number }[] = [];
    if (!prog || !list.length) return out;
    const dev = this.dev!;
    for (const s of list) {
      const x = Math.max(0, Math.floor(s.box[0])), y = Math.max(0, Math.floor(s.box[1]));
      const x1 = Math.min(cw, Math.ceil(s.box[2])), y1 = Math.min(ch, Math.ceil(s.box[3]));
      if (x1 <= x || y1 <= y || s.w <= 0 || s.h <= 0) continue;
      let tex = this.uTex.get(s.key);
      if (!tex) {
        tex = dev.createTexture({ size: [s.w, s.h], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
        dev.queue.copyExternalImageToTexture({ source: s.img }, { texture: tex, premultipliedAlpha: s.premul }, [s.w, s.h]);
        this.uTex.set(s.key, tex);
      }
      const k = out.length;
      let slot = this.uSlots[k];
      if (!slot || slot.prog.layout !== prog.layout) {
        const ab = new ArrayBuffer(prog.layout.size);
        slot = { prog: { ...prog, loose: dev.createBuffer({ size: prog.layout.size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), ab, f: new Float32Array(ab), i: new Int32Array(ab), u: new Uint32Array(ab) }, tex: null, bg: null };
        this.uSlots[k] = slot;
      }
      this.writeLoose(slot.prog, { uSu: s.su, uSv: s.sv, uSc: s.sc });
      dev.queue.writeBuffer(slot.prog.loose, 0, slot.prog.ab);
      if (slot.tex !== tex || !slot.bg) { slot.bg = this.bind(slot.prog, { uUnderTex: "u" }, { u: tex }); slot.tex = tex; }
      out.push({ bg: slot.bg, x, y, w: x1 - x, h: y1 - y });
    }
    return out;
  }

  /** Shows or hides gf's canvas (gf_app's detach hides it; the next composite shows it). */
  show(on: boolean): void {
    if (this.canvas) this.canvas.style.visibility = on ? "" : "hidden";
    if (!on) this.giveBg();
  }

  /** K1805 s6: Pixi's canvas over gf's must be see-through, so its CSS background (app/scene.ts syncBackground sets
   *  it when the ink changes) moves to gf's canvas; a new ink set meanwhile moves on the next composite. */
  private takeBg(host: HTMLCanvasElement): void {
    this.host = host;
    const b = host.style.background;
    if (b) { this.hostBg = b; host.style.background = ""; }
    if (this.canvas && this.ownBg !== this.hostBg) { this.canvas.style.background = this.hostBg; this.ownBg = this.hostBg; }
  }
  /** K1805 s6: gf's canvas hides or goes: Pixi's canvas wears the page ink again (unless a new one was set on it). */
  private giveBg(): void {
    if (this.host && this.hostBg && !this.host.style.background) this.host.style.background = this.hostBg;
  }
}
