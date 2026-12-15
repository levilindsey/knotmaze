# K1805 s9d (fb9d.ps1): s8's fallback and loss probes on one build, in one perf-lock hold.
#   1. s8 fbhold8.ps1 under gfb=wgpu: gl (no key), wg (the key alone) and the gfw= faults, cold, a fresh profile per
#      load. Since s9d a gfb=wgpu load never writes the record: every line must read `rec no`.
#   2. fbhold8.ps1 with gfb=auto first in the link (parseGfbKey reads the first gfb): a fault under auto falls back
#      and remembers (`rec yes`); rgba under auto runs WebGPU (`rec no`: a success writes nothing on a fresh profile).
#   3. s8 loss8.ps1: destroy + uncaptured on the daily, a move after each, the recovered device's route.
# s8's kits read builds from $env:TEMP\k1805s8-b, so the build is copied there from $env:TEMP\k1805s7-b first.
# Outputs: s8\out\<Tag>_wgpu, <Tag>_auto, <Tag>_loss (untracked).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s9d agent' -What 's9d fallbacks' -Cmd "& '<this>' -Chg <sha>"
param([Parameter(Mandatory)][string]$Chg, [int]$Rounds = 2, [string]$Tag = 'fb9d',
  [string]$Kinds = 'gl+wg+noad+limit+fmt+rgba+pipe+hang+ctx', [string]$AutoKinds = 'noad+rgba')
$S8 = Join-Path $PSScriptRoot '..\s8'
$src = Join-Path $env:TEMP "k1805s7-b\$Chg"
$dst = Join-Path $env:TEMP "k1805s8-b\$Chg"
if (-not (Test-Path "$dst\index.html")) {
  if (-not (Test-Path "$src\index.html")) { "no build $src"; exit 2 }
  Copy-Item -Recurse $src $dst
}
$t0 = Get-Date
& (Join-Path $S8 'fbhold8.ps1') -Chg $Chg -Rounds $Rounds -Kinds $Kinds -Shots all -Tag "${Tag}_wgpu" -BudgetMin 12
& (Join-Path $S8 'fbhold8.ps1') -Chg $Chg -Rounds 1 -Kinds $AutoKinds -Shots all -Tag "${Tag}_auto" `
  -Link '?4.FGH1HtvQeDjm6e4BII&snd=none&gfb=auto' -BudgetMin 4
& (Join-Path $S8 'loss8.ps1') -Chg $Chg -Tag "${Tag}_loss"
"fb9d end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
exit 0
