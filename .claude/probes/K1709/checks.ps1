# K1709 stage 3: the five quick checks of a candidate, in parallel (about a minute).
#   pwsh -NoProfile -File .claude/probes/K1709/checks.ps1 -Root <worktree> -Tag <t> [-NoSw]
# fresh19 / fresh31: the brief's two drags, run on from the release (sleep time or null, mv).
# sw19 / sw31: the same drags with the ownership rule off (OWN0) to sim 15, then on (needs hooks -On).
# torn: weld_anneal's ?31 R3 F50 case (slept, torn crossings; master 6.48 / 0).
# Outputs: .claude/probes/K1709/out/s3/<Tag>_<case>.txt; prints each one's first line.
param([string]$Root = (Get-Location).Path, [string]$Tag = 'x', [switch]$NoSw)
$out = Join-Path $Root '.claude/probes/K1709/out/s3'
$cases = @(
  @{ n = 'fresh19'; g = '3.5:40'; own0 = ''; a = @('.claude/probes/K1709/s3.ts', '?19&gs=6', '0.04', 'sw:none', '45') },
  @{ n = 'fresh31'; g = '3.5:30'; own0 = ''; a = @('.claude/probes/K1709/s3.ts', '?31&gs=6', '0.04', 'sw:none', '45') },
  @{ n = 'torn'; g = ''; own0 = ''; a = @('.claude/probes/K1709/torn.ts', '?31&gs=6', '3:50') }
)
if (-not $NoSw) {
  $cases += @{ n = 'sw19'; g = '3.5:40'; own0 = '1'; a = @('.claude/probes/K1709/s3.ts', '?19&gs=6', '15', 'sw:own', '45') }
  $cases += @{ n = 'sw31'; g = '3.5:30'; own0 = '1'; a = @('.claude/probes/K1709/s3.ts', '?31&gs=6', '15', 'sw:own', '45') }
}
$jobs = foreach ($c in $cases) {
  Start-Job -ArgumentList $Root, $out, $Tag, $c.n, $c.g, $c.own0, $c.a -ScriptBlock {
    param($r, $o, $t, $n, $g, $own0, $a)
    Set-Location $r
    if ($g) { $env:GEST = $g } else { $env:GEST = $null }
    if ($own0) { $env:OWN0 = $own0 } else { $env:OWN0 = $null }
    & node scripts/run_node.mjs @a *> (Join-Path $o "${t}_$n.txt")
  }
}
$jobs | Wait-Job | Out-Null
$jobs | Remove-Job
foreach ($c in $cases) {
  $f = Join-Path $out "$($Tag)_$($c.n).txt"
  $l = (Get-Content $f -TotalCount 1)
  "$($c.n): $l"
}
