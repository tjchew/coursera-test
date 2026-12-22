from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops
import numpy as np, os, shutil
T='/home/user/coursera-test/tower/'; U='/mnt/user-data/uploads/'
K=2160/1449
P={k:ImageOps.exif_transpose(Image.open(U+f+'-image.jpg')).convert('RGB') for k,f in dict(a='e8d4db78',b='19d9d20b',c='ba829dab').items()}
def crop(k,x0,y0,x1,y1): return P[k].crop([round(v*K) for v in (x0,y0,x1,y1)])
# 1. award photos for the page (5:4). Saved without the phone's location data.
for n,(k,b) in dict(young=('a',(345,1070,1075,1654)),top300=('b',(420,1190,1200,1814)),trainer=('c',(515,1230,1135,1726))).items():
    crop(k,*b).resize((900,720),Image.LANCZOS).save(T+f'img/award-{n}.jpg',quality=80)
# 2. the same photos inside the rendered picture frames, tracked through the frames where that wall is visible
S='/tmp/fr/'; D='/tmp/fr2/'; os.makedirs(D,exist_ok=True)
rects=[((733,357,846,518),crop('a',400,1080,1010,1950),None),((873,370,1068,484),crop('b',430,1200,1190,1644),None),((1110,379,1194,498),crop('a',450,1085,745,1503),'o'),((1276,346,1391,507),crop('c',735,1235,1077,1714),None)]
ref=np.asarray(Image.open(S+'103.png').convert('RGB')).astype(np.int16)
X0,X1,Y0,Y1=720,1405,335,525
patch=ref[Y0:Y1,X0:X1]
over=Image.new('RGB',(X1-X0,Y1-Y0)); mask=Image.new('L',over.size,0)
for (x0,y0,x1,y1),im,o in rects:
    w,h=x1-x0,y1-y0; im=ImageOps.fit(im,(w,h),Image.LANCZOS); im=Image.blend(im,Image.new('RGB',(w,h),(196,188,176)),.10)
    m=Image.new('L',(w*4,h*4),0); d=ImageDraw.Draw(m)
    d.ellipse((0,0,w*4-1,h*4-1),fill=255) if o else d.rectangle((8,8,w*4-9,h*4-9),fill=255)
    over.paste(im,(x0-X0,y0-Y0)); mask.paste(m.resize((w,h),Image.LANCZOS),(x0-X0,y0-Y0))
ov=np.asarray(over).astype(np.float32); mk=np.asarray(mask).astype(np.float32)[...,None]/255
n=0
from scipy.ndimage import binary_dilation, gaussian_filter
ins=np.asarray(mask)>0; inn=binary_dilation(ins,iterations=2)
keep=~inn; keep[:, :8]=False
P0=patch.mean(2); 
for f in range(1,241):
    src=S+f'{f:03d}.png'
    if not 78<=f<=146: shutil.copy(src,D+f'{f:03d}.png'); continue
    a=np.asarray(Image.open(src).convert('RGB')).astype(np.int16); G=a.mean(2); best=(-9,0)
    # match picture-frame edges (vertical+horizontal gradients) on the wall, ignoring the glass
    def edges(g): return np.abs(np.diff(g,axis=1))[:-1,:]+np.abs(np.diff(g,axis=0))[:,:-1]
    ep=np.clip(edges(P0),0,60)*keep[:-1,:-1]; ea=np.clip(edges(G[:,X0:X1]),0,60)
    for dy in (range(-Y1+25,900-Y0-25) if f<=132 else [round(-277-9.33*(f-132))]):
        r0=max(0,-(Y0+dy)); r1=min(Y1-Y0-1,899-Y0-dy)
        if r1-r0<25: continue
        p=ep[r0:r1:2,::2]; q=ea[Y0+dy+r0:Y0+dy+r1:2,::2]*keep[r0:r1:2,:-1:2]
        c=2*np.minimum(p,q).sum()/(ep[:, ::2].sum()/2+q.sum()+1)
        if c>best[0]: best=(c,dy,r0,r1)
    c,dy,r0,r1=best
    if c<.12 and f<=132: shutil.copy(src,D+f'{f:03d}.png'); print('none',f,round(c,2)); continue
    r1=min(Y1-Y0,900-Y0-dy)
    seg=a[Y0+dy+r0:Y0+dy+r1,X0:X1].astype(np.float32); kp=keep[r0:r1]
    ref_wall=np.array([np.median(patch[r0:r1][i][kp[i]].mean(1)) for i in range(r1-r0)])
    # rows where a floor slab covers the big picture are bright right across it
    gl=np.median(seg[:,885-X0:1056-X0].mean(2),axis=1); y=np.arange(r0,r1)
    slab=(gl>186)&(y>=370-Y0+1)&(y<484-Y0-1)
    # left/right pictures reach a little beyond the big one, so test them as well
    gr=np.median(seg[:,1284-X0:1384-X0].mean(2),axis=1); slab|=(gr>186)&(y>=347-Y0+1)&(y<507-Y0-1)
    vv=np.ones(len(y),np.float32); w=np.flatnonzero(slab); i0,i1=0,len(y)
    if len(w):
        if f<103: i0=w[-1]+1; vv[:i0]=0
        else: i1=w[0]; vv[i1:]=0
    vis=vv
    chair=(seg[...,0]-seg[...,2]>38)&(np.arange(len(vis))[:,None]+r0>90)   # the leather chair passes in front
    oc=gaussian_filter(binary_dilation(chair,iterations=1).astype(np.float32),.7)
    m=mk[r0:r1]*vv[:,None,None]*(1-oc)[...,None]
    out=a.copy(); out[Y0+dy+r0:Y0+dy+r1,X0:X1]=np.clip(seg*(1-m)+ov[r0:r1]*m,0,255)
    Image.fromarray(out.astype(np.uint8)).save(D+f'{f:03d}.png',compress_level=1); n+=1
    if f%6==0: print(f,dy,round(c,2),i0,i1,len(vis))
print('pasted',n)
