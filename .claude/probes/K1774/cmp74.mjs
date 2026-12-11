// K1774 s2 step 3: side-by-side x4 crops of one frozen moment, master (left) and mine (right), at 4 crossings near the
// mouse (picked from master's json, at least 48 CSS px apart; the same screen box on both).
//   node cmp74.mjs <m prefix> <y prefix> <out.png>
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync } from "node:fs";
const [, , mp, yp, out] = process.argv;
const M = JSON.parse(readFileSync(mp + ".json", "utf8")), Y = JSON.parse(readFileSync(yp + ".json", "utf8"));
const pick = []; for (const k of M.keys) { if (pick.every((p) => Math.hypot(p.x - k.x, p.y - k.y) >= 48)) pick.push(k); if (pick.length === 4) break; }
const dURL = (f) => "data:image/png;base64," + readFileSync(f).toString("base64");
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  const page = await browser.newPage();
  const b64 = await page.evaluate(async (a, b, pick, labA, labB) => {
    const load = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = u; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const DPR = 1.5, BOX = 64, Z = 4, S = BOX * DPR * Z / DPR, PAD = 8, HEAD = 22;
    const cv = document.createElement("canvas"); cv.width = 2 * S + 3 * PAD; cv.height = HEAD + pick.length * (S + PAD + 16) + PAD;
    const g = cv.getContext("2d"); g.fillStyle = "#202020"; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    g.fillStyle = "#fff"; g.font = "14px sans-serif"; g.fillText(labA, PAD, 16); g.fillText(labB, 2 * PAD + S, 16);
    pick.forEach((p, r) => {
      const y0 = HEAD + r * (S + PAD + 16);
      g.fillStyle = "#ccc"; g.fillText(`crossing k${p.k} at ${p.x.toFixed(0)},${p.y.toFixed(0)} (CSS px)`, PAD, y0 + 12);
      [ia, ib].forEach((im, c) => g.drawImage(im, (p.x - BOX / 2) * DPR, (p.y - BOX / 2) * DPR, BOX * DPR, BOX * DPR, PAD + c * (S + PAD), y0 + 16, S, S));
    });
    return cv.toDataURL("image/png").split(",")[1];
  }, dURL(mp + ".png"), dURL(yp + ".png"), pick, `master  sim +${(M.hit.sim - M.s0).toFixed(3)} s, ${M.hit.rebuilds - M.r0} installs`, `mine  sim +${(Y.hit.sim - Y.s0).toFixed(3)} s, ${Y.hit.rebuilds - Y.r0} installs`);
  writeFileSync(out, Buffer.from(b64, "base64"));
  console.log("wrote", out, pick.map((p) => "k" + p.k).join(" "));
} finally { await browser.close(); }
