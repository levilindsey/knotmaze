// K1604 s13: read a trace13 trace file: every D3DCompile (start s from the first event, ms, thread, HLSL length, a
// hash, the PS_OUTPUT struct and the program's link task that ran it), every sync wait over 50 ms by thread, and the
// GPU main thread's flushes over 50 ms with the handler (which context). DUMP=<dir> writes each compile's HLSL there.
//   node tr13.mjs <trace.json>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
const t = JSON.parse(readFileSync(process.argv[2], "utf8")); const ev = t.traceEvents ?? t; const th = {};
for (const e of ev) if (e.ph === "M" && e.name === "thread_name") th[`${e.pid}:${e.tid}`] = e.args.name;
const X = ev.filter((e) => e.ph === "X" && e.dur); const T0 = Math.min(...X.map((e) => e.ts));
const s = (e) => ((e.ts - T0) / 1e6).toFixed(2); const tn = (e) => th[`${e.pid}:${e.tid}`] ?? `${e.pid}:${e.tid}`;
const dump = process.env.DUMP; if (dump) mkdirSync(dump, { recursive: true });
console.log("D3DCompile:");
for (const e of X.filter((e) => e.name === "D3DCompile").sort((a, b) => a.ts - b.ts)) {
  const src = e.args?.source ?? ""; const h = createHash("sha1").update(src).digest("hex").slice(0, 8);
  const out = /struct PS_OUTPUT\s*\{([^}]*)\}/.exec(src)?.[1].replace(/\s+/g, " ").trim() ?? "-";
  const parent = X.find((p) => p !== e && p.pid === e.pid && p.tid === e.tid && p.ts <= e.ts && p.ts + p.dur >= e.ts + e.dur && /Executable|Link|Draw|Program/.test(p.name));
  console.log(`  ${s(e)} ${(e.dur / 1000).toFixed(0)}ms ${tn(e)} len ${src.length} ${h} via ${parent?.name ?? "-"} out [${out.slice(0, 90)}] keys ${Object.keys(e.args ?? {}).join(",")}`);
  if (dump) writeFileSync(`${dump}/${s(e)}_${h}.hlsl`, src);
}
console.log("waits > 50 ms:");
for (const e of X.filter((e) => /WaitForCmd|WaitForGetOffset|Finish$/.test(e.name) && e.dur > 50000).sort((a, b) => a.ts - b.ts))
  console.log(`  ${s(e)} ${(e.dur / 1000).toFixed(0)}ms ${tn(e)} ${e.name}`);
console.log("GPU main flushes > 50 ms:");
for (const e of X.filter((e) => e.name === "CommandBufferService:PutChanged" && e.dur > 50000).sort((a, b) => a.ts - b.ts))
  console.log(`  ${s(e)} ${(e.dur / 1000).toFixed(0)}ms ${tn(e)} ${e.args?.handler}`);
console.log("handlers seen:", [...new Set(X.filter((e) => e.name === "CommandBufferService:PutChanged").map((e) => e.args?.handler))].join(" "));
console.log("sync calls > 50 ms by thread:");
for (const e of X.filter((e) => /^GLES2Implementation::/.test(e.name) && e.dur > 50000).sort((a, b) => a.ts - b.ts))
  console.log(`  ${s(e)} ${(e.dur / 1000).toFixed(0)}ms ${tn(e)} ${e.name}`);
