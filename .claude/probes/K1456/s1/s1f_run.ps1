# K1456 S1f: one build's visits in its own fresh throwaway profile (visits.mjs: N new Chromes on that profile, each
# loading A_4 fill to its first gf pass and closing cleanly). Call under scripts/perf_lock.ps1.
#   & .\s1f_run.ps1 -Tag m -Base http://localhost:5970/m -Rep 1 [-N 3] [-Extra '--gpu-program-cache-size-kb=65536']
param([Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Base, [Parameter(Mandatory)][int]$Rep,
  [int]$N = 3, [string[]]$Extra = @(), [int]$WaitS = 10, [int]$CapMin = 12)
$here = $PSScriptRoot
$out = Join-Path $here "out\s1f"
New-Item -ItemType Directory -Force $out | Out-Null
$prof = Join-Path $env:TEMP "k1456s1f_p_${Tag}_r$Rep"
if (Test-Path $prof) { "REFUSED: profile $prof exists (not fresh)"; $global:LASTEXITCODE = 1; return }
$jl = Join-Path $out "${Tag}_r$Rep.jsonl"
$log = Join-Path $out "${Tag}_r$Rep.log"
"$(Get-Date -Format HH:mm:ss) RUN $Tag r$Rep $Base N $N extra '$($Extra -join ' ')' profile $prof"
$p = Start-Process -FilePath node -ArgumentList (@((Join-Path $here "visits.mjs"), $jl, $prof, $Base, $N, $WaitS) + $Extra) -NoNewWindow -PassThru `
  -RedirectStandardOutput $log -RedirectStandardError "$log.err"
if (-not $p.WaitForExit($CapMin * 60000)) {
  "  KILLED at $CapMin min"
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
}
Get-Content $log | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(400, $_.Length)) }
"$(Get-Date -Format HH:mm:ss) done $Tag r$Rep"
$global:LASTEXITCODE = 0
