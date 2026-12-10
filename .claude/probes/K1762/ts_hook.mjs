// K1729 s1: lets node (>= 23.6, type stripping) import the repo's extensionless .ts modules: a resolve hook adding ".ts".
//   node --experimental-transform-types --import ./ts_hook.mjs pix.mts ...
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); } catch (e) {
    if ((spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("file:")) && !/\.[cm]?[jt]s$/.test(spec)) {
      for (const ext of [".ts", "/index.ts"]) { try { return await next(spec + ext, ctx); } catch {} }
    }
    throw e;
  }
}`));
