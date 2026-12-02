# K1643 s11 (copy of s9's): substeps a second in the drag, A B B A (t11a: m1 s1 s2 m2) against the master-master control
# (t11b: c1 c2 c3 c4, slots 2 and 3 in the candidate's place), per maze.
#   pwsh drag_ab.ps1 [-Ab out\t11a] [-Ctl out\t11b]
param([string]$Ab = (Join-Path $PSScriptRoot 'out\t11a'), [string]$Ctl = (Join-Path $PSScriptRoot 'out\t11b'))
function Sub([string]$dir, [string]$name) {
  $f = Join-Path $dir "$name.json"
  if (-not (Test-Path $f)) { return $null }
  $d = (Get-Content $f -Raw | ConvertFrom-Json).drag
  if ($null -eq $d) { return $null }
  return [double]$d.substepsPerS
}
function Mean($xs) { $v = @($xs | Where-Object { $null -ne $_ }); if ($v.Count -eq 0) { return $null }; return ($v | Measure-Object -Average).Average }
foreach ($mz in 'A', 'D') {
  $m1 = Sub $Ab "m${mz}1"; $s1 = Sub $Ab "s${mz}1"; $s2 = Sub $Ab "s${mz}2"; $m2 = Sub $Ab "m${mz}2"
  $c1 = Sub $Ctl "c${mz}1"; $c2 = Sub $Ctl "c${mz}2"; $c3 = Sub $Ctl "c${mz}3"; $c4 = Sub $Ctl "c${mz}4"
  $mm = Mean @($m1, $m2); $ss = Mean @($s1, $s2); $co = Mean @($c1, $c4); $ci = Mean @($c2, $c3)
  $r = if ($mm) { $ss / $mm } else { $null }; $rc = if ($co) { $ci / $co } else { $null }
  "{0}: master {1:N1} {2:N1} | yours {3:N1} {4:N1} | yours/master {5:N3} ({6:+0.0;-0.0} %)" -f $mz, $m1, $m2, $s1, $s2, $r, (100 * ($r - 1))
  "{0}: control c1..c4 {1:N1} {2:N1} {3:N1} {4:N1} | slots 2,3 / 1,4 {5:N3} ({6:+0.0;-0.0} %)" -f $mz, $c1, $c2, $c3, $c4, $rc, (100 * ($rc - 1))
}
