# K1745 a: K1456 S13's run13.ps1 (call through scripts/perf_lock.ps1) with links per tag: tags m* load master's
# `&rp=gf&gfh=1`, the rest the bare link. Entry = tag:kind:link. Kinds: t7 = K1456 S7's t7.mjs, a cold load on a fresh
# profile (gf's first pass and the load's show); w = t7.mjs warm, on the previous cold run's profile; fl = S13's
# fc13.mjs long mode on a fresh profile (every frame of a cold load: blank frames, frames not the loader, today's
# ribbon layers' visibility); dr = diag1206's drag.mjs on the previous run's profile (load, settle, rest, drag; gf's
# pass GPU ms in the drag). Profiles are deleted at the end.
#   & .\run_a.ps1 -Root <buildsRoot> -Port 5981 -Tags m=<sha>,s=<sha> -Runs m:t7:a4,m:w:a4,s:t7:a4 -Out <dir>
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5981, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [int]$Cap = 300)
$here = $PSScriptRoot
$k = Join-Path $here "..\..\K1456"
$links = @{ a4 = "?4.FGH1HtvQeDjm6e4BII&snd=none"; daily = "?daily=1&snd=none" }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $k "s1\serve_multi.mjs"), "$Port", $Root) + $Tags
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
$profs = @()
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  foreach ($t in $Tags) {
    $tag, $sha = $t -split "=", 2
    $html = (Invoke-WebRequest "http://localhost:$Port/$tag/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$tag/$js" -UseBasicParsing).Content
    "$tag serves $sha stamp: $($body.Contains($sha.Substring(0, 7)))"
  }
  $i = 0
  $prof = $null
  foreach ($r in $Runs) {
    $i++
    $tag, $kind, $lk = $r -split ":"
    $q = $links[$lk] + $(if ($tag.StartsWith("m")) { "&rp=gf&gfh=1" } else { "" })
    $u = "http://localhost:$Port/$tag/$q"
    if ($kind -in @("t7", "fl")) { $prof = Join-Path $env:TEMP "k1745a-prof-run-$tag-$kind-$i-$(Get-Date -Format HHmmss)"; $profs += $prof }
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $name = "$i-$tag-$kind-$lk"
    $env:NOGF = "0"; $env:CPAR = ""; $env:SRCDIR = ""
    $line = switch ($kind) {
      "fl" { node (Join-Path $k "s13\fc13.mjs") $u $prof (Join-Path $Out $name) $Cap 5 1 }
      "dr" {
        $env:PROFILE = $prof; $env:PHASES = "load,settle,rest,drag"; $env:SETTLE_S = "20"; $env:REST_S = "5"; $env:DRAG_S = "10"
        node (Join-Path $here "..\..\diag1206\dragcost\drag.mjs") "http://localhost:$Port/$tag" $q.TrimStart("?") (Join-Path $Out "dr\$name.json") 2>&1 | Select-Object -Last 2
        $env:PROFILE = $null; $env:PHASES = $null; $env:SETTLE_S = $null; $env:REST_S = $null; $env:DRAG_S = $null
      }
      default { node (Join-Path $k "s7\t7.mjs") $u $prof (Join-Path $Out "$name.json") $Cap }
    }
    $txt = "$line"
    "$(Get-Date -Format HH:mm:ss) #$i $tag $kind $lk load $load% :: $txt" | Out-File -Append -Encoding utf8 (Join-Path $Out "lines.txt")
    "$(Get-Date -Format HH:mm:ss) #$i $tag $kind $lk load $load% :: $(if ($txt.Length -gt 300) { $txt.Substring(0, 300) } else { $txt })"
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  $env:NOGF = $null; $env:CPAR = $null; $env:SRCDIR = $null
  foreach ($p in $profs) { Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue }
}
exit 0
