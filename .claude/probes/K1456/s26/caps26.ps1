# K1456 S26: hold26's pix step on WARM profiles. Four cold-profile captures beside the drag chain and npm test never
# reached a page load in 16 min (05:10, every link, master too); one cold load of master alone took 288 s for its
# 16 programs with one lost context (dragt's warm-up). So: copy a profile drag10 has warmed for both builds, then two
# streams (A_4 then L; D_1 then daily), each on its own copy and port, then cap26's drag shots on a third copy.
# Run under scripts/perf_lock.ps1 (one hold); log in out\caps26.log, captures in K1745\a\out\k26w-<link>, drag in out\dragw.
#   pwsh caps26.ps1 -Base aea11db62 -Chg <short sha> [-Warm $env:TEMP\k26_prof_dragt] [-CapMin 10]
# NOT Start-Job: a node started with Start-Process -NoNewWindow inside a PowerShell job hangs before any output
# (05:30, a bare puppeteer launch: 207 ms from a shell, no output in 30 s from a job), which is why hold26's pix and
# drag captures all came back empty. Each stream is its own hidden pwsh (-Stream), which has a console.
param([Parameter(Mandatory)][string]$Chg, [string]$Base = 'aea11db62', [string]$Warm = "$env:TEMP\k26_prof_dragt", [int]$CapMin = 10,
  [string]$Stream = '', [int]$Port = 0, [string]$Prof = '')
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s26'; $B = "$env:TEMP\k26-b"; $P = "$W\.claude\probes"
$O = "$P\K1456\s26\out"; $log = "$O\caps26.log"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Out-File -Append $log }
$tags = "o=$Base,o2=$Base,s=$Chg"
if ($Stream) {
  foreach ($lk in ($Stream -split ',')) {
    Log "stream $lk start"
    & "$P\K1745\a\cap_a.ps1" -Root $B -Tags $tags -Port $Port -Links $lk -CapMin $CapMin -Prof $Prof -OutName "k26w-$lk" *> "$O\caps26-$lk.log"
    Log "stream $lk end"
  }
  exit 0
}
if (-not (Test-Path $Warm)) { Log "no warm profile $Warm"; exit 1 }
$profs = foreach ($i in 1..3) { $d = "$env:TEMP\k26_prof_w$i"; if (-not (Test-Path $d)) { Copy-Item -LiteralPath $Warm -Destination $d -Recurse -Force }; $d }
Log "profiles copied from $Warm"
$streams = @(@{ links = 'A_4,L'; port = 5980; prof = $profs[0] }, @{ links = 'D_1,daily'; port = 5982; prof = $profs[1] })
$procs = foreach ($s in $streams) {
  Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-File', $PSCommandPath, '-Chg', $Chg, '-Base', $Base,
    '-CapMin', $CapMin, '-Stream', $s.links, '-Port', $s.port, '-Prof', $s.prof }
foreach ($sp in $procs) { $sp.WaitForExit() } # not $p: PowerShell names are case-blind, and $p overwrote $P (05:37)
Log "link captures ended"
& "$P\K1456\s26\cap26.ps1" -Root $B -Tags $tags -Port 5984 -OutName 'dragw' -Prof $profs[2] -CapMin $CapMin *> "$O\caps26-drag.log"
Log "drag shots ended"
"caps26 done"
