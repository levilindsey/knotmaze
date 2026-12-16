// K1805 s11c (dllstr11c.mjs): the printable ASCII strings in a binary (chrome.dll: Dawn's toggle table, names and
// descriptions) that match a regex. node dllstr11c.mjs <file> <regex> [minLen]
import { readFileSync } from "node:fs";

const [, , file, rx, minLen = "6"] = process.argv;
const buf = readFileSync(file);
const re = new RegExp(rx, "i");
const min = +minLen;
const seen = new Set();
let s = -1;
for (let i = 0; i <= buf.length; i++) {
  const c = i < buf.length ? buf[i] : 0;
  const ok = c >= 0x20 && c < 0x7f;
  if (ok) { if (s < 0) s = i; continue; }
  if (s >= 0 && i - s >= min) {
    const t = buf.toString("latin1", s, i);
    if (re.test(t) && !seen.has(t)) { seen.add(t); console.log(t.length > 300 ? t.slice(0, 300) + "..." : t); }
  }
  s = -1;
}
