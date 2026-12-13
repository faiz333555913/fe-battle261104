import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
names=[("01_normal","normal"),("02_maidoari","wink"),("03_irasshai","smile"),("04_renseichu","serious"),("05_komarigao","trouble")]
imgs=[np.asarray(Image.open(f"{src}/{a}.png").convert("RGB")).astype(int) for a,_ in names]
# find grid offset: minimize variance within 10x10 blocks
def cost(a,ox,oy):
    b=a[oy:oy+940,ox:ox+940].reshape(94,10,94,10,3)
    return b.var(axis=(1,3)).sum()
a=imgs[0]
best=min(((cost(a,ox,oy),ox,oy) for ox in range(10) for oy in range(10)))
print("offset",best)
_,ox,oy=best
def down(a):
    # mode per block (by rounding colors), blocks start at ox-10.. cover 96
    res=np.zeros((96,96,3),int)
    pad=np.pad(a,((10,10),(10,10),(0,0)),mode='edge')
    for by in range(96):
        for bx in range(96):
            y0=oy+10+(by*10)-(10 if oy>4 else 0); x0=ox+10+(bx*10)-(10 if ox>4 else 0)
            blk=pad[y0+2:y0+8,x0+2:x0+8].reshape(-1,3)
            q=(blk//8)
            keys,inv,cnt=np.unique(q,axis=0,return_inverse=True,return_counts=True)
            k=cnt.argmax(); res[by,bx]=blk[inv.ravel()==k].mean(0)
    return res
smalls=[down(a) for a in imgs]
def ismag(p): r,g,b=p[...,0],p[...,1],p[...,2]; return (r>150)&(b>150)&(g<110)&(abs(r-b)<90)
masks=[ismag(s) for s in smalls]
# shared palette from non-magenta pixels
allpx=np.concatenate([s[~m] for s,m in zip(smalls,masks)]).astype(np.uint8)
pimg=Image.fromarray(allpx.reshape(1,-1,3))
forced=np.array([[255,215,107],[196,140,58],[232,215,172],[252,247,238],[252,213,176],[217,59,59],[170,205,225]])
# exclude pixels close to forced colors from kmeans
dd=((allpx[:,None,:].astype(int)-forced[None])**2).sum(-1).min(1)
rest=allpx[dd>22**2]
pal=Image.fromarray(rest.reshape(1,-1,3)).quantize(colors=9,method=0,kmeans=5)
palette=np.vstack([np.array(pal.getpalette()[:27]).reshape(9,3),forced])
print(palette.tolist())
import os; os.makedirs(out,exist_ok=True)
for (a,n),s,m in zip(names,smalls,masks):
    d=((s[:,:,None,:]-palette[None,None])**2).sum(-1); idx=d.argmin(-1)
    rgb=palette[idx].astype(np.uint8); rgb[m]=0
    alpha=np.where(m,0,255).astype(np.uint8)
    Image.fromarray(np.dstack([rgb,alpha]),"RGBA").save(f"{out}/shop_f_{n}.png",optimize=True)
    big=Image.fromarray(np.dstack([rgb,alpha]),"RGBA").resize((384,384),Image.NEAREST)
    bg=Image.new("RGBA",big.size,(26,35,64,255)); bg.alpha_composite(big); bg.save(f"/tmp/v205/prev_{n}.png")
