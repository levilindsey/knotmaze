const fs=require('fs');const dir='.claude/probes/K1637/out/base/';
const files=fs.readdirSync(dir).filter(f=>/^join_A_/.test(f));
const tab={};const add=(k,u)=>{tab[k]=tab[k]||[0,0];tab[k][0]++;if(u)tab[k][1]++;};
const cdist=[];
for(const f of files){const S=JSON.parse(fs.readFileSync(dir+f));for(const a of S.arms){if(a.arcW===null||a.kind!=='Th'||a.latDist>0.75)continue;const u=a.arcW<1;const F=a.f;
const bey=F.beyond.split('@');const bk=bey[0]+(bey[1]?(+bey[1]<1.5?'1':'2'):'');const ok=F.opp.split('@');const opk=ok[0]+(ok[1]?(+ok[1]<0.75?'H':+ok[1]<1.5?'1':'2'):'');
add('all',u);add('lat '+a.latDist.toFixed(2),u);add('beyond '+bk,u);add('opp '+opk,u);add('oJ '+(F.oJ<1.5?'<1.5':F.oJ<2.5?'<2.5':F.oJ<9?'<9':'none'),u);add('oX '+(F.oX<1.5?'<1.5':'>=1.5'),u);add('twist '+F.twist,u);add('xAng '+F.xAng,u);add('lean '+(F.lean===null?'n':F.lean<-0.05?'neg':F.lean>0.05?'pos':'0'),u);add('ctrl '+(a.ctrlDist<=2.05?'<=2.05':'>2.05'),u);add('src '+a.src,u);
add('lat×bey '+a.latDist.toFixed(2)+' '+bk,u);add('lat×opp '+a.latDist.toFixed(2)+' '+opk,u);}}
for(const [k,[n,u]] of Object.entries(tab).sort())console.log(k.padEnd(24),String(n).padStart(5),String(u).padStart(4),(100*u/n).toFixed(1)+'%');
