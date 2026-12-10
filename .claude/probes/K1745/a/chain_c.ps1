# K1745 a: the holds after the first pixel A/B, each its own scripts/perf_lock.ps1 call (the lock is released
# between them): the D_1 and daily pixel A/B (cap_a.ps1), batch_b.ps1 (the long frame capture, the faults, the
# shots), then npm test. Outputs in out/<name>.txt. Run from the worktree root.
#   & .claude\probes\K1745\a\chain_c.ps1 -Root <builds> -Master <sha> -Change <sha>
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$Master, [Parameter(Mandatory)][string]$Change)
$here = $PSScriptRoot
$out = Join-Path $here "out"
$o = "claude K1745 a"
pwsh scripts/perf_lock.ps1 -Owner $o -What "pixel A/B D_1,daily (cap_a)" -Cmd "& '$here\cap_a.ps1' -Root '$Root' -Tags m=$Master,m2=$Master,s=$Change -Links D_1,daily -OutName capDD -CapMin 15" *> (Join-Path $out "capDD.txt")
"$(Get-Date -Format HH:mm:ss) capDD exit $LASTEXITCODE"
pwsh scripts/perf_lock.ps1 -Owner $o -What "fl capture, gfx faults, shots (batch_b)" -Cmd "& '$here\batch_b.ps1' -Root '$Root' -Sha $Change" *> (Join-Path $out "batch_b.txt")
"$(Get-Date -Format HH:mm:ss) batch_b exit $LASTEXITCODE"
pwsh scripts/perf_lock.ps1 -Owner $o -What "npm test (K1745 a)" -Cmd "npm.cmd test" *> (Join-Path $out "npmtest.txt")
"$(Get-Date -Format HH:mm:ss) npmtest exit $LASTEXITCODE"
exit 0
