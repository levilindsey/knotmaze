// K1638: run a .ts probe entry in plain Node (type stripping + ./loader.mjs).
//   node .claude/probes/K1638/run_ts.mjs <entry.ts> <args...>
import { register } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
register("./loader.mjs", import.meta.url);
const [entry, ...rest] = process.argv.slice(2);
process.argv = [process.argv[0], resolve(entry), ...rest];
await import(pathToFileURL(resolve(entry)).href);
