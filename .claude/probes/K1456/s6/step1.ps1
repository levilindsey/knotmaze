# K1456 S6 step 1 (call through scripts/perf_lock.ps1): serve the builds from one port (serve_multi.mjs), refuse a
# busy port and check each tag serves its own commit's stamp; then cold1.mjs per -Cold entry (a fresh profile each,
# deleted after), then s1's pt.mjs (pass time at rest, one throwaway profile) unless -NoPt. Whole output in <Out>.
#   & .\step1.ps1 -Root <buildsRoot> -Port 5975 -Tags m=350d66a48,s=882928376 -Cold s -Out <dir> [-Reps 2] [-Looks fill]
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5975, [Parameter(Mandatory)][string[]]$Tags, [string[]]$Cold = @(),
  [Parameter(Mandatory)][string]$Out, [int]$Reps = 2, [string]$Looks = "fill", [switch]$NoPt, [int]$PtCapMin = 20,
  [string]$ColdLink = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none")
$here = $PSScriptRoot
$s1 = Join-Path $here "..\s1"
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $s1 "serve_multi.mjs"), "$Port", $Root) + @($Tags | ForEach-Object { $tg, $sh = $_ -split "=", 2; "$tg=$sh" })
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in $Tags) {
    $tag, $sha = $t -split "=", 2
    $html = (Invoke-WebRequest "http://localhost:$Port/$tag/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$tag/$js" -UseBasicParsing).Content
    "$tag serves $sha stamp: $($body.Contains($sha.Substring(0, 7)))"
  }
  foreach ($c in $Cold) {
    $prof = Join-Path $env:TEMP "k1456s6-prof-cold-$c-$(Get-Date -Format HHmmss)"
    "$(Get-Date -Format HH:mm:ss) cold $c"
    node (Join-Path $here "cold1.mjs") "http://localhost:$Port/$c/$ColdLink" $prof (Join-Path $Out "cold-$c.json") 400
    Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue
  }
  if (-not $NoPt) {
    $prof = Join-Path $env:TEMP "k1456s6-prof-pt-$(Get-Date -Format HHmmss)"
    $env:LINK = "A_4"; $env:LOOKS = $Looks; $env:REPS = "$Reps"; $env:WARM = "1"; $env:N = "90"; $env:SIMT = "20"; $env:DSF = "2"
    $log = Join-Path $Out "pt.log"
    "$(Get-Date -Format HH:mm:ss) pt start"
    $args2 = @((Join-Path $s1 "pt.mjs"), $Out, $prof) + ($Tags | ForEach-Object { $tag = ($_ -split "=", 2)[0]; "$tag=http://localhost:$Port/$tag" })
    $p = Start-Process -FilePath node -ArgumentList $args2 -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    if (-not $p.WaitForExit($PtCapMin * 60000)) {
      "  pt KILLED at $PtCapMin min"
      Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
    "$(Get-Date -Format HH:mm:ss) pt done"
    Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
