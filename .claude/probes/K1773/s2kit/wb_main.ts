// K1773 s2: the browser bench's page script (wb.html): runs wb_worker.ts in a module worker and keeps its lines.
const q = new URLSearchParams(location.search);
type Wb = { lines: string[]; done: boolean; error: string | null; result: unknown };
const wb: Wb = { lines: [], done: false, error: null, result: null };
(window as unknown as { __wb: Wb }).__wb = wb;
// spin=N: N plain workers that spin on float math the whole run (CPU contention without gf).
const spin = +(q.get("spin") ?? 0);
const spinSrc = "let x = 1.0001; for (;;) { for (let i = 0; i < 1e7; i++) x = x * 1.0000001 + 1e-9; if (x === 42) postMessage(x); }";
const spinUrl = URL.createObjectURL(new Blob([spinSrc], { type: "text/javascript" }));
for (let i = 0; i < spin; i++) new Worker(spinUrl);
const w = new Worker(new URL("./wb_worker.ts", import.meta.url), { type: "module" });
w.onmessage = (e: MessageEvent) => {
  const d = e.data as { line?: string; done?: boolean };
  if (d.line) wb.lines.push(d.line);
  if (d.done) { wb.result = d; wb.done = true; }
};
w.onerror = (e: ErrorEvent) => { wb.error = String(e.message); wb.done = true; };
w.postMessage({ link: q.get("link") ?? "A", rounds: +(q.get("rounds") ?? 3), variants: (q.get("v") ?? "M,CJ,CW").split(",") });
