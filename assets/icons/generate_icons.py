"""JAADUGAR PWA icons generator (wizard hat). Run: python3 generate_icons.py"""
from PIL import Image, ImageDraw
import math, os
OUT = os.path.dirname(os.path.abspath(__file__))

def star(d, cx, cy, r, color):
    pts=[]
    for i in range(8):
        ang=math.pi/4*i - math.pi/2
        rad=r if i%2==0 else r*0.38
        pts.append((cx+rad*math.cos(ang), cy+rad*math.sin(ang)))
    d.polygon(pts, fill=color)

def draw(size, scale=1.0):
    S=1024
    img=Image.new("RGB",(S,S),(7,3,15)); d=ImageDraw.Draw(img,"RGBA")
    # glow
    for r in range(430,80,-10):
        d.ellipse([512-r,470-r,512+r,470+r], fill=(124,58,237,3))
    c=512; k=scale
    def X(x): return c+(x-512)*k
    def Y(y): return 512+(y-512)*k
    # hat body
    d.polygon([(X(650),Y(120)),(X(560),Y(170)),(X(450),Y(300)),(X(370),Y(520)),(X(335),Y(720)),(X(700),Y(720)),(X(665),Y(520)),(X(585),Y(350)),(X(680),Y(260))], fill=(124,58,237,255))
    d.polygon([(X(450),Y(300)),(X(370),Y(520)),(X(335),Y(720)),(X(450),Y(720)),(X(450),Y(520)),(X(520),Y(330))], fill=(255,255,255,34))
    # band + buckle
    d.polygon([(X(350),Y(610)),(X(685),Y(610)),(X(700),Y(720)),(X(335),Y(720))], fill=(219,39,119,255))
    d.rounded_rectangle([X(470),Y(632),X(565),Y(700)], radius=int(18*k), outline=(251,191,36,255), width=max(4,int(22*k)))
    # brim
    d.ellipse([X(150),Y(680),X(875),Y(815)], fill=(76,29,149,255))
    d.ellipse([X(215),Y(688),X(810),Y(778)], fill=(139,92,246,120))
    # moon
    d.ellipse([X(545),Y(215),X(645),Y(315)], fill=(251,191,36,255))
    d.ellipse([X(580),Y(200),X(675),Y(300)], fill=(124,58,237,255))
    star(d,X(455),Y(430),58*k,(255,255,255,255))
    star(d,X(590),Y(520),42*k,(249,168,212,255))
    star(d,X(405),Y(545),34*k,(251,191,36,255))
    star(d,X(205),Y(230),34*k,(233,213,255,255))
    star(d,X(815),Y(330),28*k,(244,114,182,255))
    return img.resize((size,size), Image.LANCZOS)

for name,size,scale in [("icon-192.png",192,1.0),("icon-512.png",512,1.0),("maskable-512.png",512,0.78),("apple-touch-icon.png",180,1.0)]:
    draw(size,scale).save(os.path.join(OUT,name))
    print(name,size)
