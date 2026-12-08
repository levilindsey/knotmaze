# K1456 S1b: the bar's compile check. Master's idx 0 (out\m0\0.frag) against a step's idx 0 (out\<Step>\0.frag),
# three interleaved pairs linked at once in one Chrome (ctime2.mjs, LATE=1; every source gets its own nonce, the
# profile is new). Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1456 s1b" -What "ctime2 idx0 pairs" -Cmd "& '.claude\probes\K1456\s1\b5.ps1' -Step v2"
param([Parameter(Mandatory)][string]$Step, [string]$Base = "m0") # S1d: -Base names master's dump folder under out\
$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
"start $(Get-Date -Format HH:mm:ss)"
# S1d: out\b5\pre.ps1 (optional, untracked) runs first, in the same lock hold
if (Test-Path "out\b5\pre.ps1") { & (Resolve-Path "out\b5\pre.ps1").Path }
foreach ($k in 'SERIAL', 'LATE', 'HLSL', 'CONT', 'PROFILE', 'TRACE', 'APP', 'SHOT') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
$ct = (Resolve-Path "..\..\diag1206\coldload\ctime2.mjs").Path
New-Item -ItemType Directory "out\b5" -Force | Out-Null
# out\b5\next.txt (optional): more steps to measure in the same lock hold, one per line (read when the lock is taken)
$steps = @($Step) + @(Get-Content "out\b5\next.txt" -ErrorAction SilentlyContinue | Where-Object { $_ -and $_ -ne $Step })
foreach ($st in $steps) {
  $new = "out\$st\0.frag"
  if (-not (Test-Path $new)) { "skip $st (no $new)"; continue }
  $fr = @("out\$Base\0.frag", $new, "out\$Base\0.frag", $new, "out\$Base\0.frag", $new)
  "step $st $(Get-Date -Format HH:mm:ss)"
  # HLSL: ANGLE's translated source, read after the links (the step's copy is written last), for fxct.ps1
  $env:LATE = "1"; $env:HLSL = (Join-Path $PSScriptRoot "out\$st\hx"); node $ct "out\$Base\0.vert" "out\b5\$st.json" @fr *> "out\b5\$st.txt"; Remove-Item Env:LATE; Remove-Item Env:HLSL
}
"done $(Get-Date -Format HH:mm:ss)"
exit 0
