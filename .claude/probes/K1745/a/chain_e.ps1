# K1745 a: chain_c reordered after capAL ran past its cap on L: batch_b.ps1 (the long frame capture, the faults, the
# shots), npm test, then the L, D_1 and daily pixel A/B with tags m and s only (A_4's and L's m-vs-m2 controls were
# 0 px masked). Each its own scripts/perf_lock.ps1 call. Outputs in out/<name>.txt. Run from the worktree root.
#   & .claude\probes\K1745\a\chain_e.ps1 -Root <builds> -Master <sha> -Change <sha>
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$Master, [Parameter(Mandatory)][string]$Change)
$here = $PSScriptRoot
$out = Join-Path $here "out"
$o = "claude K1745 a"
pwsh scripts/perf_lock.ps1 -Owner $o -What "fl capture, gfx faults, shots (batch_b)" -Cmd "& '$here\batch_b.ps1' -Root '$Root' -Sha $Change" *> (Join-Path $out "batch_b.txt")
"$(Get-Date -Format HH:mm:ss) batch_b exit $LASTEXITCODE"
pwsh scripts/perf_lock.ps1 -Owner $o -What "npm test (K1745 a)" -Cmd "npm.cmd test" *> (Join-Path $out "npmtest.txt")
"$(Get-Date -Format HH:mm:ss) npmtest exit $LASTEXITCODE"
pwsh scripts/perf_lock.ps1 -Owner $o -What "pixel A/B L,D_1,daily (cap_a)" -Cmd "& '$here\cap_a.ps1' -Root '$Root' -Tags m=$Master,s=$Change -Links L,D_1,daily -OutName capLD -CapMin 19" *> (Join-Path $out "capLD.txt")
"$(Get-Date -Format HH:mm:ss) capLD exit $LASTEXITCODE"
exit 0
