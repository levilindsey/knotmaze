# K1745 b end checks, hold 1 (no timings): the 0 px stills, one cap_b.ps1 per link in parallel (each its own profile and
# output dir, all on one shared serve_multi.mjs), tags a = master, a2 = master again (the control), s = the change;
# plus the pluck + finish (PF=1) of A_4 for a and s. Call through perf_lock.ps1.
#   pwsh scripts/perf_lock.ps1 -Owner ... -What ... -Cmd "& '<this>'"
param([string]$Master = "e7d43c614", [string]$Change = "747a9fe52", [int]$CapMin = 15, [int]$Port = 5961,
  [string]$Links = "A_4,L,D_1,daily,knot,explore,fire,mino")
$here = $PSScriptRoot
$R = Join-Path $env:TEMP "k1745b-bld"
$O = Join-Path $here "out\end"; New-Item -ItemType Directory -Force $O | Out-Null
foreach ($s in $Master, $Change) { if (-not (Test-Path (Join-Path $R "$s\index.html"))) { "MISSING build $s"; exit 2 } }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$tags = @("a=$Master", "a2=$Master", "s=$Change")
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $R) + $tags) -PassThru -WindowStyle Hidden
$ps = @()
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $jobs = @($Links -split "," | ForEach-Object { @{ n = "c_$_"; links = $_; tags = ($tags -join ","); pf = "0" } })
  $jobs += @{ n = "pf"; links = "A_4"; tags = "a=$Master,s=$Change"; pf = "1" }
  foreach ($j in $jobs) {
    $env:PF = $j.pf
    $prof = Join-Path $env:TEMP "k1745b-prof-$($j.n)-$(Get-Date -Format HHmmss)"
    $log = Join-Path $O "$($j.n).log"
    "$(Get-Date -Format HH:mm:ss) start $($j.n) $($j.links) $($j.tags)"
    $ps += Start-Process pwsh -ArgumentList @("-NoProfile", "-File", (Join-Path $here "cap_b.ps1"), "-Root", $R, "-Tags", $j.tags,
      "-Port", "$Port", "-SrvPid", "$($srv.Id)", "-Links", $j.links, "-OutName", "end_$($j.n)", "-Prof", $prof, "-CapMin", "$CapMin") `
      -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    Start-Sleep 4
  }
  $env:PF = $null
  foreach ($p in $ps) { if (-not $p.WaitForExit(($CapMin + 2) * 60000)) { "  KILLED $($p.Id)"; Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } }
  "$(Get-Date -Format HH:mm:ss) done"
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
foreach ($j in $jobs) { "== $($j.n)"; Get-Content (Join-Path $O "$($j.n).log") | Where-Object { $_ -match "serves|px|MISSING|KILLED|refused" } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(150, $_.Length)) } }
exit 0
