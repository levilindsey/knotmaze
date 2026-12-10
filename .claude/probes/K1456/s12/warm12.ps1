# K1456 S12: a copy of S10's warm10.ps1 (outputs in s12\out\warm; profiles keep S10's names for r10.ps1 and drag10.ps1).
# K1456 S10: warm one kept profile per build on a link OUTSIDE the perf lock (S6's cold1.mjs, every program linked,
# cap -CapS), the builds in parallel from one serve_multi.mjs port. Profiles: $env:TEMP\k1456s10-prof-<Name>-<tag>.
#   & .\warm10.ps1 -Root <builds> -Tags m=352d60f29,s=d8bfea421 -Name a4 [-Port 5978] [-CapS 600] [-Query <q>]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags, [Parameter(Mandatory)][string]$Name,
  [int]$Port = 5978, [int]$CapS = 600, [string]$Query = "4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&am=instant&snd=none&phw=0")
$here = $PSScriptRoot
$out = Join-Path $here "out\warm"; New-Item -ItemType Directory -Force $out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $ps = foreach ($t in $Tags) {
    $n = ($t -split "=", 2)[0]
    $prof = Join-Path $env:TEMP "k1456s10-prof-$Name-$n"
    $f = Join-Path $out "$Name-$n.json"
    Start-Process -FilePath node -ArgumentList @((Join-Path $here "..\s6\cold1.mjs"), "http://localhost:$Port/$n/?$Query", $prof, $f, "$CapS") -NoNewWindow -PassThru -RedirectStandardOutput "$f.log" -RedirectStandardError "$f.err"
  }
  foreach ($p in $ps) { if (-not $p.WaitForExit(($CapS + 120) * 1000)) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } }
  foreach ($t in $Tags) { $n = ($t -split "=", 2)[0]; "$Name $n :: " + ((Get-Content (Join-Path $out "$Name-$n.json.log") -Tail 1) -join "").Substring(0, [Math]::Min(300, ((Get-Content (Join-Path $out "$Name-$n.json.log") -Tail 1) -join "").Length)) }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
