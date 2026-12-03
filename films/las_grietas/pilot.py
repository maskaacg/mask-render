#!/usr/bin/env python3
"""Las grietas de mi castillo: pilot with procedural, articulated 2.5D paper puppets.
No paid APIs, no external imagery, no publishing. Requires Pillow and ffmpeg.
"""
import argparse, math, os, subprocess, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W,H=960,540
FPS=12
INK=(27,22,34); SKY=(39,37,62); PAPER=(203,180,146)
def poly(d,pts,fill,outline=INK,width=3):
    d.polygon([(int(x),int(y)) for x,y in pts],fill=fill)
    d.line([(int(x),int(y)) for x,y in pts+[pts[0]]],fill=outline,width=width,joint="curve")
def ellipse(d,bb,fill,outline=INK,width=3):d.ellipse(tuple(map(int,bb)),fill=fill,outline=outline,width=width)
def line(d,pts,fill,width):d.line([(int(x),int(y)) for x,y in pts],fill=fill,width=width,joint="curve")
def puppet(d,t):
    # hinged torso, moving limbs and face, deliberately stylized paper silhouette
    bob=3*math.sin(t*2.2); x=474+10*math.sin(t*.35); y=335+bob
    line(d,[(x-12,y+54),(x-22+5*math.sin(t*2),y+105)],INK,12)
    line(d,[(x+12,y+54),(x+18-5*math.sin(t*2),y+105)],INK,12)
    poly(d,[(x-26,y-10),(x+27,y-10),(x+31,y+60),(x-28,y+60)],(60,48,66))
    line(d,[(x-24,y),(x-43+7*math.sin(t*1.3),y+40)],(58,45,63),12)
    line(d,[(x+25,y),(x+43-7*math.sin(t*1.3),y+35)],(58,45,63),12)
    ellipse(d,(x-24,y-62,x+24,y-9),(182,137,111))
    for k in range(7):
        a=k*math.pi/6
        ellipse(d,(x-24+18*math.cos(a),y-66-8*math.sin(a),x-7+18*math.cos(a),y-49-8*math.sin(a)),(29,25,32),width=2)
    ellipse(d,(x+4,y-42,x+8,y-38),INK,width=1)
    line(d,[(x+3,y-28),(x+13,y-27)],INK,2)
def draw_frame(t):
    im=Image.new("RGB",(W,H),SKY);d=ImageDraw.Draw(im)
    # moving cloud and moon; distinct parallax planes
    ellipse(d,(680,55,765,140),(197,177,151),width=4)
    for k in range(5):
        cx=(130+k*230+14*t*(.5+k*.12))%1250-130
        poly(d,[(cx,100+k%3*30),(cx+60,80+k%3*30),(cx+145,105+k%3*30),(cx+80,125+k%3*30)],(60,57,79),width=2)
    # layered paper mountains
    for layer in range(3):
        shift=math.sin(t*.22)*(layer+1)*7
        pts=[(-20,H),(0,290+layer*55)]
        pts += [(i*125+shift,290+layer*55+45*math.sin(i*1.7+layer)) for i in range(9)]
        pts += [(W+20,H)]
        poly(d,pts,[(64,62,81),(80,74,87),(103,91,93)][layer],width=3)
    # castle exterior with cracks, windows, turrets
    poly(d,[(230,190),(730,190),(730,515),(230,515)],(120,105,109))
    for x in [220,345,610,720]:
        poly(d,[(x,158),(x+62,158),(x+62,460),(x,460)],(109,93,105))
        poly(d,[(x-12,158),(x+31,104),(x+75,158)],(65,49,66))
    for x in [275,590]:
        poly(d,[(x,255),(x+65,255),(x+65,335),(x,335)],(42,36,55))
    # central balcony window and puppet
    poly(d,[(415,250),(545,250),(545,455),(415,455)],(35,32,49))
    puppet(d,t)
    poly(d,[(400,436),(559,436),(559,464),(400,464)],(81,69,75))
    for x,y in [(320,220),(610,382),(350,408)]:
        line(d,[(x,y),(x+12,y+18),(x+2,y+39),(x+19,y+54)],(49,39,50),3)
    # animated foreground tree, foreground layer
    sway=7*math.sin(t*.8)
    line(d,[(70,550),(100+sway,305),(60+sway,175)],(29,24,34),24)
    for k in range(6):
        a=k*math.pi/3
        line(d,[(93+sway,305),(93+sway+100*math.cos(a),250+75*math.sin(a))],(29,24,34),11)
    # rain falls, not a static texture
    rng=random.Random(44)
    for i in range(120):
        x=rng.randrange(W); y=(rng.randrange(H)+t*(160+i%9*7))%H
        line(d,[(x,y),(x-5,y+14)],(149,155,177),1)
    # foreground dark paper vignette strips
    poly(d,[(0,490),(170,468),(350,510),(550,478),(800,505),(960,478),(960,540),(0,540)],(30,27,40),width=2)
    return im

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--seconds",type=int,default=18)
    p.add_argument("--output",default="out/las_grietas_piloto.mp4")
    a=p.parse_args()
    os.makedirs(os.path.dirname(a.output) or ".",exist_ok=True)
    cmd=["ffmpeg","-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-c:v","libx264","-preset","veryfast","-crf","23","-pix_fmt","yuv420p","-movflags","+faststart",a.output]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    try:
        for i in range(a.seconds*FPS):
            proc.stdin.write(draw_frame(i/FPS).tobytes())
    finally:
        proc.stdin.close()
    if proc.wait()!=0:raise RuntimeError("ffmpeg failed")
    print("Created:",a.output)
if __name__=="__main__":main()
