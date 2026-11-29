# K1632 s1: paint win1.mts's JSON window as a picture: per pixel the label chain's hue where covered, darkened by ink
# (the field's ink before the look), and a list of the chains with their hue. Optional -Term colors by the winning term.
#   pwsh paintwin.ps1 -In win.json -Out win.png [-Scale 10] [-Term]
param([Parameter(Mandatory)][string]$In, [Parameter(Mandatory)][string]$Out, [int]$Scale = 10, [switch]$Term, [switch]$Gray)
Add-Type -AssemblyName System.Drawing
$j = Get-Content $In -Raw | ConvertFrom-Json
$n = [int](2 * $j.half + 1)
$bmp = [System.Drawing.Bitmap]::new($n * $Scale, $n * $Scale)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$hues = @{}
function HueOf([string]$k) { if (-not $hues.ContainsKey($k)) { $hues[$k] = ($hues.Count * 137.508) % 360 }; return $hues[$k] }
function Rgb([double]$h, [double]$s, [double]$v) {
  $c = $v * $s; $x = $c * (1 - [Math]::Abs((($h / 60) % 2) - 1)); $m = $v - $c
  $r, $gg, $b = switch ([int][Math]::Floor($h / 60) % 6) { 0 { $c, $x, 0 } 1 { $x, $c, 0 } 2 { 0, $c, $x } 3 { 0, $x, $c } 4 { $x, 0, $c } default { $c, 0, $x } }
  return [System.Drawing.Color]::FromArgb([int](255 * ($r + $m)), [int](255 * ($gg + $m)), [int](255 * ($b + $m)))
}
foreach ($c in $j.cells) {
  $ix = $c.px - ($j.cx - $j.half); $iy = $c.py - ($j.cy - $j.half)
  $key = if ($Term) { "$($c.wk):$($c.wa):$($c.wb)" } else { "$($c.chain)" }
  if ($Gray) { $gv = [int](250 - 232 * [Math]::Min(1, [Math]::Max(0, $c.ink))); $col = [System.Drawing.Color]::FromArgb($gv, $gv, $gv) }
  elseif ($Term -and $c.ink -le 0.05) { $col = if ($c.cov -gt 0.5) { [System.Drawing.Color]::FromArgb(235, 235, 235) } else { [System.Drawing.Color]::White } }
  elseif (-not $Term -and $c.cov -le 0.05) { $col = [System.Drawing.Color]::White }
  else {
    $v = if ($Term) { 0.35 + 0.6 * (1 - [Math]::Min(1, $c.ink)) * 0 + 0.55 } else { 0.95 - 0.8 * [Math]::Min(1, $c.ink) }
    $col = Rgb (HueOf $key) $(if ($Term) { 0.85 } else { 0.55 }) $v
  }
  $br = [System.Drawing.SolidBrush]::new($col); $g.FillRectangle($br, $ix * $Scale, $iy * $Scale, $Scale, $Scale); $br.Dispose()
}
$pen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(90, 255, 0, 0), 1)
for ($i = 0; $i -le $n; $i += 10) { $g.DrawLine($pen, $i * $Scale, 0, $i * $Scale, $n * $Scale); $g.DrawLine($pen, 0, $i * $Scale, $n * $Scale, $i * $Scale) }
$bmp.Save($Out)
"origin ($($j.cx - $j.half), $($j.cy - $j.half)), grid 10 px"
foreach ($k in $hues.Keys) { $cnt = @($j.cells | Where-Object { $(if ($Term) { "$($_.wk):$($_.wa):$($_.wb)" } else { "$($_.chain)" }) -eq $k -and $(if ($Term) { $_.ink -gt 0.05 } else { $_.cov -gt 0.05 }) }).Count; "{0,-14} hue {1,5:F0}  {2} px" -f $k, $hues[$k], $cnt }
