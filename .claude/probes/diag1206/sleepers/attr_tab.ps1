# diag1206 sleepers: reduce gesture.ts ATTR=1 outputs to a compact table.
#   pwsh .claude/probes/diag1206/sleepers/attr_tab.ps1 [glob]
param([string]$Glob = ".claude/probes/diag1206/sleepers/out/attr_*.json")
foreach ($f in Get-ChildItem $Glob) {
  $j = Get-Content $f | ConvertFrom-Json
  "== $($f.BaseName): slept $($j.sleptAfter) simAfter $($j.simAfter) maxMove $($j.maxMove) riders $($j.riders) static $($j.contactsStatic) jnSep $($j.jnSep) emergent $($j.emergent) nMoving $($j.nMoving1e3)"
  if ($j.phases) {
    $ph = $j.phases.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }
    "   phases: " + ($ph -join ' ')
  }
  if ($j.movers) {
    foreach ($m in ($j.movers | Select-Object -First 4)) {
      $np = ($m.nearPasses | ForEach-Object { "X$($_.x)$($_.side.Substring(0,1))@$($_.ctrl) lag$($_.lag) jnP$($_.jnP) jnN$($_.jnN) d$($_.dCtrl)" }) -join ' | '
      "   p$($m.p) c$($m.chain):$($m.slot) mv$($m.move2s) J$($m.junc[0])@$($m.junc[1]) X$($m.xing[0])@$($m.xing[1]) :: $np"
    }
  }
}
