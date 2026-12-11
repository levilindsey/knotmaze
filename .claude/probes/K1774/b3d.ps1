# K1774 s3 batch D (under scripts/perf_lock.ps1): build $Z, the A_4 drag table (m vs z, 2 ABBA) with the split's
# timings (k74 gwx), then vw74 (gwVerify) on z. Outputs under out/<Out> (untracked).
param([Parameter(Mandatory)][string]$Z, [string]$M = "c817a3186", [string]$Out = "t3d", [int]$Rounds = 2)
$here = $PSScriptRoot; $R = Join-Path $env:TEMP "k1774-sm"; $out = Join-Path $here "out\$Out"; New-Item -ItemType Directory -Force $out | Out-Null
$repo = (Resolve-Path (Join-Path $here "..\..\..")).Path
if (-not (Test-Path (Join-Path $R "$Z\index.html"))) { "$(Get-Date -Format HH:mm:ss) build $Z"; pwsh -NoProfile -File (Join-Path $repo "scripts\preview.ps1") -Ref $Z -Root $R -BuildOnly *> (Join-Path $out "build.txt"); Get-Content (Join-Path $out "build.txt") | Select-Object -Last 3 }
$q = "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none"
& (Join-Path $here "t74.ps1") -Out $out -Builds "m=$M,z=$Z" -Rounds $Rounds -K74 -Port 5970
node (Join-Path $here "sum74b.mjs") (Get-ChildItem $out -Filter "*-r*.json" | ForEach-Object FullName) *> (Join-Path $out "sum.txt")
Get-Content (Join-Path $out "sum.txt") | Select-Object -First 20
foreach ($f in Get-ChildItem $out -Filter "*-r*.json") { node -e "const j=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));const g=j.drag.gf;console.log(require('path').basename(process.argv[1]),'keysMs',g.keysMs?.mean?.toFixed(1),'workMs',g.workMs?.mean?.toFixed(1),'gwx',JSON.stringify(j.drag.gwx))" $f.FullName }
if (Get-NetTCPConnection -LocalPort 5971 -State Listen -ErrorAction SilentlyContinue) { "port 5971 busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "5971", $R, "z=$Z") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  "$(Get-Date -Format HH:mm:ss) vw74 z-default"
  node (Join-Path $here "vw74.mjs") "5971/z" $q "" *> (Join-Path $out "vw-z-default.log")
  Get-Content (Join-Path $out "vw-z-default.log") | Select-Object -Last 3 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(260, $_.Length)) }
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
"$(Get-Date -Format HH:mm:ss) done"