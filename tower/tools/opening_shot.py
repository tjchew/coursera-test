from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops
import numpy as np, os, shutil
T='/home/user/coursera-test/tower/'; U='/mnt/user-data/uploads/'
K=2160/1449
S='/tmp/fr/'; D='/tmp/fr2/'
# 3. opening shot: skyline still + cut-out rooftop + stack of floors
sky=Image.open(U+'f5991ab6-image.png').convert('RGB').crop((0,0,1280,440))
s=Image.new('RGB',(1280,720)); top=sky.crop((0,0,1280,6)).resize((1280,280)).filter(ImageFilter.GaussianBlur(3)); s.paste(top,(0,0)); s.paste(sky,(0,280))
s.resize((1920,1080),Image.LANCZOS).save(T+'img/skyline.webp',quality=82)
f1=Image.open(S+'001.png').convert('RGB'); m=Image.new('L',(3200,1800),0); d=ImageDraw.Draw(m); g=lambda *p:d.polygon([(x*2,y*2) for x,y in p],fill=255)
g((225,148),(1376,148),(1420,695),(180,695)); g((228,123),(956,123),(950,149),(240,149))
for x0,x1 in((360,401),(625,660),(888,922)): d.rectangle((x0*2,168,x1*2,250),fill=255)
d.ellipse((918*2,210*2,1430*2,713*2),fill=255)
g((1086,160),(1088,125),(1106,96),(1138,84),(1172,90),(1200,116),(1208,160)); g((1288,690),(1326,690),(1334,832),(1296,832))
g((148,682),(200,672),(364,674),(378,684),(368,864),(130,856)); g((436,785),(606,785),(606,823),(436,823)); g((7,816),(110,808),(1490,808),(1593,816),(1600,872),(1600,900),(0,900),(0,872))
f1.putalpha(m.resize((1600,900),Image.LANCZOS)); f1.save(T+'img/roof.webp',quality=84)
B=Image.new('RGB',(1325,360*7),(226,224,220))
for i in range(7):
    k=round((i+1)/7*239)+1; r=Image.open(D+f'{k:03d}.png').convert('RGB'); yy=74 if i<6 else 68
    if i==0: yy=12
    B.paste(r.crop((0,yy,1600,min(900,yy+770))).resize((1301,360),Image.LANCZOS),(12,i*360))
B=ImageChops.multiply(B,Image.new('RGB',B.size,(240,205,190))); B.resize((884,1680),Image.LANCZOS).save(T+'img/floors.webp',quality=78)
