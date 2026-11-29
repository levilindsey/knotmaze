// K1636 s1: re-freeze the K74 hash maps of test/core/maze_plan_identity.test.ts.
//   node refreeze.cjs dump     writes a dumping copy over the test (run vitest on it, then `node refreeze.cjs apply`)
//   node refreeze.cjs apply    restores the test from git and writes the dumped values into its maps; prints what moved
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const TEST = path.join(ROOT, "test", "core", "maze_plan_identity.test.ts");
const OUT = path.join(__dirname, "out", "pins");
const MAPS = { K74_PLANS: "got", K74_WALKS_SEARCHED: "got", K74_WALKS_H0: "off", K74_WALKS_DEFAULT: "on" };
const mode = process.argv[2];
if (mode === "dump") {
  fs.mkdirSync(OUT, { recursive: true });
  let src = fs.readFileSync(TEST, "utf8");
  src = 'import { writeFileSync as __k1636w } from "node:fs";\n' + src;
  for (const [name, v] of Object.entries(MAPS)) {
    const from = `expect(${v}).toEqual(${name});`;
    if (!src.includes(from)) throw new Error("missing " + from);
    src = src.replace(from, `__k1636w(${JSON.stringify(path.join(OUT, name + ".json"))}, JSON.stringify(${v}));`);
  }
  fs.writeFileSync(TEST, src);
  console.log("dump copy written");
} else if (mode === "apply") {
  execFileSync("git", ["-C", ROOT, "checkout", "--", "test/core/maze_plan_identity.test.ts"]);
  let src = fs.readFileSync(TEST, "utf8");
  for (const name of Object.keys(MAPS)) {
    const got = JSON.parse(fs.readFileSync(path.join(OUT, name + ".json"), "utf8"));
    const head = `const ${name}: Record<string, string> = {`;
    const i = src.indexOf(head);
    if (i < 0) throw new Error("no map " + name);
    const j = src.indexOf("\n};", i);
    const body = src.slice(i + head.length, j);
    const moved = [];
    const seen = new Set();
    const nb = body.replace(/^(\s*)"([^"]+)": "([^"]*)",$/gm, (m, ind, k, val) => {
      seen.add(k);
      if (!(k in got)) throw new Error(name + " lacks " + k);
      if (got[k] !== val) moved.push(k);
      return `${ind}"${k}": "${got[k]}",`;
    });
    for (const k of Object.keys(got)) if (!seen.has(k)) throw new Error(name + " new key " + k);
    src = src.slice(0, i + head.length) + nb + src.slice(j);
    console.log(`${name}: ${moved.length} of ${seen.size} moved: ${moved.join(", ")}`);
  }
  fs.writeFileSync(TEST, src);
} else {
  console.log("usage: node refreeze.cjs dump|apply");
}
