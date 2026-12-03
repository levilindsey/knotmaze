# K1682 s1: N loads of L on one build (cap.mjs), all at the physics hash of the first (HASH pinned), then sum.mjs.
# Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1682 s1" -What "L loads" -Cmd "& '.claude\probes\K1682\run.ps1' -Build master -N 20"
#   -Busy <ms>: rAF busy-wait per frame (slowed); -Fast: unlocked frame rate (sped up); -Tag names the run.
param([int]$N = 20, [ValidateSet('master', 'pre14', 'branch')][string]$Build = 'master', [string]$Tag = '', [double]$Busy = 0, [switch]$Fast,
  [string]$Hash = '', [switch]$SaveTex, [int]$From = 1, [string]$Box = '', [switch]$FxDrain, [switch]$FxTest)
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$port = @{ master = 5850; pre14 = 5851; branch = 5852 }[$Build]
if (-not $Tag) { $Tag = $Build }
$Out = Join-Path $here "out\$Tag"
New-Item -ItemType Directory -Force $Out | Out-Null
$prof = Join-Path $env:TEMP "k1682-prof"
$env:SIMT = "60"; $env:INTRO = "1"; $env:BUSY = "$Busy"; $env:FAST = $(if ($Fast) { "1" } else { "0" }); $env:SAVETEX = $(if ($SaveTex) { "1" } else { "0" })
$env:HASH = $Hash; $env:BOX = $Box; $env:FXDRAIN = $(if ($FxDrain) { "1" } else { "0" }); $env:FXTEST = $(if ($FxTest) { "1" } else { "0" })
$q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"
for ($k = $From; $k -lt $From + $N; $k++) {
  "== $Tag $k $(Get-Date -Format HH:mm:ss)"
  node "$here\cap.mjs" "http://localhost:$port" $Out $prof $q "${Tag}_$k" 2>&1 | Select-String -Pattern "samples|hash|WARN|error|Error"
  if (-not $env:HASH) { $j = Join-Path $Out "${Tag}_$k.json"; if (Test-Path $j) { $env:HASH = (Get-Content $j -Raw | ConvertFrom-Json).hash } }
}
node "$here\sum.mjs" $Out "${Tag}_"
"done $(Get-Date -Format HH:mm:ss)"
