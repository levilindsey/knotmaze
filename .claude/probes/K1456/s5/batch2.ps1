# K1456 S5 batch 2: the fix (g = 1fb887e7e, order sent with the sources) on A_4 cold x3 + warm, then A_4 &am=instant cold x3 per build.
$here = $PSScriptRoot
"cpu before: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
& (Join-Path $here 'ab.ps1') -Builds "g=5977=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\1fb887e7e" -Rounds 3 -Tag a4g -Warm
"cpu mid: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
& (Join-Path $here 'ab.ps1') -Builds "g=5977=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\1fb887e7e","m=5975=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\5f026359b" -Rounds 3 -Tag inst -Link "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&am=instant"
"cpu after: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
