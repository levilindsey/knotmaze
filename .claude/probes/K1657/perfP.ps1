# K1657 s2: a one-build perf A/B: gwMs on A_4 (perf.ps1's link) from ONE preview (-Port, -RootLike checked), variant X
# unpatched against variant P with -Patch applied to the look shaders (gwmsP.mjs), alternated X P X P, each on its own
# copy of -Prof (made once, warmed by one unrecorded run). Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1657 s2" -What "K1657 s2 gwMs A_4" -Cmd "& '<this>' -Port 5781 -RootLike knotmaze-K1657-s1 -Patch p_rv.json -Tag rv"
param([int]$Port = 5781, [string]$RootLike = 'knotmaze-K1657-s1', [string]$Prof = 'out\ps1_1', [Parameter(Mandatory)][string]$Patch,
      [int]$Rounds = 4, [Parameter(Mandatory)][string]$Tag, [string]$PatchX = '')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $out = Join-Path $here 'out'
$gw = Join-Path $here 'gwmsP.mjs'
$c = Get-NetTCPConnection -LocalPort $Port -State Listen | Select-Object -First 1
$cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)").CommandLine
if ($cmd -notlike "*$RootLike*") { throw "listener on $Port is not $RootLike's preview: $cmd" }
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
$var = @{ X = $PatchX; P = $Patch }
foreach ($k in 'X', 'P') {
  $dst = Join-Path $out "perfP_$Tag$k"
  if (-not (Test-Path $dst)) { Copy-Item (Join-Path $here $Prof) $dst -Recurse }
  $env:PATCH = if ($var[$k]) { Join-Path $here $var[$k] } else { '' }
  $env:SEC = '8'; "== warm $k $(Get-Date -Format HH:mm:ss)"
  & node $gw $dst (Join-Path $out "gwP_${Tag}_warm_$k.json") "http://localhost:$Port/?$q" 2>&1 | Out-Null
}
$env:SEC = '30'; $i = 0
for ($r = 0; $r -lt $Rounds; $r++) {
  foreach ($k in 'X', 'P') {
    $i++; "== gw $i $k $(Get-Date -Format HH:mm:ss)"
    $env:PATCH = if ($var[$k]) { Join-Path $here $var[$k] } else { '' }
    $o = Join-Path $out "gwP_${Tag}_${i}_$k.json"
    & node $gw (Join-Path $out "perfP_$Tag$k") $o "http://localhost:$Port/?$q" 2>&1 | Out-Null
    if (Test-Path $o) { $j = Get-Content $o -Raw | ConvertFrom-Json; "   $k gwMs p50 $($j.gwMs.p50) n(30 s) $($j.gwMs.n) tables p50 $($j.tablesMs.p50) passes $($j.passes) hits $($j.patchHits) lost $($j.contextLost)" }
  }
}
"PERF DONE $(Get-Date -Format HH:mm:ss)"
exit 0
