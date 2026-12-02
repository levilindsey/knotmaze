// K1673 s1: GLSL source tools for the cold-link bisect.
//   flatten(src): comments stripped, #if/#ifdef/#ifndef/#elif/#else/#endif resolved with the file's own #defines
//   (the #define lines stay, so function-like macros still expand). The GLSL compiler sees the same tokens.
//   fns(src): top-level functions { name, type, args, head, open, close } (open/close = body brace offsets).
//   CLI: node flat.mjs <in.frag> <out.frag> [list]   (list: print functions, sizes, callers)
import { readFileSync, writeFileSync } from "node:fs";

export function flatten(src) {
  src = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  const defs = new Map();
  const out = [];
  const stack = []; // { active, taken, parent }
  const active = () => stack.every((f) => f.active);
  const evalCond = (e) => {
    e = e.replace(/defined\s*\(\s*(\w+)\s*\)/g, (_, n) => (defs.has(n) ? "1" : "0")).replace(/defined\s+(\w+)/g, (_, n) => (defs.has(n) ? "1" : "0"));
    for (let i = 0; i < 4; i++) e = e.replace(/\b[A-Za-z_]\w*\b/g, (n) => { const v = defs.get(n); return v !== undefined && v.trim() !== "" ? `(${v})` : "0"; });
    return !!Function(`return (${e});`)();
  };
  for (const line of src.split("\n")) {
    const m = line.match(/^\s*#\s*(\w+)\s*(.*)$/);
    if (!m) { if (active()) out.push(line); continue; }
    const [, d, rest] = m;
    if (d === "ifdef" || d === "ifndef" || d === "if") {
      const par = active();
      const c = par && (d === "ifdef" ? defs.has(rest.trim()) : d === "ifndef" ? !defs.has(rest.trim()) : evalCond(rest));
      stack.push({ active: c, taken: c });
    } else if (d === "elif") {
      const f = stack[stack.length - 1]; stack.pop(); const par = active(); stack.push(f);
      const c = par && !f.taken && evalCond(rest); f.active = c; f.taken = f.taken || c;
    } else if (d === "else") {
      const f = stack[stack.length - 1]; f.active = !f.taken; f.taken = true;
    } else if (d === "endif") stack.pop();
    else if (active()) {
      if (d === "define") { const dm = rest.match(/^(\w+)(\([^)]*\))?\s*(.*)$/); defs.set(dm[1], dm[2] ? "" : dm[3]); }
      else if (d === "undef") defs.delete(rest.trim());
      out.push(line);
    }
  }
  if (stack.length) throw new Error("unbalanced #if");
  return out.filter((l) => l.trim() !== "").join("\n") + "\n";
}

const match = (s, i, o, c) => { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === o) d++; else if (s[k] === c && --d === 0) return k; } throw new Error(`no match at ${i}`); };

export function fns(src) {
  const re = /^([A-Za-z_]\w*)[ \t]+([A-Za-z_]\w*)[ \t]*\(/gm;
  const res = [];
  let m;
  while ((m = re.exec(src))) {
    if (["return", "else", "if", "for", "while", "uniform", "const", "in", "out", "flat", "layout", "precision"].includes(m[1])) continue;
    const pOpen = m.index + m[0].length - 1;
    const pClose = match(src, pOpen, "(", ")");
    let k = pClose + 1; while (/\s/.test(src[k])) k++;
    if (src[k] !== "{") continue; // a prototype or a declaration
    const close = match(src, k, "{", "}");
    res.push({ name: m[2], type: m[1], args: src.slice(pOpen + 1, pClose), head: m.index, open: k, close });
    re.lastIndex = close;
  }
  return res;
}

// replace the body of function `name` (keeps the signature)
export function stub(src, name, body) {
  const f = fns(src).find((x) => x.name === name);
  if (!f) throw new Error(`no function ${name}`);
  return src.slice(0, f.open) + `{ ${body} }` + src.slice(f.close + 1);
}

// remove the statement that starts at `anchor` (a for / if / while head, or any text followed by a braced block)
export function cut(src, anchor, repl = "", n = 1) {
  let done = 0;
  let from = 0;
  while (done < n) {
    const i = src.indexOf(anchor, from);
    if (i < 0) throw new Error(`anchor ${done + 1}/${n} not found: ${anchor}`);
    const b = src.indexOf("{", i); // the anchor's head has no brace before its block
    const e = match(src, b, "{", "}");
    src = src.slice(0, i) + repl + src.slice(e + 1);
    from = i + repl.length;
    done++;
  }
  if (src.indexOf(anchor, from) >= 0 && n > 0) throw new Error(`anchor occurs more than ${n} times: ${anchor}`);
  return src;
}

export function must(src, a, b, n = 1) {
  const parts = src.split(a);
  if (parts.length - 1 !== n) throw new Error(`"${a}" occurs ${parts.length - 1} times, expected ${n}`);
  return parts.join(b);
}

if (process.argv[1] && process.argv[1].endsWith("flat.mjs")) {
  const [, , inp, outp, list] = process.argv;
  const flat = flatten(readFileSync(inp, "utf8"));
  writeFileSync(outp, flat);
  console.log(`${inp}: ${readFileSync(inp, "utf8").length} -> ${flat.length} chars`);
  if (list) {
    const F = fns(flat);
    const callers = (n) => F.filter((g) => g.name !== n && new RegExp(`\\b${n}\\s*\\(`).test(flat.slice(g.open, g.close))).map((g) => g.name);
    const calls = (n) => (flat.match(new RegExp(`\\b${n}\\s*\\(`, "g")) || []).length - 1;
    for (const f of F.sort((a, b) => b.close - b.open - (a.close - a.open)))
      console.log(`${String(f.close - f.open).padStart(6)} ${String(calls(f.name)).padStart(3)}x ${f.type} ${f.name}(${f.args.replace(/\s+/g, " ").slice(0, 70)}) <- ${callers(f.name).join(",")}`);
  }
}
