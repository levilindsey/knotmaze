// SAGDROP lines -> device px via a capture json's toDevA
import { readFileSync } from "node:fs";
const [log, capj] = process.argv.slice(2);
const A = JSON.parse(readFileSync(capj, "utf8")).toDevA;
for (const l of readFileSync(log, "utf8").split(/\r?\n/)) {
  const m = l.match(/^SAGDROP (.*) cx (\S+) cy (\S+)/); if (!m) continue;
  console.log(`${m[1]} ball (${(A[0] * +m[2] + A[4]).toFixed(0)},${(A[3] * +m[3] + A[5]).toFixed(0)})`);
}
