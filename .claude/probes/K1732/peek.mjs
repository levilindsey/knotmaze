// K1732 s1: read a running hold probe's page (connects to its Chrome, reads, disconnects; never closes it).
//   node .claude/probes/K1732/peek.mjs <devtoolsPort> [shot.png]
import puppeteer from "puppeteer-core";
const [, , port, shotPath] = process.argv;
const b = await puppeteer.connect({ browserURL: `http://127.0.0.1:${port}`, protocolTimeout: 20000 });
const pages = (await b.pages()).filter((p) => p.url().startsWith("http"));
for (const p of pages) {
  const r = await p.evaluate(() => {
    const ld = document.getElementById("knot-loading");
    const cs = ld ? getComputedStyle(ld) : null;
    const g = globalThis.__knotGf;
    let state = null; try { state = window.__knotPerf?.(1)?.state ?? null; } catch {}
    return { ldOp: cs ? +cs.opacity : -1, note: document.getElementById("gf-hold-note")?.firstChild?.textContent ?? null,
      gfLine: document.querySelector(".kp-gf")?.textContent ?? "", passes: g?.stats?.passes, comps: g?.stats?.composites,
      fallback: g?.stats?.fallback, compileWorker: g?.stats?.compileWorker, issued: g?.stats?.compileIssued, ready: g?.stats?.compileReady,
      firstMs: g?.stats?.compileFirstMs, cw: Object.keys(g?.stats ?? {}).filter((k) => /^cw|worker|link/i.test(k)).map((k) => k + "=" + JSON.stringify(g.stats[k])).join(" "),
      state, t: performance.now() | 0 };
  }).catch((e) => ({ err: e.message }));
  console.log(p.url().slice(0, 80), JSON.stringify(r).slice(0, 600));
  if (shotPath) await p.screenshot({ path: shotPath }).catch(() => {});
}
b.disconnect();
