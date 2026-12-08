import sys
from PIL import Image
o = sys.argv[1]
for tag, name in (("b", "before"), ("f", "after")):
    im = Image.open(f"{o}/{tag}/A_4/gf_b2.png").convert("RGB")
    c = im.crop((1838 - 24, 661 - 20, 1838 + 24, 661 + 28)).resize((48 * 8, 48 * 8), Image.NEAREST)
    c.save(f"{o}/spike_{name}_x8.png")
for tag, name in (("b", "before"), ("f", "after")):
    im = Image.open(f"{o}/{tag}/A_3/gf_b2.png").convert("RGB")
    c = im.crop((1696 - 24, 231 - 20, 1696 + 24, 231 + 28)).resize((48 * 8, 48 * 8), Image.NEAREST)
    c.save(f"{o}/a3_cleanV_{name}_x8.png")
a = Image.open(f"{o}/spike_before_x8.png"); b = Image.open(f"{o}/spike_after_x8.png"); v = Image.open(f"{o}/a3_cleanV_after_x8.png")
s = Image.new("RGB", (384 * 3 + 16, 384), (255, 0, 255)); s.paste(a, (0, 0)); s.paste(b, (392, 0)); s.paste(v, (784, 0)); s.save(f"{o}/spike_vs_cleanV_x8.png")
print("ok")
