# K1643 s10: compile the AssemblyScript port to collide.wasm (+ collide.wat), then generate the candidate src tree.
# The toolchain lives OUTSIDE the repo: $env:TEMP\k1643s10tools (package.json there; `npm install assemblyscript@0.28.21`).
#   pwsh .claude/probes/K1643s10/wasm/build.ps1
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$tools = Join-Path $env:TEMP "k1643s10tools"
$asc = Join-Path $tools "node_modules\assemblyscript\bin\asc.js"
if (-not (Test-Path $asc)) { throw "no asc at $asc" }
Push-Location $tools
try {
  & node $asc (Join-Path $here "collide.ts") -O3 --runtime stub --noAssert -o (Join-Path $here "collide.wasm") -t (Join-Path $here "collide.wat")
  if ($LASTEXITCODE -ne 0) { throw "asc failed ($LASTEXITCODE)" }
} finally { Pop-Location }
$wt = (Resolve-Path (Join-Path $here "..\..\..\..")).Path
& node (Join-Path $here "gen.mjs") $wt (Join-Path $here "..\cand") (Join-Path $here "collide.wasm")
if ($LASTEXITCODE -ne 0) { throw "gen failed ($LASTEXITCODE)" }
"wasm bytes: " + (Get-Item (Join-Path $here "collide.wasm")).Length
exit 0
