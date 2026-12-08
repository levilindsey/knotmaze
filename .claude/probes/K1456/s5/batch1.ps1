# K1456 S5 batch 1: A_4 cold x3 per build (fix first each round), each followed by a warm return on the same profile.
$here = $PSScriptRoot
"cpu before: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
& (Join-Path $here 'ab.ps1') -Builds "f=5976=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\864f06b62","m=5975=C:\Users\lsl\AppData\Local\Temp\k1456s5_b\5f026359b" -Rounds 3 -Tag a4 -Warm
"cpu after: $((Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average) %  $(Get-Date -Format T)"
