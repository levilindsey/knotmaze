// K1456 S14: construct counts in HLSL files.  node stat14.mjs <a.hlsl> ...
import { readFileSync } from "node:fs";
for (const f of process.argv.slice(2)) {
  const t = readFileSync(f, "utf8"); const c = (re) => (t.match(re) || []).length;
  console.log(`${f.split(/[\\/]/).pop()}: chars ${t.length} LOOP ${c(/\bLOOP\b/g)} FLATTEN ${c(/\bFLATTEN\b/g)} for ${c(/\bfor\s*\(/g)} while ${c(/\bwhile\s*\(/g)} if ${c(/\bif\s*\(/g)} break ${c(/\bbreak;/g)} continue ${c(/\bcontinue;/g)} return ${c(/\breturn\b/g)} discard ${c(/\bdiscard\b/g)} fetch ${c(/gl_texture2DFetch\(/g)} arrIdx ${c(/\w+\[[^\]\d][^\]]*\]/g)} localArr ${c(/^\s*(float|int|uint)\d?\s+\w+\[\d+\]/gm)}`);
}
