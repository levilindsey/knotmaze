// K1456 (26A), reworked by K1472 s2: gf's shader-compile worker, the one place gf's programs reach
// Chrome's on-disk program cache. The app's context has KHR_parallel_shader_compile enabled (the K307
// warm-up enables it), and a link resolved by polling COMPLETION_STATUS_KHR on such a context stays in
// the in-memory cache only: every visit recompiled gf's 40-80k-char programs (35-75 s each, cold).
// The K307 late-enable lesson (render-shaders.md, K385): a link ISSUED before the context enables the
// extension, then polled through COMPLETION_STATUS_KHR, persists to disk and never blocks a read.
// So each program gets a fresh context here: issue the link, enable the extension, poll on a timer,
// read the statuses once complete, lose the context.
//
// It runs from gf's first frame, one program at a time, in the order the app last posted (gf_pass.ts
// issueOrder); the app links a program only once this worker has (GfPass.compileGate), so that link
// reads the cache instead of compiling a second time. K1456's worker ran only after gf's own queue had
// drained: by then every link hit the in-memory cache, nothing was written, and the next visit was
// cold again (K1472 s2, measured: a second visit's first program took 35 s).
//
// Messages in: { sources } once (every program's [vertex, fragment]), then { order } (source indices,
// most wanted first) whenever the app's order changes. Out: { idx, done } per program, then
// { done, all: true }, or { done, error } (the app then compiles on its own context, as before).
//
// K1456 S6: `par` (with the sources) links that many programs side by side, each on its own context,
// the next one starting as one finishes, in the order's turn. The look's two halves (gf_halves.ts) are
// the first two programs the first picture waits for.
//
// K1456 S7: `first` (with the sources) names the programs the first picture waits for: until each is
// linked, nothing else starts beside them (cold, a third link beside pass A slowed it by a third).
//
// K1456 S11: `fpar` (with the sources) links that many of the first programs side by side while any is
// undone (then `par` again): the halves' three (C, A', B) start together instead of B waiting for C.
//
// K1456 S22: `pre` (with the sources) names programs linked before everything, `first` included, and side by
// side only with each other: the quick first tier (gf_quick.ts), alone. Each link message carries `ms`, the
// link's own time (a cache hit is a few ms: the app then knows the visit is warm and skips the quick tier).
//
// K1803: { issued } once, when the first links have been issued (main.ts waits for it, briefly, before its boot).
import { COMPLETION_STATUS_KHR, finishProgram, startProgram } from "./gf_pass";

interface CompileMsg { sources?: [string, string][]; order?: number[]; par?: number; first?: number[]; fpar?: number; pre?: number[] }

const ctx = globalThis as unknown as {
  onmessage: ((e: MessageEvent<CompileMsg>) => void) | null;
  postMessage(m: unknown): void;
};

let sources: [string, string][] = [];
let order: number[] = [];
const done = new Set<number>();
let running = false;
let par = 1;
let first: number[] = [];
let fpar = 0;
let pre: number[] = [];
let issued = false;

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Link one program on a fresh context, late-enable (see the header). Resolves false without the extension. */
async function linkOne(vs: string, fs: string): Promise<boolean> {
  const cv = new OffscreenCanvas(1, 1);
  const gl = cv.getContext("webgl2");
  if (!gl) throw new Error("no webgl2");
  try {
    const job = startProgram(gl, vs, fs);
    // Enabled only after the link is issued: that is what lets the binary reach the disk cache.
    if (!gl.getExtension("KHR_parallel_shader_compile")) {
      // Without the extension the status read would block the GPU process's main thread for the
      // whole compile (every context's frames stall); leave the compile to the app's own queue.
      return false;
    }
    while (!gl.getProgramParameter(job.prog, COMPLETION_STATUS_KHR)) await sleep(50);
    try { gl.deleteProgram(finishProgram(gl, job)); } catch { /* one bad source must not stop the rest */ }
    return true;
  } finally {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

async function run(): Promise<void> {
  if (running) return;
  running = true;
  const busy = new Map<number, Promise<{ i: number; ok: boolean; ms: number }>>();
  const next = (): number => {
    const free = (k: number): boolean => !done.has(k) && !busy.has(k);
    if (pre.some((k) => !done.has(k))) return pre.find(free) ?? -1;
    if (first.some((k) => !done.has(k))) return order.find((k) => first.includes(k) && free(k)) ?? first.find(free) ?? -1;
    const i = order.find(free) ?? sources.findIndex((_, k) => free(k));
    return i >= sources.length ? -1 : i;
  };
  const lim = (): number => (pre.some((k) => !done.has(k)) ? pre.length : fpar > 0 && first.some((k) => !done.has(k)) ? fpar : par);
  try {
    for (;;) {
      while (busy.size < lim()) {
        const i = next();
        if (i < 0) break;
        const t0 = performance.now();
        busy.set(i, linkOne(sources[i][0], sources[i][1]).then((ok) => ({ i, ok, ms: performance.now() - t0 })));
      }
      if (!issued) { issued = true; ctx.postMessage({ issued: busy.size }); }
      if (!busy.size) break;
      const { i, ok, ms } = await Promise.race(busy.values());
      busy.delete(i);
      if (!ok) {
        ctx.postMessage({ done: done.size, error: "no KHR_parallel_shader_compile" });
        return;
      }
      done.add(i);
      ctx.postMessage({ idx: i, done: done.size, ms });
    }
    ctx.postMessage({ done: done.size, all: true });
  } catch (err) {
    ctx.postMessage({ done: done.size, error: err instanceof Error ? err.message : String(err) });
  }
}

ctx.onmessage = (e: MessageEvent<CompileMsg>): void => {
  if (typeof e.data?.par === "number") par = Math.max(1, Math.min(4, Math.floor(e.data.par)));
  if (e.data?.sources) {
    sources = e.data.sources; order = sources.map((_, k) => k);
    first = (e.data.first ?? []).filter((k) => k >= 0 && k < sources.length);
    fpar = typeof e.data.fpar === "number" ? Math.max(0, Math.min(4, Math.floor(e.data.fpar))) : 0;
    pre = (e.data.pre ?? []).filter((k) => k >= 0 && k < sources.length);
  }
  if (e.data?.order) order = e.data.order;
  void run();
};
