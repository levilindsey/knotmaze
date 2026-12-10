# K1456 S13: S12's run12.ps1 with fl = s13's fc13.mjs (ends QUIET s after gf's last program swap, or 5 s past all).
# K1456 S12: S10's run10.ps1 running s12's fc12.mjs (fc8 plus the warm-up's report), profiles k1456s13-prof-fc-*.
# K1456 S10: S8's run8.ps1 with fl's cap = -Cap (default 600 s, check 7's cap), s8's fc8.mjs, profiles k1456s13-prof-fc-*.
# K1456 S8 (call through scripts/perf_lock.ps1): serve the builds from one port (K1456 s1's serve_multi.mjs), refuse a
# busy port and check each tag serves its own commit's stamp, then one probe per -Runs entry, in the order given
# (interleave them). Entry = tag:kind:link. Kinds: fc = fc8.mjs to 5 s past gf's first pass; fl = fc8.mjs long mode,
# to 8 s past the compile worker's "all linked"; t7 = S7's t7.mjs, cold; w = t7.mjs warm, on the previous cold run's
# profile. Every cold run gets a fresh profile; profiles are deleted at the end. The CPU load at each start is noted.
#   & .\run8.ps1 -Root <buildsRoot> -Port 5975 -Tags m=<sha>,s=<sha> -Runs m:fc:a4,m:w:a4,s:fc:a4 -Out <dir>
# Links: a4 = A_4 under gf; a4c / a4l = A_4 with gfx=compile / gfx=lost.
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5975, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [int]$Cap = 600)
$here = $PSScriptRoot
$a4 = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none"
$links = @{ a4 = $a4; a4c = "$a4&gfx=compile"; a4l = "$a4&gfx=lost" }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + @($Tags | ForEach-Object { $tg, $sh = $_ -split "=", 2; "$tg=$sh" })
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
$profs = @()
try {
  Start-Sleep 2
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
    $u = "http://localhost:$Port/$tag/$($links[$lk])"
    if ($kind -ne "w") { $prof = Join-Path $env:TEMP "k1456s13-prof-fc-$tag-$kind-$i-$(Get-Date -Format HHmmss)"; $profs += $prof }
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $name = "$i-$tag-$kind-$lk"
    $env:NOGF = "0"; $env:CPAR = ""; $env:SRCDIR = ""
    $line = switch ($kind) {
      "fc" { node (Join-Path $here "..\s12\fc12.mjs") $u $prof (Join-Path $Out $name) $Cap 5 0 }
      "fl" { node (Join-Path $here "fc13.mjs") $u $prof (Join-Path $Out $name) $Cap 5 1 }
      default { node (Join-Path $here "..\s7\t7.mjs") $u $prof (Join-Path $Out "$name.json") $Cap }
    }
    "$(Get-Date -Format HH:mm:ss) #$i $tag $kind $lk load $load% :: $line" | Tee-Object -FilePath (Join-Path $Out "lines.txt") -Append | Out-Null
    "$(Get-Date -Format HH:mm:ss) #$i $tag $kind $lk load $load% :: $(if ("$line".Length -gt 400) { "$line".Substring(0, 400) } else { $line })"
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  $env:NOGF = $null; $env:CPAR = $null; $env:SRCDIR = $null
  foreach ($p in $profs) { Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue }
}
$global:LASTEXITCODE = 0
