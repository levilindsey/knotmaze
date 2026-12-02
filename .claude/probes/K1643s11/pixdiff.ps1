# K1643 s11: pixel difference of two same-size PNGs (screenshots of one link from two builds), optionally with a
# diff image (changed pixels red over a dimmed copy of the first).
#   pwsh pixdiff.ps1 -A a.png -B b.png [-Diff d.png] [-Tol 8]
# Prints the share of pixels whose largest channel difference exceeds -Tol (0-255), the mean absolute channel
# difference, and the changed pixels' bounding box. The bottom-left stamp region is masked out (its text differs).
param([Parameter(Mandatory)][string]$A, [Parameter(Mandatory)][string]$B, [string]$Diff = '', [int]$Tol = 8,
  [int]$MaskW = 900, [int]$MaskH = 90)
Add-Type -AssemblyName System.Drawing.Common
if (-not ('PixDiff' -as [type])) {
  Add-Type -ReferencedAssemblies System.Drawing.Common, System.Drawing.Primitives, System.Runtime.InteropServices, System.Private.Windows.GdiPlus, System.Private.Windows.Core -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class PixDiff {
  public static double[] Run(string pa, string pb, string pd, int tol, int maskW, int maskH) {
    using var a = new Bitmap(pa); using var b = new Bitmap(pb);
    if (a.Width != b.Width || a.Height != b.Height) throw new Exception("size differs");
    int w = a.Width, h = a.Height;
    var r = new Rectangle(0, 0, w, h);
    var da = a.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    var db = b.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    var ba = new byte[da.Stride * h]; var bb = new byte[db.Stride * h];
    Marshal.Copy(da.Scan0, ba, 0, ba.Length); Marshal.Copy(db.Scan0, bb, 0, bb.Length);
    a.UnlockBits(da); b.UnlockBits(db);
    long changed = 0, counted = 0; double sum = 0; int x0 = w, y0 = h, x1 = -1, y1 = -1;
    var outb = new byte[ba.Length];
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      int o = y * da.Stride + x * 4;
      bool masked = x < maskW && y >= h - maskH;
      int m = 0;
      for (int c = 0; c < 3; c++) { int d = Math.Abs(ba[o + c] - bb[o + c]); if (d > m) m = d; if (!masked) sum += d; }
      bool ch = !masked && m > tol;
      if (!masked) counted++;
      if (ch) { changed++; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
      byte g = (byte)((ba[o] + ba[o + 1] + ba[o + 2]) / 9);
      outb[o] = ch ? (byte)0 : g; outb[o + 1] = ch ? (byte)0 : g; outb[o + 2] = ch ? (byte)255 : g; outb[o + 3] = 255;
    }
    if (pd.Length > 0) {
      using var d = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      var dd = d.LockBits(r, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      Marshal.Copy(outb, 0, dd.Scan0, outb.Length); d.UnlockBits(dd); d.Save(pd, ImageFormat.Png);
    }
    return new double[] { 100.0 * changed / counted, sum / (counted * 3.0), x0, y0, x1, y1, w, h };
  }
}
'@
}
$r = [PixDiff]::Run((Resolve-Path $A).Path, (Resolve-Path $B).Path, $(if ($Diff) { [IO.Path]::GetFullPath($Diff) } else { '' }), $Tol, $MaskW, $MaskH)
"{0} vs {1}: changed {2:N3} % of pixels (max channel diff > {3}), mean abs diff {4:N3}, box x {5}-{6} y {7}-{8} of {9}x{10}" -f (Split-Path $A -Leaf), (Split-Path $B -Leaf), $r[0], $Tol, $r[1], $r[2], $r[4], $r[3], $r[5], $r[6], $r[7]
