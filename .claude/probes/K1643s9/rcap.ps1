# K1643 s9: capture applyRepulsion's inputs in the full sim (bench.ts, one arm, 40 frames from load): every 8th
# call, at most 120, to out/rcap_<link>.bin, for rmicro.mjs. Splices the capture into a copy of this worktree's
# src (cnt_rcap/), never into src/.
#   pwsh .claude/probes/K1643s9/rcap.ps1 [-Only A,D,L]
param([string]$Only = "A,D,L")
$ErrorActionPreference = "Stop"
$w = (Resolve-Path "$PSScriptRoot/../../..").Path
$dst = Join-Path $PSScriptRoot "cnt_rcap"
if (Test-Path $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
New-Item -ItemType Directory $dst -Force | Out-Null
Copy-Item (Join-Path $w "src") (Join-Path $dst "src") -Recurse
$f = Join-Path $dst "src/physics/forces.ts"
$s = Get-Content $f -Raw
$find = "const cellSize = minDist;"
$i0 = $s.IndexOf($find, $s.IndexOf("export function applyRepulsion"))
if ($i0 -lt 0) { throw "no match" }
$cap = @'
{ const G: any = globalThis as any; const RC = (G.__RC ??= { n: 0, recs: [] as any[] });
  if (RC.n++ % 8 === 0 && RC.recs.length < 120) RC.recs.push({ positions: positions.slice(), zPos: zPos.slice(),
    particleCount, minDist, stiffness, topology: { chainOf: topology.chainOf.slice(), ctrlOf: topology.ctrlOf.slice(),
    chainLen: topology.chainLen.slice(), junctionOf: topology.junctionOf.slice(),
    kinkOf: topology.kinkOf ? topology.kinkOf.slice() : undefined } }); }

'@
$s = $s.Substring(0, $i0) + $cap + $s.Substring($i0)
Set-Content $f $s -NoNewline
# The bench imports the copy; a wrapper script saves the records at exit.
$runner = Join-Path $dst "rcap_run.ts"
$benchPath = (Join-Path $w ".claude/probes/K1643s8/bench.ts").Replace("\", "/")
foreach ($name in $Only.Split(",")) {
  $out = (Join-Path $PSScriptRoot "out/rcap_$name.bin").Replace("\", "/")
@"
import { writeFileSync } from "node:fs";
import { serialize } from "node:v8";
process.on("exit", () => { writeFileSync("$out", serialize((globalThis as any).__RC.recs)); console.log("saved " + (globalThis as any).__RC.recs.length + " records"); });
await import("/@fs/$benchPath");
"@ | Set-Content $runner
  Push-Location $w
  $env:K1643S9_DUMMY = "1"
  node scripts/run_node.mjs $runner $dst $dst 1 40 $name C
  Pop-Location
}
