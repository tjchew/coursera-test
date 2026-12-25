from PIL import Image, ImageDraw, ImageFont
W,H,S=1600,900,2
import os
im=Image.new("RGB",(W*S,H*S),"#2a1a1d")
BG="img/buy-condo-bg.jpg"  # optional photo of a residential area; darkened under the text
if os.path.exists(BG):
    ph=Image.open(BG).convert("RGB"); r=max(W*S/ph.width,H*S/ph.height); ph=ph.resize((int(ph.width*r),int(ph.height*r)),Image.LANCZOS)
    ph=ph.crop(((ph.width-W*S)//2,(ph.height-H*S)//2,(ph.width-W*S)//2+W*S,(ph.height-H*S)//2+H*S))
    im=Image.blend(ph,Image.new("RGB",im.size,"#2a1a1d"),0.78)
d=ImageDraw.Draw(im)
F=lambda n,w="Bold":ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf",n*S)
d.text((90*S,95*S),"BUY THE CONDO FIRST?",font=F(30),fill="#FFA2B6")
d.text((90*S,160*S),"S$400,000",font=F(150,"ExtraBold"),fill="#EFB11D")
d.text((90*S,350*S),"ABSD on a S$2m condo,",font=F(50,"SemiBold"),fill="#ffffff")
d.text((90*S,414*S),"refunded only if the HDB",font=F(50,"SemiBold"),fill="#ffffff")
d.text((90*S,478*S),"is sold in time",font=F(50,"SemiBold"),fill="#ffffff")
# timeline
x0,x1,y=90,1510,720
d.line([(x0*S,y*S),(x1*S,y*S)],fill="#6a3d45",width=8*S)
d.line([(x0*S,y*S),(1020*S,y*S)],fill="#EFB11D",width=8*S); d.line([(1020*S,y*S),(1480*S,y*S)],fill="#E43D12",width=8*S)
pts=[(x0,"Book","Mar 2027","#FFA2B6"),(1020,"TOP","est. mid 2030","#EFB11D"),(1480,"Sell by","6 months later","#E43D12")]
for x,a,b,c in pts:
    d.ellipse([(x-14)*S,(y-14)*S,(x+14)*S,(y+14)*S],fill=c)
    d.text((x*S,(y-90)*S),a,font=F(34),fill="#ffffff",anchor="ls" if x<1400 else "rs")
    d.text((x*S,(y+34)*S),b,font=F(26,"Medium"),fill="#e9cfd3",anchor="la" if x<1400 else "ra")
d.text((90*S,820*S),"Illustration for a Singapore Citizen couple. TOP date assumed. Photo: Orderinchaos, CC BY-SA 4.0",font=F(22,"Medium"),fill="#a88a90")
im=im.resize((W,H),Image.LANCZOS); im.save("img/buy-condo-before-selling-hdb-cover.jpg",quality=86)
