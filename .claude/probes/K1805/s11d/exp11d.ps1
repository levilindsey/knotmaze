# K1805 s11d (exp11d.ps1): exp11d.html on the variant entries in -Dir (<name>.json, from var11d.mjs or copied table
# entries), one Chrome launch (run11d.mjs, console to out\exp\<Tag>.console.txt, the kit's flags + -XArgs) on a fresh profile (k1805s11d-prof-<Tag>,
# deleted by exact name before and after), one tab per -Queries item ('f=a,a_s1&reps=4'). Output: out\exp\<Tag>.txt.
#   pwsh scripts/perf_lock.ps1 -Owner '...' -What 'exp11d' -Cmd "& '<this>' -Tag v1 -Queries 'f=a,tiny&reps=4'"
param([string]$Dir = "$env:TEMP\k1805s11d-exp\v", [string[]]$Queries = @('f=a&reps=3'), [string]$Tag = 'v', [int]$Port = 5996, [string]$XArgs = '')
$K = $PSScriptRoot; $O = "$K\out\exp"; New-Item -ItemType Directory $O -Force | Out-Null
Copy-Item "$K\exp11d.html" "$Dir\exp11d.html" -Force
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\s11a\serve11.mjs", "$Port", (Split-Path $Dir), "$O\$Tag.requests.jsonl", "x=$(Split-Path $Dir -Leaf)") -PassThru -WindowStyle Hidden
$prof = "$env:TEMP\k1805s11d-prof-$Tag"
$txt = "$O\$Tag.txt"
try {
  if (Test-Path -LiteralPath $prof) { Remove-Item -LiteralPath $prof -Recurse -Force }
  Start-Sleep -Milliseconds 800
  $env:XARGS = $XArgs
  "$(Get-Date -Format HH:mm:ss) exp11d $Tag dir $Dir xargs '$XArgs'" | Tee-Object -Append $txt
  $env:CONSOLE = "$O\$Tag.console.txt"; node "$K\run11d.mjs" "http://localhost:$Port/x/exp11d.html" $prof ($Queries -join '|') 2>&1 | Tee-Object -Append $txt
  "$(Get-Date -Format HH:mm:ss) end" | Tee-Object -Append $txt
} finally {
  Remove-Item Env:XARGS, Env:CONSOLE -ErrorAction SilentlyContinue
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 1; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
exit 0
