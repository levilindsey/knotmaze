# K1456 s1b: time fxc.exe (offline D3DCompile) on ANGLE compiler-input HLSL files (fxcprep.mjs output), one after
# another, and print ms + instruction slots per file. Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1456 s1b" -What "fxc times" -Cmd "& '.claude\probes\K1456\s1\fxct.ps1' -Files out\fx\0.hlsl,out\fx\3.hlsl -Flags /Od -Out out\fx\t1.txt"
param([Parameter(Mandatory)][string[]]$Files, [string]$Flags = "/Od", [Parameter(Mandatory)][string]$Out, [int]$Reps = 1)
$here = $PSScriptRoot
$fxc = 'C:\Program Files (x86)\Windows Kits\10\bin\10.0.19041.0\x64\fxc.exe'
$outP = Join-Path $here $Out
foreach ($r in 1..$Reps) {
  foreach ($f in $Files) {
    $fp = Join-Path $here $f
    $asm = "$fp.$($Flags.TrimStart('/')).asm"
    $t = Measure-Command { & $fxc /nologo /T ps_5_0 /E main $Flags /Fc $asm $fp *> "$fp.log" }
    $slots = (Select-String -Path $asm -Pattern 'approximately (\d+) instruction slots' -ErrorAction SilentlyContinue | Select-Object -First 1).Matches.Groups[1].Value
    $line = "{0,8} ms  {1}  exit {2}  slots {3}  {4}" -f [int]$t.TotalMilliseconds, $Flags, $LASTEXITCODE, $slots, $f
    $line | Add-Content $outP; $line
  }
}
