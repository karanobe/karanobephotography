# Cuts the sky out of the hero photograph and grades the land for four times of day.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); W,H = im.size; k = W/1500
a = np.asarray(im).astype(np.float32)/255
def mask(poly, blur):
    m = Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in poly],fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur*k))).astype(np.float32)/255
ridge=[(-20,318),(150,318),(230,317),(262,321),(300,320),(372,316),(440,319),(500,317),(576,315),(590,321),(612,329),(680,327),(740,323),(790,327),(850,330),(1000,330),(1100,331),(1250,334),(1330,333),(1420,330),(1520,331)]
land = mask(ridge+[(1520,1020),(-20,1020)],1.6)
fg = mask([(-20,428),(120,434),(250,434),(350,446),(356,404),(362,390),(374,389),(389,396),(398,414),(400,442),(470,505),(545,516),(548,560),(612,590),(648,650),(660,700),(722,770),(730,820),(890,915),(960,1020),(-20,1020)],2)
lum = lambda x:(x*[.2126,.7152,.0722]).sum(-1,keepdims=True)
yy = np.mgrid[0:H,0:W][0]/k; xx=np.mgrid[0:H,0:W][1]/W
depth = np.clip((yy-316)/110,0,1)[...,None]
f = fg[...,None]
def grade(mul,sat,gamma,haze,hs,fgmul=(1,1,1),side=0):
    x = np.clip(a,0,1)**gamma
    l = lum(x); x = l+(x-l)*sat
    x = x*np.array(mul)
    x = x*(1-f)+x*np.array(fgmul)*f
    if side: x = x*(1+side*(xx[...,None]-.35)*(1-f*.5))
    h = hs*(1-depth)**1.7*(1-f)
    return np.clip(x*(1-h)+np.array(haze)*h,0,1)
hx=lambda s:[int(s[i:i+2],16)/255 for i in (1,3,5)]
G={
 'dawn': grade((.86,.70,.76),.62,1.25,hx('#f6c6b4'),.92,(.92,.92,1.0)),
 'noon': grade((1.02,1.0,.98),1.0,1.0,hx('#d9e4ea'),.75),
 'gold': grade((1.10,.80,.58),.86,1.42,hx('#ffbf78'),.95,(1.10,1.02,.90),.35),
 'night':grade((.24,.29,.52),.35,1.3,hx('#2f3566'),.95,(1.1,1.08,1.05)),
}
top=int(306*k)
for n,x in G.items():
    p=Image.fromarray((x[top:]*255).round().astype(np.uint8))
    for w in (2400,1800,1200):
        q=p.resize((w,round(p.height*w/W)),Image.LANCZOS)
        q.save(f'{out}/land-{n}-{w}.avif',quality=50,speed=6)
        if w==1200: q.save(f'{out}/land-{n}-{w}.webp',quality=72,method=6)
# One shared mask, so stacked layers never add up along the ridge.
m=np.dstack([np.ones_like(a),land])[top:]
Image.fromarray((m*255).round().astype(np.uint8),'RGBA').resize((1800,round((H-top)*1800/W)),Image.LANCZOS).save(f'{out}/mask.webp',quality=1,alpha_quality=90,method=6)
print(p.size)

# Clouds: how much brighter (redder) each sky pixel is than the clear sky in its row.
sky = a[:int(305*k)]
r = sky[...,0]
clear = np.percentile(r,18,axis=1); ker=np.ones(61)/61
clear = np.convolve(np.pad(clear,30,mode='edge'),ker,'valid')[:,None]
al = np.clip((r-clear-.05)/(.97-clear),0,1)**.8
yy2 = np.linspace(0,1,al.shape[0])[:,None]
al = al*np.clip(yy2/.12,0,1)*np.clip((1-yy2)/.35,0,1)
xx2 = np.linspace(0,1,al.shape[1])[None]
al = al*np.clip(xx2/.06,0,1)*np.clip((1-xx2)/.06,0,1)
c = Image.fromarray((np.dstack([np.ones_like(sky),al])*255).astype(np.uint8),'RGBA').filter(ImageFilter.GaussianBlur(1.5))
c.resize((1300,round(c.height*1300/W)),Image.LANCZOS).save(f'{out}/clouds.webp',quality=40,alpha_quality=45,method=6)
