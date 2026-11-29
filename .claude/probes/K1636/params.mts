import { parseParams, PARAM_DEFAULTS } from "../../../src/ui/url_state";
const keys = ["gridSize","weaveDensity","turnBias","shape","mazeFabric","branchDensity","fourWayFraction","deadEndDensity","deadEndLength","hCutShare","exitCorridor","exitFlank","exitTaperRadius","exitTaperStrength","greedyTrap","entranceClearance","exitClearance","junctionSpacing","threadWidth","startAnchor","exitAnchor"];
for (const q of ["?3.FGH1HtvQeDjm6e4BII", "?1", "?3.FCBQ1H6L4-6NPbeg8HHN09w"]) {
  const p: any = parseParams(q);
  const diff = keys.map(k => `${k}=${JSON.stringify(p[k])}${JSON.stringify(p[k]) !== JSON.stringify((PARAM_DEFAULTS as any)[k]) ? "*" : ""}`);
  console.log(q, diff.join(" "));
  const all = Object.keys(PARAM_DEFAULTS).filter(k => JSON.stringify(p[k]) !== JSON.stringify((PARAM_DEFAULTS as any)[k]));
  console.log("  changed:", all.map(k => `${k}=${JSON.stringify(p[k])}`).join(" "));
}
