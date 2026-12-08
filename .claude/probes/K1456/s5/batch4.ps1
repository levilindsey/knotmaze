# K1456 S5 batch 4: A_4 cold, two more rounds with the fix and master interleaved (-Pairs), then the pixel A/B (px.ps1 parts given by -Only): m = master, m2 = master again (control), b = the fix 1fb887e7e.
param([string]$Only = "warm,fill,border", [int]$Pairs = 0, [string]$FillLinks = "A_4,L")
$here = $PSScriptRoot
$wt = (Resolve-Path "$here\..\..\..\..").Path
$vite = Join-Path $wt "node_modules\vite\bin\vite.js"
"cpu before: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
if ($Pairs -gt 0) { & (Join-Path $here 'ab.ps1') -Builds "g=5977=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\1fb887e7e","m=5975=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\5f026359b" -Rounds $Pairs -Tag a4x; "cpu mid: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"; Start-Sleep 3 }
foreach ($pt in 5975, 5976) { if (Get-NetTCPConnection -LocalPort $pt -State Listen -ErrorAction SilentlyContinue) { "port $pt busy: refused"; exit 2 } }
$s1 = Start-Process node -ArgumentList @($vite, "preview", "--outDir", "C:\Users\lsl\AppData\Local\Temp\k1456s5_b\5f026359b", "--port", "5975", "--strictPort") -WorkingDirectory $wt -PassThru -WindowStyle Hidden
$s2 = Start-Process node -ArgumentList @($vite, "preview", "--outDir", "C:\Users\lsl\AppData\Local\Temp\k1456s5_b\1fb887e7e", "--port", "5976", "--strictPort") -WorkingDirectory $wt -PassThru -WindowStyle Hidden
Start-Sleep 4
try { & (Join-Path $here 'px.ps1') -M "http://localhost:5975" -B "http://localhost:5976" -Only $Only -FillLinks $FillLinks }
finally { Stop-Process -Id $s1.Id, $s2.Id -Force -ErrorAction SilentlyContinue }
"cpu after: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"

