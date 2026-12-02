# K1643 s9: applyRepulsion's work per call in the full sim (bench.ts, one arm): a copy of this worktree's src
# with counters spliced into applyRepulsion by text, printed at exit.
#   pwsh .claude/probes/K1643s9/rcount.ps1 [-Only A] [-Frames 40]
param([string]$Only = "A", [int]$Frames = 40)
$ErrorActionPreference = "Stop"
$w = (Resolve-Path "$PSScriptRoot/../../..").Path
$dst = Join-Path $PSScriptRoot "cnt"
if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
New-Item -ItemType Directory $dst -Force | Out-Null
Copy-Item (Join-Path $w "src") (Join-Path $dst "src") -Recurse
$f = Join-Path $dst "src/physics/forces.ts"
$s = Get-Content $f -Raw
function Splice([string]$find, [string]$repl) {
  if (-not $script:s.Contains($find)) { throw "no match: $find" }
  $i = $script:s.IndexOf($find, $script:s.IndexOf("export function applyRepulsion"))
  if ($i -lt 0) { throw "no match after applyRepulsion: $find" }
  $script:s = $script:s.Substring(0, $i) + $repl + $script:s.Substring($i + $find.Length)
}
$hook = 'const __R: any = ((globalThis as any).__R ??= { calls: 0, n: 0, visit: 0, gt: 0, filt: 0, near: 0 }); if (!(globalThis as any).__Rhook) { (globalThis as any).__Rhook = 1; process.on("exit", () => { const R = (globalThis as any).__R; console.log("repulsion per call: " + Object.entries(R).map(([k, v]: any) => k + " " + Math.round(k === "calls" ? v : v / R.calls)).join(", ")); }); }' + "`n"
$i0 = $s.IndexOf("export function applyRepulsion")
$s = $s.Substring(0, $i0) + $hook + $s.Substring($i0)
Splice "const cellSize = minDist;" "__R.calls++; __R.n += particleCount; const cellSize = minDist;"
Splice "const j = entries[k];" "__R.visit++; const j = entries[k];"
Splice "// Arms of the same merge junction" "__R.gt++; // Arms of the same merge junction"
Splice "const dx = positions[j * 2] - positions[i * 2];" "__R.filt++; const dx = positions[j * 2] - positions[i * 2];"
Splice "const dist = Math.sqrt(distSq);" "__R.near++; const dist = Math.sqrt(distSq);"
Set-Content $f $s -NoNewline
Push-Location $w
node scripts/run_node.mjs .claude/probes/K1643s8/bench.ts $dst $dst 1 $Frames $Only C
Pop-Location
