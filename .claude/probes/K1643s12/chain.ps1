# K1643 s12: the whole measurement, each hold its own perf-lock hold (each under 25 min; perf_lock.ps1 waits 45 s
# between an owner's holds). Build + serve (no timing) first, then:
#   h1 warm: warm the throwaway profile prof\warm on both origins (every link), not a measurement
#   h2 t12a: the table (A D L B twice, interleaved)      h3 t12g: the song twice + gameplay on D, L, A
#   h4 t12p: CPU profiles on nomin + D's win (K1650 s3's win.mjs: two timed wins on min, one profiled on nomin)
#   pwsh chain.ps1 [-Holds h1,h2,h3,h4] [-NoBuild]     outputs in out\<hold>\, the log in out\chain.log
param([string[]]$Holds = @("h1", "h2", "h3", "h4"), [switch]$NoBuild)
$Holds = @($Holds | ForEach-Object { $_ -split "," } | Where-Object { $_ })   # pwsh -File passes "h2,h3" as one string
$dir12 = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $dir12 "..\..\..")).Path
$outRoot = Join-Path $dir12 "out"
New-Item -ItemType Directory -Force $outRoot | Out-Null
$logFile = Join-Path $outRoot "chain.log"
function Say($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -FilePath $logFile -Append }
$lock = Join-Path $wt "scripts\perf_lock.ps1"
$owner = "claude K1643 s12"
if (-not $NoBuild) {
  Say "build + serve"
  # Not piped: the servers inherit serve.ps1's handles, so a pipe from it would never close (the first chain hung here).
  $sl = Join-Path $outRoot "serve.log"
  $sp = Start-Process -FilePath pwsh -ArgumentList @("-NoProfile", "-File", (Join-Path $dir12 "serve.ps1"), "-Build") -NoNewWindow -PassThru -RedirectStandardOutput $sl -RedirectStandardError "$sl.err"
  $sp.WaitForExit()
  Get-Content $sl, "$sl.err" -ErrorAction SilentlyContinue | ForEach-Object { Say "  $_" }
  if ($sp.ExitCode) { Say "build/serve failed ($($sp.ExitCode)): stop"; exit 1 }
}
foreach ($p in 5850, 5851) {
  $own = (Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  $mine = (Get-Content (Join-Path $outRoot "servers.json") -Raw -ErrorAction SilentlyContinue | ConvertFrom-Json) | Where-Object { $_.port -eq $p -and $_.pid -eq $own }
  if (-not $mine) { Say "port $p is not served by our build: stop"; exit 1 }
}
$q = @{ A = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none'; D = '196lh5l&rp=gf&gfh=1&snd=none'
  L = '3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none'; B = 'b.FMKB4DIQ&am=instant&rp=gf&gfh=1&snd=none'; S = '196lh5l&rp=gf&gfh=1' }
$prof = Join-Path $dir12 "prof\warm"
foreach ($h in $Holds) {
  $hd = Join-Path $outRoot $h
  New-Item -ItemType Directory -Force $hd | Out-Null
  $cmd = switch ($h) {
    "h1" {
      # One link alone first (cold switch-in 81.8 s on D, 14:43): ten cold pages at once compiled nothing in 300 s
      # (14:37). The others then load from the profile's program cache, which both origins share.
      $urls = foreach ($p in 5850, 5851) { foreach ($k in "A", "D", "L", "B", "S") { if ($p -ne 5850 -or $k -ne "D") { "'http://localhost:$p/?$($q[$k])'" } } }
      "Set-Location '$dir12'; node ..\K1643\warmup.mjs '$prof' 240 'http://localhost:5850/?$($q.D)' *> '$hd\warmup1.log'; " +
      "node ..\K1643\warmup.mjs '$prof' 240 $($urls -join ' ') *> '$hd\warmup2.log'"
    }
    "h2" { "& '$dir12\run.ps1' -Batch '$dir12\t12a.txt' -Out '$hd' -CapMin 6" }
    "h3" { "& '$dir12\run.ps1' -Batch '$dir12\t12g.txt' -Out '$hd' -CapMin 7" }
    "h4" {
      $win = Join-Path $wt ".claude\probes\K1650s3\win.mjs"
      "& '$dir12\run.ps1' -Batch '$dir12\t12p.txt' -Out '$hd' -CapMin 6; " +
      "`$env:PROFILE = '$prof'; " +
      "node '$win' http://localhost:5850 '$($q.D)' '$hd\winD1.json' *> '$hd\winD1.log'; " +
      "node '$win' http://localhost:5850 '$($q.D)' '$hd\winD2.json' *> '$hd\winD2.log'; " +
      "`$env:PROF = '1'; node '$win' http://localhost:5851 '$($q.D)' '$hd\winDp.json' *> '$hd\winDp.log'"
    }
  }
  Say "$h start"
  & pwsh -NoProfile -File $lock -Owner $owner -What "K1643 s12 $h (master min 5850 / nomin 5851)" -Cmd $cmd 2>&1 | ForEach-Object { Say "  $_" }
  Say "$h end"
}
Say "chain done"
