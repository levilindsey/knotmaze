# K1805 s11c (exp11c.ps1, from s11b exp11b.ps1): exp11c.html on a build's pass table entries, several Chrome launches
# on one fresh profile (k1805s11c-prof-x<Tag>, deleted by exact name before and after), every launch with the same extra
# Chrome flags (-XArgs, '|'-separated): the first launch is cold (Dawn's blob cache empty), the later ones a returning
# browser's. a,b,c = A_4's reveal-route pass set; d,e,f = its rest form (s11b tr1); tiny = a one-line fragment shader.
# Logs the AMD D3D12 (DxcCache) and D3D11 (DxCache) driver caches' file counts around each launch.
#   pwsh scripts/perf_lock.ps1 -Owner '...' -What 'exp11c' -Cmd "& '<this>' -Tag x1 -Launches 'm=par','m=par' -XArgs '--disable-gpu-sandbox'"
param([string]$Sha = '80857b320', [string[]]$Launches = @('m=par'), [string]$Tag = 'x', [int]$Port = 5995, [string]$XArgs = '')
$K = $PSScriptRoot; $O = "$K\out\exp"; New-Item -ItemType Directory $O -Force | Out-Null
$D = "$env:TEMP\k1805s11c-exp"; New-Item -ItemType Directory "$D\x" -Force | Out-Null
$E = @{ a = '36d709e1d5a4c74d'; b = '78cc3ad89a70ac09'; c = '242ec45a25d44540'; d = '770dd6dce32fc73d'; e = '7221b0d937cd134b'; f = 'be0da98a35c399fa' }
foreach ($ek in $E.Keys) { $src = Get-ChildItem "$env:TEMP\k1805s7-b\$Sha\assets" -Filter "gfw-$($E[$ek])-*.json" | Select-Object -First 1; Copy-Item $src.FullName "$D\x\$ek.json" -Force }
Copy-Item "$K\exp11c.html" "$D\x\exp11c.html" -Force
function Caches { foreach ($n in 'DxcCache', 'DxCache') { $f = @(Get-ChildItem "$env:LOCALAPPDATA\AMD\$n" -File -ErrorAction SilentlyContinue); "$n $($f.Count)" } }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\s11a\serve11.mjs", "$Port", $D, "$O\$Tag.requests.jsonl", "x=x") -PassThru -WindowStyle Hidden
$prof = "$env:TEMP\k1805s11c-prof-x$Tag"
$txt = "$O\$Tag.txt"
try {
  if (Test-Path -LiteralPath $prof) { Remove-Item -LiteralPath $prof -Recurse -Force }
  Start-Sleep -Milliseconds 800
  $env:XARGS = $XArgs
  "$(Get-Date -Format HH:mm:ss) exp11c $Tag sha $Sha xargs '$XArgs'" | Tee-Object -Append $txt
  $i = 0
  foreach ($L in $Launches) {
    $i++
    $env:GPUTXT = "$O\$Tag.gpu$i.txt"
    "launch $i : $L   caches $((Caches) -join ', ')" | Tee-Object -Append $txt
    node "$K\exp11c.mjs" "http://localhost:$Port/x/exp11c.html" $prof $L 2>&1 | Tee-Object -Append $txt
    Start-Sleep -Seconds 2
  }
  "end caches $((Caches) -join ', ')" | Tee-Object -Append $txt
} finally {
  Remove-Item Env:XARGS -ErrorAction SilentlyContinue; Remove-Item Env:GPUTXT -ErrorAction SilentlyContinue
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 1; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
exit 0
