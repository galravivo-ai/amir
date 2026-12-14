from PIL import Image, ImageDraw, ImageFont, ImageChops
import numpy as np, sys
W,H=1080,1920
F='/usr/share/fonts/opentype/inter/'
def font(name,size): return ImageFont.truetype(F+name,size)
# --- logo: dark lines -> alpha
src=Image.open('/tmp/claude-0/-home-user-amir/93988c82-bbdd-5bc2-999a-f02b80c9624b/images/12.jpg').convert('L')
a=np.asarray(src).astype(float)
h,w=a.shape; bg=np.median(a[h//2-40:h//2+40, 60:160])  # beige inside circle
alpha=np.clip((bg-25-a)/(bg-25-30),0,1)
yy,xx=np.mgrid[0:h,0:w]; alpha[(xx-w/2)**2+(yy-h/2)**2>(w/2-25)**2]=0
ys,xs=np.where(alpha>0.3); box=(xs.min()-6,ys.min()-6,xs.max()+6,ys.max()+6)
logo=Image.new('RGBA',(w,h),(0,0,0,0)); logo.putalpha(Image.fromarray((alpha*255).astype('uint8')))
logo=logo.crop(box); logo.save('logo_transparent.png')
def tinted(lg,color):
    c=Image.new('RGBA',lg.size,color+(0,)); c.putalpha(lg.getchannel('A')); return c
def tracked(d,cx,y,text,f,fill,track):
    ws=[d.textlength(ch,font=f) for ch in text]; tot=sum(ws)+track*(len(text)-1); x=cx-tot/2
    for ch,wd in zip(text,ws): d.text((x,y),ch,font=f,fill=fill); x+=wd+track
    return tot
def block(img,top,scale,color,logo_w):
    d=ImageDraw.Draw(img); cx=W/2; s=scale; y=top
    lw=int(430*s)
    tracked(d,cx,y,'DECEMBER SALE',font('Inter-Regular.otf',int(46*s)),color,int(7*s)); y+=int(74*s)
    d.line([(cx-lw/2,y),(cx+lw/2,y)],fill=color,width=2); y+=int(16*s)
    tracked(d,cx,y,'UP TO',font('Inter-Regular.otf',int(26*s)),color,int(6*s)); y+=int(40*s)
    fb=font('InterDisplay-Light.otf',int(190*s)); fo=font('Inter-Regular.otf',int(50*s)); fp=font('InterDisplay-Light.otf',int(100*s))
    wn=d.textlength('50',font=fb); wp=d.textlength('%',font=fp); wo=d.textlength('OFF',font=fo); wr=max(wp,wo)
    x=cx-(wn+12*s+wr)/2
    d.text((x,y),'50',font=fb,fill=color)
    d.text((x+wn+12*s,y+int(22*s)),'%',font=fp,fill=color)
    d.text((x+wn+12*s,y+int(128*s)),'OFF',font=fo,fill=color); y+=int(222*s)
    d.line([(cx-lw/2,y),(cx+lw/2,y)],fill=color,width=2); y+=int(20*s)
    tracked(d,cx,y,'IN STORES',font('Inter-Regular.otf',int(34*s)),color,int(9*s)); y+=int(78*s)
    lg=tinted(logo,color); r=logo_w/lg.width; lg=lg.resize((int(logo_w),int(lg.height*r)),Image.LANCZOS)
    img.alpha_composite(lg,(int(cx-lg.width/2),y)); return y+lg.height
dark=(38,34,30)
ov=Image.new('RGBA',(W,H),(0,0,0,0)); block(ov,150,1.0,dark,330); ov.save('overlay.png')
end=Image.new('RGBA',(W,H),(233,221,210,255)); yb=block(end,400,1.45,dark,560); de=ImageDraw.Draw(end); tracked(de,W/2,yb+70,'MAKLEF 14, HAIFA',font('Inter-Regular.otf',40),dark,8); end.convert('RGB').save('endcard.png')
base=Image.open('test_shot_cream.png').convert('RGBA').resize((W,H),Image.LANCZOS); base.alpha_composite(ov); base.convert('RGB').save('preview_with_text.jpg',quality=90)
