// K1805 s8 (dxc8.mjs): what the adapter says with Dawn's DXC on (Chrome's default) and off
// (--disable-dawn-features=use_dxc, the FXC path), for gf_backend.ts's checkAdapter: features, isFallbackAdapter,
// maxUniformBufferBindingSize, the preferred canvas format and the adapter info. One fresh profile per run (named
// k1805s8-prof-dxc-<run>, deleted by exact name after).
//   node dxc8.mjs <url of any page on localhost> <out.json>
import puppeteer from "puppeteer-core";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [, , url, out] = process.argv;
const runs = [["dxc-on", []], ["dxc-off", ["--disable-dawn-features=use_dxc"]]];
const res = {};
for (const [name, extra] of runs) {
  const prof = join(tmpdir(), `k1805s8-prof-dxc-${name}`);
  const b = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, userDataDir: prof,
    args: ["--use-angle=d3d11", "--no-first-run", "--no-default-browser-check", "--window-position=2200,50",
      "--disable-features=CalculateNativeWinOcclusion", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", ...extra],
  });
  try {
    const p = await b.newPage();
    await p.goto(url, { waitUntil: "domcontentloaded" });
    res[name] = await p.evaluate(async () => {
      const a = await navigator.gpu?.requestAdapter();
      if (!a) return { adapter: null };
      const i = a.info ?? {};
      return {
        features: [...a.features].sort(), fallback: a.isFallbackAdapter ?? i.isFallbackAdapter ?? null,
        maxUbo: a.limits.maxUniformBufferBindingSize, format: navigator.gpu.getPreferredCanvasFormat(),
        info: { vendor: i.vendor, architecture: i.architecture, device: i.device, description: i.description, backend: i.backend ?? null },
      };
    });
  } catch (e) { res[name] = { error: String(e).slice(0, 300) }; }
  await b.close();
  if (prof.endsWith(`k1805s8-prof-dxc-${name}`)) rmSync(prof, { recursive: true, force: true });
}
writeFileSync(out, JSON.stringify(res, null, 1));
const on = new Set(res["dxc-on"]?.features ?? []), off = new Set(res["dxc-off"]?.features ?? []);
console.log(`dxc-on ${on.size} features, dxc-off ${off.size}; only with DXC: ${[...on].filter((f) => !off.has(f)).join(", ") || "-"}; ` +
  `only without: ${[...off].filter((f) => !on.has(f)).join(", ") || "-"}; f16 ${on.has("shader-f16")}/${off.has("shader-f16")} subgroups ${on.has("subgroups")}/${off.has("subgroups")}`);
