# K1805 s11b (exp11b.ps1): exp11b.html on a build's pass table entries, several Chrome launches on one fresh profile
# (k1805s11b-prof-exp, deleted by exact name before and after): the first launch is cold (Dawn's blob cache empty),
# the later ones a returning browser's. a,b,c = A_4's reveal-route pass set; d,e,f = its rest form (s11b tr1).
#   pwsh scripts/perf_lock.ps1 -Owner '...' -What 'exp11b' -Cmd "& '<this>' -Tag e1 -Launches 'm=par|m=par','m=seq','m=par'"
param([string]$Sha = 'a77cf4561', [string[]]$Launches = @('m=par'), [string]$Tag = 'e', [int]$Port = 5994)
$K = $PSScriptRoot; $O = "$K\out\exp"; New-Item -ItemType Directory $O -Force | Out-Null
$D = "$env:TEMP\k1805s11b-exp"; New-Item -ItemType Directory "$D\x" -Force | Out-Null
$E = @{ a = '36d709e1d5a4c74d'; b = '78cc3ad89a70ac09'; c = '242ec45a25d44540'; d = '770dd6dce32fc73d'; e = '7221b0d937cd134b'; f = 'be0da98a35c399fa' }
foreach ($ek in $E.Keys) { $src = Get-ChildItem "$env:TEMP\k1805s7-b\$Sha\assets" -Filter "gfw-$($E[$ek])-*.json" | Select-Object -First 1; Copy-Item $src.FullName "$D\x\$ek.json" -Force } # not $k: $K is this folder (case-insensitive)
Copy-Item "$K\exp11b.html" "$D\x\exp11b.html" -Force
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\s11a\serve11.mjs", "$Port", $D, "$O\$Tag.requests.jsonl", "x=x") -PassThru -WindowStyle Hidden
$prof = "$env:TEMP\k1805s11b-prof-exp"
try {
  if (Test-Path -LiteralPath $prof) { Remove-Item -LiteralPath $prof -Recurse -Force }
  Start-Sleep -Milliseconds 800
  $i = 0
  foreach ($L in $Launches) {
    $i++
    "launch $i : $L" | Tee-Object -Append "$O\$Tag.txt"
    node "$K\exp11b.mjs" "http://localhost:$Port/x/exp11b.html" $prof $L 2>&1 | Tee-Object -Append "$O\$Tag.txt"
    Start-Sleep -Seconds 2
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $prof) { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
