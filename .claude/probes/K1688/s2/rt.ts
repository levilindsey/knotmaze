// K1688 s2: a link with gsh=background round-trips; a bare design link reads shadow.
//   node scripts/run_node.mjs .claude/probes/K1688/s2/rt.ts
import { encodeParams, parseParams } from "../../../../src/ui/url_state";
const bare = parseParams("?196lh5l");
const old = parseParams("?196lh5l&gsh=background");
const tok = encodeParams(old);
const back = parseParams(tok.startsWith("?") ? tok : "?" + tok);
const tokS = encodeParams(bare);
console.log(JSON.stringify({
  bare: bare.gapLook, kv: old.gapLook, token: tok, tokenBack: back.gapLook, bareToken: tokS,
  bareTokenBack: parseParams(tokS.startsWith("?") ? tokS : "?" + tokS).gapLook,
  ok: bare.gapLook === "shadow" && old.gapLook === "background" && back.gapLook === "background" && tok !== tokS,
}));
