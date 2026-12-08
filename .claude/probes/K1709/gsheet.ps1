# K1709: one before | after sheet per golden link from gshots.ps1's pictures: master | new build at x1
# (halved to fit) on top, then one row per x3 crop pair: the most-moved place, plus (user rect) the
# extra crops named in -GurExtra (gshot.mjs's p<k> crops), each labelled.
#   pwsh .claude/probes/K1709/gsheet.ps1            -> out/shots/<link>_sheet.png (stage 2)
#   s2b: -Dir out\shots_s2b -NewName short8 -BaseLabel 'master 58c01b885' -NewLabel 'short8 b4f0a0397'
#        -GurExtra @('p1') -GurExtraLabel @('chosen by eye: ...')
param([string]$Dir = 'out\shots', [string]$NewName = 'gate', [string]$BaseLabel = 'master 5cb5604f6',
  [string]$NewLabel = 'gate 0c691b96d', [string[]]$GurExtra = @(), [string[]]$GurExtraLabel = @())
Add-Type -AssemblyName System.Drawing
$dir = Join-Path $PSScriptRoot $Dir
foreach ($name in @('g7', 'gur')) {
  $rows = @(@{ k = ''; label = 'most-moved place' })
  if ($name -eq 'gur') { for ($i = 0; $i -lt $GurExtra.Count; $i++) { $rows += @{ k = "$($GurExtra[$i])_"; label = $GurExtraLabel[$i] } } }
  $b1 = [System.Drawing.Image]::FromFile((Join-Path $dir "${name}_base_x1.png"))
  $n1 = [System.Drawing.Image]::FromFile((Join-Path $dir "${name}_${NewName}_x1.png"))
  $crops = foreach ($r in $rows) {
    @{ label = $r.label; b = [System.Drawing.Image]::FromFile((Join-Path $dir "${name}_base_$($r.k)x3.png")); n = [System.Drawing.Image]::FromFile((Join-Path $dir "${name}_${NewName}_$($r.k)x3.png")) }
  }
  $w1 = [int]($b1.Width / 2); $h1 = [int]($b1.Height / 2)
  $w3 = $crops[0].b.Width; $h3 = $crops[0].b.Height
  $pad = 8; $lab = 26
  $W = [Math]::Max(2 * $w1, 2 * $w3) + 3 * $pad
  $H = $lab + $h1 + $pad + $crops.Count * ($lab + $h3 + $pad)
  $bmp = New-Object System.Drawing.Bitmap $W, $H
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::FromArgb(40, 40, 40))
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $font = New-Object System.Drawing.Font 'Segoe UI', 13
  $brush = [System.Drawing.Brushes]::White
  $g.DrawString("$name  $BaseLabel (x1)", $font, $brush, $pad, 2)
  $g.DrawString("$name  $NewLabel (x1)", $font, $brush, 2 * $pad + $w1, 2)
  $g.DrawImage($b1, $pad, $lab, $w1, $h1)
  $g.DrawImage($n1, 2 * $pad + $w1, $lab, $w1, $h1)
  $y3 = $lab + $h1 + $pad
  foreach ($c in $crops) {
    $g.DrawString("master (x3 crop, $($c.label))", $font, $brush, $pad, $y3)
    $g.DrawString("$NewName (x3 crop, same world point)", $font, $brush, 2 * $pad + $w3, $y3)
    $g.DrawImage($c.b, $pad, $y3 + $lab, $w3, $h3)
    $g.DrawImage($c.n, 2 * $pad + $w3, $y3 + $lab, $w3, $h3)
    $y3 += $lab + $h3 + $pad
  }
  $out = Join-Path $dir "${name}_sheet.png"
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $b1.Dispose(); $n1.Dispose(); foreach ($c in $crops) { $c.b.Dispose(); $c.n.Dispose() }
  "$out ${W}x${H}"
}
