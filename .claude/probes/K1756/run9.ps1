# K1756 s1 (copy of K1749's run9.ps1, own profile root): fc9 captures, interleaved across builds (A B A B ...). Cold = a fresh profile per load, kept as
# $env:TEMP\k1749s1-prof\<label>-<i> for a warm return; -Warm loads with that profile again. Each capture's
# output goes to <Out>\<label>-<c|w><i> (log beside it). Run it inside scripts/perf_lock.ps1.
#   & .\run9.ps1 -Out <dir> -Runs 'fgf=http://localhost:5985/fix/?4...&rp=gf&gfh=1','mgf=http://localhost:5985/master/?4...' -N 6 [-Start 1] [-Warm] [-Cap 200] [-Tail 5] [-Reseed 0]
# -Est: a run's expected seconds; once now + Est passes $global:K1749Deadline (batch.ps1 sets it when the lock is
# taken), the remaining runs are skipped, so a batch keeps to its lock time.
param([string]$Out, [string[]]$Runs, [int]$N = 1, [int]$Start = 1, [switch]$Warm, [int]$Cap = 200, [int]$Tail = 5, [int]$Reseed = 0, [int]$Est = 30)
$here = $PSScriptRoot
$profRoot = "$env:TEMP\k1756s1\fcprof"
New-Item -ItemType Directory $profRoot -Force | Out-Null
New-Item -ItemType Directory $Out -Force | Out-Null
for ($i = $Start; $i -lt $Start + $N; $i++) {
  foreach ($r in $Runs) {
    $label, $url = $r -split '=', 2
    if ($global:K1749Deadline -and (Get-Date).AddSeconds($Est) -gt $global:K1749Deadline) { "$label-$i skipped: lock time"; continue }
    $prof = "$profRoot\$label-$i"
    if ($Warm) {
      if (-not (Test-Path $prof)) { "$label-$i no profile"; continue }
    } elseif (Test-Path $prof) { Remove-Item $prof -Recurse -Force }
    $od = "$Out\$label-$(if ($Warm) { 'w' } else { 'c' })$i"
    New-Item -ItemType Directory $od -Force | Out-Null
    $t = Get-Date
    node "$here\..\K1749\fc9.mjs" $url $prof $od $Cap $Tail 0 $Reseed *> "$od.log"
    "{0} {1:HH:mm:ss} {2:n0}s exit {3}" -f (Split-Path $od -Leaf), $t, ((Get-Date) - $t).TotalSeconds, $LASTEXITCODE
  }
}
