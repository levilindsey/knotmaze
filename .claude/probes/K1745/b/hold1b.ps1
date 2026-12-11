# K1745 b end checks, hold 1b: hold1.ps1 with nine streams of three tags each was too slow (one tag per stream in
# ~10 min), so this shoots ONLY the change (s) per link, replaying each link's walk that hold1's master run (a)
# recorded, and compares it with that a (D_1 also has hold1's a2, the master-vs-master control). Plus the
# pluck + finish of A_4 for s. Call through perf_lock.ps1.
param([string]$Master = "e7d43c614", [string]$Change = "747a9fe52", [int]$CapMin = 14, [int]$Port = 5961,
  [string]$Links = "A_4,L,D_1,daily,knot,explore,fire,mino", [string]$Shoot = "s", [switch]$WithTest, [bool]$FirePin = $true)
$here = $PSScriptRoot
$R = Join-Path $env:TEMP "k1745b-bld"
$O = Join-Path $here "out\end"; New-Item -ItemType Directory -Force $O | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$tags = @("a=$Master", "a2=$Master", "s=$Change")
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $R) + $tags) -PassThru -WindowStyle Hidden
$ps = @()
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $jobs = @($Links -split "," | ForEach-Object {
      $t = if (Test-Path (Join-Path $here "out\end_c_$_\${_}_a2_on.png")) { $tags -join "," } else { "a=$Master,s=$Change" }
      @{ n = "c_$_"; links = $_; tags = $t; pf = "0" } })
  if ($Shoot -eq "s") { $jobs += @{ n = "pf"; links = "A_4"; tags = "a=$Master,s=$Change"; pf = "1" } }
  # fire with the burn FX pinned (hold1's fire control read 5,488-256,394 px with it running): a and s, one stream
  # each, into end_c_firepin with hold1's recorded walk
  if ($FirePin) {
    $fp = Join-Path $here "out\end_c_firepin"; New-Item -ItemType Directory -Force $fp | Out-Null
    Copy-Item (Join-Path $here "out\end_c_fire\fire_walk.json") $fp -Force
    $jobs += @{ n = "c_firepin"; links = "fire"; tags = "a=$Master,s=$Change"; pf = "0"; shoot = "a"; fx = "1" }
    $jobs += @{ n = "c_firepin_s"; out = "c_firepin"; links = "fire"; tags = "a=$Master,s=$Change"; pf = "0"; shoot = "s"; fx = "1" }
  }
  foreach ($j in $jobs) {
    $env:PF = $j.pf; $env:FXPIN = $j.fx
    $prof = Join-Path $env:TEMP "k1745b-prof-$($j.n)-$(Get-Date -Format HHmmss)"
    $log = Join-Path $O "$($j.n)_b.log"
    "$(Get-Date -Format HH:mm:ss) start $($j.n) $($j.links) $($j.tags) shoot $Shoot"
    $ps += Start-Process pwsh -ArgumentList @("-NoProfile", "-File", (Join-Path $here "cap_b.ps1"), "-Root", $R, "-Tags", $j.tags,
      "-Port", "$Port", "-SrvPid", "$($srv.Id)", "-Links", $j.links, "-OutName", "end_$(if ($j.out) { $j.out } else { $j.n })", "-Prof", $prof, "-CapMin", "$CapMin",
      "-Shoot", $(if ($j.shoot) { $j.shoot } else { $Shoot })) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    Start-Sleep 3
  }
  $env:PF = $null; $env:FXPIN = $null
  if ($WithTest) {
    # npm test and the build need no quiet machine (the stills are frozen same-state shots, so load moves no pixel:
    # hold1's controls were 0 px with nine Chromes running); the timings wait for hold2.ps1 -NoTest.
    $W = (Resolve-Path (Join-Path $here "..\..\..\..")).Path
    Push-Location $W
    try {
      "$(Get-Date -Format HH:mm:ss) HEAD $(git rev-parse --short=9 HEAD); byte_identity diff vs $Master lines: $((git diff $Master -- test/physics/byte_identity.test.ts | Measure-Object -Line).Lines)"
      $t0 = Get-Date
      npm.cmd test *> (Join-Path $O "npm_test.log"); $ec = $LASTEXITCODE
      "$(Get-Date -Format HH:mm:ss) npm test exit $ec in $([int]((Get-Date) - $t0).TotalSeconds)s :: " + ((Get-Content (Join-Path $O "npm_test.log") | Where-Object { $_ -match "Test Files|Tests  " }) -join " | ")
      "  byte_identity: " + ((Get-Content (Join-Path $O "npm_test.log") | Where-Object { $_ -match "byte_identity" } | Select-Object -First 2) -join " | ")
      $t0 = Get-Date
      npm.cmd run build *> (Join-Path $O "npm_build.log"); $ec = $LASTEXITCODE
      $js = (Get-ChildItem (Join-Path $W "dist\assets") -Filter *.js -Recurse | Measure-Object Length -Sum).Sum
      "$(Get-Date -Format HH:mm:ss) npm run build exit $ec in $([int]((Get-Date) - $t0).TotalSeconds)s, dist js $js B"
    } finally { Pop-Location }
  }
  foreach ($p in $ps) { if (-not $p.WaitForExit(($CapMin + 2) * 60000)) { "  KILLED $($p.Id)"; Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } }
  "$(Get-Date -Format HH:mm:ss) done"
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
foreach ($j in $jobs) { "== $($j.n)"; Get-Content (Join-Path $O "$($j.n)_b.log") | Where-Object { $_ -match "px|MISSING|KILLED|refused|False" } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(150, $_.Length)) } }
exit 0
