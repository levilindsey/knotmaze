# grid.py rows.json out_prefix title [cols rows r s]: contact sheets of crops, rows = [{img,x,y,label}]
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
rows=json.load(open(sys.argv[1])); pre=sys.argv[2]; title=sys.argv[3]
cols=int(sys.argv[4]) if len(sys.argv)>4 else 9; nr=int(sys.argv[5]) if len(sys.argv)>5 else 9; r=int(sys.argv[6]) if len(sys.argv)>6 else 16; s=int(sys.argv[7]) if len(sys.argv)>7 else 6
f=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',14); T=2*r*s; G=6; LB=20; cache={}
def img(p):
    if p not in cache: cache[p]=Image.open(os.path.join(p,'gf_b2.png')).convert('RGB')
    return cache[p]
per=cols*nr; pages=(len(rows)+per-1)//per
for pi in range(pages):
    chunk=rows[pi*per:(pi+1)*per]; n=len(chunk); rr=(n+cols-1)//cols
    pg=Image.new('RGB',(cols*(T+G)+G,30+rr*(T+LB+G)),(255,255,255)); d=ImageDraw.Draw(pg); d.text((G,6),f"{title} (page {pi+1}/{pages})",fill=(0,0,0),font=f)
    for i,R in enumerate(chunk):
        im=img(R['img']); X,Y=int(R['x']),int(R['y']); c=Image.new('RGB',(2*r,2*r),(60,60,60))
        x0,y0=max(X-r,0),max(Y-r,0); x1,y1=min(X+r,im.width),min(Y+r,im.height); c.paste(im.crop((x0,y0,x1,y1)),(x0-(X-r),y0-(Y-r)))
        c=c.resize((T,T),Image.NEAREST); cx=G+(i%cols)*(T+G); cy=30+(i//cols)*(T+LB+G)
        pg.paste(c,(cx,cy+LB)); d.text((cx,cy),f"{pi*per+i+1} {R['label']}",fill=(150,0,0),font=f)
    p=f"{pre}_{pi+1}.png"; pg.save(p); print(p,pg.size,n)
