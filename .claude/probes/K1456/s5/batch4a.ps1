# K1456 S5 batch 4a: A_4 cold, the fix and master interleaved (-Pairs rounds, Tag a4x), then the reveal-end
# capture on MASTER (a fresh profile; its look swaps in at the reveal's end: the first-use gap to compare).
param([int]$Pairs = 2)
$here = $PSScriptRoot
$wt = (Resolve-Path "$here\..\..\..\..").Path
"cpu before: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
if ($Pairs -gt 0) { & (Join-Path $here 'ab.ps1') -Builds "g=5977=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\1fb887e7e","m=5975=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\5f026359b" -Rounds $Pairs -Tag a4x }
"cpu mid: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
$prof = Join-Path $env:TEMP "k1456s5-prof-revcapm"
if (Test-Path $prof) { "profile $prof exists: revcap skipped" }
elseif (Get-NetTCPConnection -LocalPort 5978 -State Listen -ErrorAction SilentlyContinue) { "port 5978 busy: revcap skipped" } else {
  $srv = Start-Process node -ArgumentList @((Join-Path $wt "node_modules\vite\bin\vite.js"), "preview", "--outDir", "C:\Users\lsl\AppData\Local\Temp\k1456s5_b\5f026359b", "--port", "5978", "--strictPort") -WorkingDirectory $wt -PassThru -WindowStyle Hidden
  Start-Sleep 4
  try {
    $own = (Get-NetTCPConnection -LocalPort 5978 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
    if ($own -ne $srv.Id) { "listener on 5978 is not my server ($own vs $($srv.Id))" } else {
      node (Join-Path $here "revcap.mjs") "http://localhost:5978/?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&prp=off&fw=0&bg=none&snd=none" $prof (Join-Path $here "out\revcapm") 420
    }
  } finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
}
"cpu after: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
