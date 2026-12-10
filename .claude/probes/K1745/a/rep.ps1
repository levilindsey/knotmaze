# Exact-string replacements: rep.ps1 <file> <pairs.ps1> (a script returning @{old=...; new=...} items); each "old" must occur exactly once (CRLF-agnostic).
param([string]$File, [string]$Pairs)
$t = [IO.File]::ReadAllText($File)
$crlf = $t.Contains("`r`n")
if ($crlf) { $t = $t.Replace("`r`n", "`n") }
$ps = & $Pairs
$i = 0
foreach ($p in $ps) {
  $old = $p.old.Replace("`r`n", "`n"); $new = $p.new.Replace("`r`n", "`n")
  $n = ([regex]::Matches($t, [regex]::Escape($old))).Count
  if ($n -ne 1) { Write-Error "pair $i matched $n times: $($old.Substring(0, [Math]::Min(80, $old.Length)))"; exit 1 }
  $t = $t.Replace($old, $new); $i++
}
if ($crlf) { $t = $t.Replace("`n", "`r`n") }
[IO.File]::WriteAllText($File, $t)
"ok $i"

