import { decodeToken } from "../../../../src/ui/param_codec";
import { PARAM_DEFAULTS } from "../../../../src/ui/url_state";
for (const t of process.argv.slice(2)) {
  const [seed, blob] = t.split(".");
  const d: any = decodeToken(t, PARAM_DEFAULTS as any);
  const p = d.params ?? d;
  const diff: Record<string, unknown> = {};
  for (const k of Object.keys(p)) if ((PARAM_DEFAULTS as any)[k] !== p[k]) diff[k] = p[k];
  console.log(t, JSON.stringify(diff));
}
