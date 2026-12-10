# K1764 s1 (second round, 2026-12-10): the three desktop checks left unrun, in two perf-lock holds (each under 20 min).
# Call through scripts/perf_lock.ps1. Builds land in <Root>\<sha9> (preview.ps1 -Ref -BuildOnly), SHA-named for cap_a.
#   -Hold A : build master + the change; serve them (5960, 5962); errscan.mjs on both (KHR hidden, A_4); the gfx=nokhr
#             modes load (nokhr_modes.mjs on 5962); stop the servers; npm test + npm run build in this worktree
#   -Hold B : cold first picture with the extension (r11, three fresh profiles per build, interleaved, port 5963), then
#             cap_a on L alone (0 px at rest against master, port 5964, -CapMin 20)
param([Parameter(Mandatory)][ValidateSet("A", "B")][string]$Hold, [Parameter(Mandatory)][string]$Root,
  [string]$MasterRef = "692347c52", [string]$ChangeRef = "e127d462b")
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here "..\..\..")).Path
$probes = Join-Path $here ".."
$out = Join-Path $here "out\s2"; New-Item -ItemType Directory -Force $out | Out-Null
$ts = { Get-Date -Format HH:mm:ss }
$md = Join-Path $Root $MasterRef; $sd = Join-Path $Root $ChangeRef
"$(& $ts) hold $Hold start"
if ($Hold -eq "A") {
  foreach ($ref in @($MasterRef, $ChangeRef)) {
    & (Join-Path $repo "scripts\preview.ps1") -Ref $ref -Root $Root -BuildOnly *> (Join-Path $out "build_$ref.log")
    "$(& $ts) build $ref -> $(Test-Path (Join-Path $Root "$ref\index.html"))"
  }
  $srv = @()
  foreach ($p in @(@(5960, $md), @(5962, $sd))) {
    if (Get-NetTCPConnection -State Listen -LocalPort $p[0] -ErrorAction SilentlyContinue) { "$(& $ts) port $($p[0]) BUSY, refused"; continue }
    $srv += Start-Process -FilePath "npx.cmd" -ArgumentList @("vite", "preview", "--outDir", $p[1], "--host", "127.0.0.1", "--port", $p[0], "--strictPort") `
      -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out "srv_$($p[0]).log") -RedirectStandardError (Join-Path $out "srv_$($p[0]).err")
  }
  $t0 = Get-Date
  while (((Get-Date) - $t0).TotalSeconds -lt 60 -and -not ((Get-NetTCPConnection -State Listen -LocalPort 5960 -ErrorAction SilentlyContinue) -and (Get-NetTCPConnection -State Listen -LocalPort 5962 -ErrorAction SilentlyContinue))) { Start-Sleep -Milliseconds 500 }
  foreach ($p in @(@(5960, $MasterRef), @(5962, $ChangeRef))) {
    $pid2 = (Get-NetTCPConnection -State Listen -LocalPort $p[0] -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
    $cl = if ($pid2) { (Get-CimInstance Win32_Process -Filter "ProcessId=$pid2").CommandLine } else { "" }
    "$(& $ts) port $($p[0]) serves $($p[1]): $($cl -like "*$($p[1])*")"
  }
  $a4 = "?4.FGH1HtvQeDjm6e4BII&snd=none"
  foreach ($c in @(@("m", 5960), @("s", 5962))) {
    $prof = Join-Path $env:TEMP "k1764\prof-err-$($c[0])-$(Get-Date -Format HHmmss)"
    node (Join-Path $here "errscan.mjs") (Join-Path $out "err_$($c[0]).json") $prof "http://127.0.0.1:$($c[1])/$a4" $c[0] *> (Join-Path $out "err_$($c[0]).log")
    "$(& $ts) errscan $($c[0]) exit $LASTEXITCODE"
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
  }
  $prof = Join-Path $env:TEMP "k1764\prof-modes-$(Get-Date -Format HHmmss)"
  node (Join-Path $here "nokhr_modes.mjs") (Join-Path $out "modes") $prof "http://127.0.0.1:5962" *> (Join-Path $out "modes.log")
  "$(& $ts) modes exit $LASTEXITCODE"
  Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
  foreach ($p in @(5960, 5962)) {
    $pid2 = (Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
    if ($pid2) { Stop-Process -Id $pid2 -Force -ErrorAction SilentlyContinue }
  }
  foreach ($s in $srv) { if (-not $s.HasExited) { & taskkill.exe /PID $s.Id /T /F *> $null } }
  Push-Location $repo
  npm.cmd test *> (Join-Path $out "npm_test.log")
  "$(& $ts) npm test exit $LASTEXITCODE"
  npm.cmd run build *> (Join-Path $out "npm_build.log")
  "$(& $ts) npm run build exit $LASTEXITCODE"
  Pop-Location
} else {
  $od = Join-Path $out "cold"
  & (Join-Path $probes "K1456\s11\r11.ps1") -Root $Root -Port 5963 -Tags "m=$MasterRef,s=$ChangeRef" -Runs m:a4,s:a4,m:a4,s:a4,m:a4,s:a4 -Out $od -Cap 120 `
    -Stamp "m=$($MasterRef.Substring(0,7)),s=$($ChangeRef.Substring(0,7))" *> (Join-Path $out "cold.log")
  "$(& $ts) cold exit $LASTEXITCODE"
  $env:XQ = $null
  & (Join-Path $probes "K1745\a\cap_a.ps1") -Root $Root -Tags "m=$MasterRef,s=$ChangeRef" -Port 5964 -Links L -OutName k1764_L -CapMin 20 *> (Join-Path $out "cap_L.log")
  "$(& $ts) cap L exit $LASTEXITCODE"
}
"$(& $ts) hold $Hold end"
$global:LASTEXITCODE = 0
