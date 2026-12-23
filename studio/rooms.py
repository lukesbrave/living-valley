"""Dollhouse reveal and the carpentry shared by four miniature interiors."""
import bpy as b
from math import sin,cos,pi,tau
from random import Random
from cottages import Builder, V, M, clamp, obj, mat, col, rot, offset, pop
import workrooms, parlours, snugs

def shade(c):
    if c.startswith('+'):return mat(c[1:],0,2.27,.32)
    return mat(c,7 if c in ('633923','6c3f2a','69351e','a45b34','764328','985d35') else 0,0,.55)
class Room:
    def __init__(self,model,side,origin,w):
        self.w=w
        self.model=model
        self.B=B=Builder()
        B.home=B.T=model.home@offset(origin)
        self.base=origin[2]
        self.side=side
        self.part('Joinery',.12)
    def part(self,name,start,duration=.14,base=0,lift=0):
        self.B.part(name,start,duration,base+self.base,lift)
    def box(self,p,size,c,bevel=.014,rotation=None):
        self.B.box(p,size,shade(c),min(bevel,min(size)*.44,.095),rotation)
    def beam(self,p,q,width,c,d=None,bevel=.008):
        self.B.beam(p,q,width,shade(c),d,bevel)
    def tube(self,p,q,radius,c,r2=None,N=16):
        self.B.tube(p,q,radius,shade(c),r2,N)
    def ball(self,p,radii,c):
        v=[];fs=[];n=14
        x,y,z=p;rx,ry,rz=radii
        for i in range(9):
            a=pi*(i/8-.5)
            for j in range(n):
                t=tau*j/n
                v.append((x+rx*cos(t)*cos(a),y+ry*sin(t)*cos(a),z+rz*sin(a)))
                if i:
                    k=i*n+j;l=i*n+(j+1)%n
                    fs.append((k-n,l-n,l,k))
        self.B.geom(v,fs,shade(c),smooth=True)
    def light(self,p,c,power,radius):
        light=b.data.lights.new('Porcelain glow','POINT')
        light.color=col(c)[:3];light.energy=power;light.shadow_soft_size=radius
        o=obj('Lamp',light);o.location=self.B.home@V(p)
        self.model.lamps.append((o,power,self.side))
    def finish(self):
        self.B.finish()
        for p in self.B.parts:
            self.model.furniture.append((self.side,p))
    def lining(self,colour,trim):
        B=self.B
        B.part('Room lining',0,.06,self.base)
        w=self.w
        B.box((w/2,3.707,1.385),(w+.05,.114,2.84),mat(colour,5),.011)
        for i in (0,w):
            B.box((i+(.026 if i else -.026),1.8,1.39),(.054,3.67,2.78),mat(colour,5))
            self.box((i,1.8,.087),(.072,3.63,.166),trim)
            self.box((i,1.8,2.674),(.112,3.63,.106),trim)
        for z in (.087,2.665):self.box((w/2,3.61,z),(w,.073,.149),trim)
        rng=Random(int(self.base*50))
        for i in range(18):
            x=0
            while x<w:
                right=min(x+rng.uniform(.95,2.2),w)
                B.box(((right+x)/2,i*.21+.026,-.027),(right-x-.009,.206,.054),mat(rng.choice(['985d35','bb8354','c88853','9b623c','b67444']),4),.005)
                x=right
        self.light((w*.5,1.4,2.12),'ffda99',59,.65)

class House:
    def __init__(self,who,plot,shell):
        self.who=who
        x,y,a=plot
        self.home=offset((x,y,0))@rot(a).to_4x4()
        self.lamps=[];self.furniture=[];self.shell=shell
        W=[7.65,7.16,8.45,7.5][who];D=[5.36,5.97,5.1,5.85][who]
        H=[3.94,4.12,3.46,4.42][who];rise=[2.96,3.29,2.72,3.2][who]
        self.top=H+rise
        self.pivot=V((x,y,self.top))
        self.closed=[(o,o.location.copy()) for o,*_ in shell.parts if o.get('layer')]
        f=-D*.5+.14
        w=W*.5-.308
        oak='764328';gold='d3a164';ivory='eed7ab'
        carp=Room(self,0,(-W/2,f,0),W)
        B=carp.B
        B.part('Exposed floor joists',0,.055)
        B.box((W/2,1.83,3.207),(W-.25,3.92,.17),mat('744029',6))
        B.box((W/2,1.83,1.7),(.155,3.73,2.76),mat('a0653d',5))
        for j in range(13):
            B.box((.22+j*(W-.44)/12,1.78,3.086),(.088,3.66,.083),mat('864a2c',3))
        for z in (.274,3.209):
            carp.box((W/2,-.11,z),(W-.14,.15,.183),oak)
            carp.box((W/2,-.179,z+.011),(W-.15,.023,.065),gold,.005)
        for j in (.17,W/2,W-.17):
            carp.box((j,-.029,1.748),(.162,.164,2.78),oak)
            for z in (.51,2.98):
                carp.box((j,-.05,z),(.205,.209,.157),'ae7754')
                carp.ball((j,-.158,z),(.029,.018,.029),'e2bc71')
        carp.finish()
        for j in (0,1):
            R=Room(self,j,(.23-W/2 if j==0 else .078,f,.38),w)
            R.lining((['62765b','d7ae7d','f6e1b7','395644'] if j==0 else ['cb9763','496774','b6c6a1','a17451'])[who],ivory if j==0 else oak)
            (workrooms if j else parlours if who<=1 else snugs).furnish(R,who)
            R.finish()
        loft(self,who,W,D,H,rise)
    def pose(self,q):
        # First the roof and dormers lift as a unit. The painted front sinks into the plinth.
        def ease(x):
            t=clamp(x);return t*t*(3-2*t)
        roof=ease(q/.36);wall=ease((q-.085)/.346)
        for o,p in self.closed:
            if o['layer']=='wing':
                o.location=p+self.home.to_3x3()@V((1.62*wall,0,0))
                o.hide_render=False
                continue
            lid=o['layer']=='lid'
            t=roof if lid else wall
            o.hide_render=t>=.9999
            if lid:
                h=1-ease((roof-.22)/.78)
                o.scale=(max(.0001,h),)*3
                o.location=self.pivot+(p-self.pivot)*h+V((0,0,1.12*roof))
            else:
                o.scale.z=max(.0001,1-t)
                o.location.z=.28+(p.z-.28)*(1-t)
        for j,(o,start,d,z,h) in self.furniture:
            u=clamp((q-.175-.052*j-.69*start)/(.69*d))
            if start==0:u=1
            o.hide_render=q<.001 or u<.00001
            o.scale.z=max(.0001,pop(u));o.location.z=z+h*(1-pop(u))
        for o,power,j in self.lamps:
            o.data.energy=power*ease((q-.2-j*.04)/.22)

def loft(model,who,W,D,H,rise):
    w=W-.46
    R=Room(model,2,(-W*.5+.23,-D*.5+.14,3.345),w)
    # The half roof exposes the old oak A-frames and a fully dressed attic.
    C=R.box;T=R.tube;P=R.part;B=R.B
    d=D/2-.155
    h=H+rise-3.345
    rng=Random(who+61)
    trim='633923';flax='f7e5be';cream='fff0cb';gold='e1b15f';teal='336563'
    wall=['749898','777956','ae6550','526c7a'][who]
    accent=['b54339','cb873e','447463','435363'][who]
    books=['be5235','d89c48','344f61','672d26','c3916b','6f884f','beb18b']
    P('Exposed attic',0,.02)
    B.box((w/2,d+.038,h*.48),(w+.03,.124,h),mat(wall,3.7))
    for j in range(15):
        B.box((w/2,d*(j+.5)/15-.055,-.036),(w+.04,d/15-.006,.072),mat(rng.choice(['ae7044','83452b','c3804e','93502d']),3),.006)
    for x in (-.016,w+.016):
        R.beam((x,-.096,H-3.345),(x,d,h-.013),.148,trim)
        R.beam((x,d,.01),(x,d,h),.112,trim)
    C((w/2,d-.05,.094),(w,.121,.178),trim)
    C((w/2,d-.07,h-.197),(w+.23,.25,.226),trim)
    for x in (w*.297,w*.705):
        C((x,d-.109,h*.5),(.104,.126,h),trim)
        for k in (-1,1):R.beam((x,d-.102,h-1.0),(x+k*.78,d-.102,h-.216),.095,trim)
    # A luminous casement, separated panes, ruffled curtains and a reading lamp.
    mid=w*.5
    P('Attic casement',.18,.18,.72)
    C((mid,d-.075,1.59),(1.78,.14,1.79),trim,.025)
    C((mid,d-.168,1.59),(1.57,.07,1.58),'+ffd79d',.021)
    for j in range(5): C((mid+(j-2)*.381,d-.21,1.59),(.044,.07,1.62),cream,.006)
    for j in range(4): C((mid,d-.222,.82+j*.515),(1.63,.07,.04),cream,.006)
    C((mid,d-.213,.749),(1.89,.43,.10),flax)
    T((mid-1.08,d-.269,2.478),(mid+1.08,d-.269,2.478),.036,gold)
    for k in (-1,1):
        for j in range(4):
            x=mid+k*(.65+j*.091)
            T((x,d-.248,2.483),(x+.08*k,d-.282,1.29),.073,flax if j%2 else cream,.049)
            T((x+.08*k,d-.282,1.29),(x,d-.265,.701),.049,flax,.082)
        C((mid+k*.843,d-.32,1.298),(.405,.08,.084),gold)
    R.light((mid,d-.51,1.61),'ffcd84',34,.61)
    R.light((mid-2.14,1,1.85),'ffe4b5',32,.58)
    R.light((mid+2.14,1,1.73),'ffdc9a',41,.56)
    def bookshelves(x,n):
        for j in range(n):
            z=.08+j*.36
            P('Library shelf',.22+j*.053,.15,z)
            C((x,d-.24,z),(1.29,.37,.063),trim)
            for i in range(13):
                X=x-.533+i*.089
                H0=rng.uniform(.174,.305)
                C((X,d-.203,z+.036+H0*.5),(.085,.232,H0),rng.choice(books),.005)
                C((X,d-.323,z+.012+H0),(.069,.007,.012),gold,.001)
        C((x,d-.226,n*.36+.065),(1.34,.395,.087),trim)
    def plant(x,y,z,k):
        P('Fern',.593,.161,z,.21)
        T((x,y,z),(x,y,z+.28*k),.119*k,'b9603b',.166*k)
        T((x,y,z+.24*k),(x,y,z+.29*k),.179*k,'d77f4e')
        for i in range(12):
            a=i*2.4
            R.beam((x,y,z+.265*k),(x+k*cos(a)*.244,y+k*sin(a)*.24,z+k*rng.uniform(.47,.81)),.068,rng.choice(['547731','334f34','829043']),.118,.021)
    def lamp(x,y,z):
        P('Silk lampshade',.618,.151,z,.194)
        T((x,y,z),(x,y,z+.037),.135,gold)
        T((x,y,z),(x,y,z+.309),.035,trim)
        T((x,y,z+.286),(x,y,z+.541),.20,'+ffb85b',.129)
        R.light((x,y,z+.229),'ffae51',8,.24)
    def rug(x,y,width):
        P('Wool runner',.16,.133)
        for j,color in enumerate((trim,accent,flax,accent)):
            C((x,y,.014+j*.005),(width-j*.098,1.46-j*.089,.026),color,.006)
        for j in range(7):
            C((x+(j-3)*width*.105,y,.048),(.157,.157,.018),gold if j%2 else flax,.007,rot(pi/4))
    def bed(x,width):
        P('Oak bed',.28,.186)
        for j in (-1,1):
            for y in (.315,1.99):
                xx=x+j*(width*.5-.051)
                C((xx,y,.35),(.098,.098,.68),trim)
                R.ball((xx,y,.71),(.069,.069,.069),gold)
        C((x,1.161,.268),(width,1.885,.242),trim)
        C((x,2,.692),(width,.141,.983),trim,.064)
        C((x,1.155,.466),(width,1.85,.242),flax,.088)
        P('Hand-stitched quilt',.434,.16,.47,.202)
        C((x,.885,.572),(width+.064,1.348,.158),accent,.072)
        for j in range(7):
            C((x+width*(j-3)/7,.884,.643),(width/7-.006,1.237,.041),accent,.019)
        C((x,.514,.675),(width+.076,.362,.084),flax,.035)
        C((x,.514,.722),(width+.042,.057,.013),gold)
        for j in (-1,1):
            P('Down pillow',.543+j*.045,.162,.49,.29)
            C((x+width*.226*j,1.67,.749),(width*.443,.477,.259),cream,.09,rot(.47,'X'))
    def table(x):
        P('Pine drawers',.31,.165)
        C((x,1.685,.32),(.59,.59,.634),trim,.03)
        C((x,1.682,.666),(.66,.651,.069),'ad6c41')
        for j in range(3):
            C((x,1.374,.165+j*.185),(.545,.048,.159),'a86b42')
            R.ball((x,1.339,.165+j*.185),(.034,.04,.034),gold)
        lamp(x,1.674,.713)
    if who in (0,2):
        rug(w*.49,.85,3.15)
        bed(1.34,1.94 if not who else 1.56)
        table(2.76)
        if who==2:
            bed(w-1.36,1.62);table(w-2.81)
            for j in range(16):
                x=.62+j*(w-1.24)/15
                P('Bunting',.494+j*.011,.137,2.04)
                z=2.393-.265*sin(pi*j/15)
                if j:R.beam(prev,(x,d-.492,z),.014,flax)
                prev=(x,d-.492,z)
                B.geom([(x-.137,d-.492,z),(x+.137,d-.492,z),(x,d-.502,z-.218)],[(0,1,2)],shade(books[j%7]))
        else:
            bookshelves(w-.977,6)
            P('Attic writing desk',.312,.18)
            for i in (-1,1):
                for j in (-1,1):C((w-1.441+i*.873,1.15+j*.244,.392),(.091,.084,.79),trim)
            C((w-1.441,1.15,.801),(1.996,.624,.096),trim)
            C((w-1.47,.471,.42),(.612,.521,.21),teal,.071)
            for j in (-1,1):C((w-1.47+j*.239,.471,.169),(.083,.108,.361),trim)
            lamp(w-2.11,1.154,.849)
            plant(w-.533,.414,0,.886)
            C((w-1.326,1.07,.855),(.573,.437,.032),flax)
    else:
        bookshelves(.914,5 if who==1 else 7);plant(.55,.427,0,1.3)
        rug(mid,.941,2.78)
        P('Window seat',.34,.16)
        C((mid,1.782,.326),(2.07,.785,.601),trim,.066)
        C((mid,1.7,.615),(2.057,.912,.219),flax,.088)
        for j in (-1,1):
            C((mid+j*.63,1.83,.961),(.625,.201,.598),accent,.09,rot(j*.271,'Y'))
        table(mid-1.37)
        P('Record cabinet',.249,.21)
        x=w-1.235
        C((x,d-.49,.493),(1.892,.676,.959),'6d452b')
        for j in range(3):
            C((x+(j-1)*.604,d-.833,.483),(.562,.082,.808),'aa7147')
            R.ball((x+(j-1)*.604,d-.9,.673),(.05,.035,.05),gold)
        if who==1:
            for j in (-1,1):
                P('Walnut speakers',.477+j*.049,.184,.95,.25)
                X=x+j*.623
                C((X,d-.496,1.477),(.453,.48,.984),'3b3230')
                for z,r in [(1.295,.172),(1.741,.082)]:
                    T((X,d-.716,z),(X,d-.8,z),r,'201e25')
                    T((X,d-.8,z),(X,d-.824,z),r*.392,gold)
            C((x,d-.503,1.074),(.715,.51,.208),trim)
            T((x,d-.527,1.191),(x,d-.527,1.225),.235,'1a1818')
            T((x,d-.527,1.227),(x,d-.527,1.235),.083,accent)
            plant(w-1.19,.50,0,1.37)
        else:
            P('Globe',.44,.21,1,.31)
            T((x,d-.521,.983),(x,d-.521,1.114),.253,gold,.075)
            R.ball((x,d-.521,1.506),(.402,.402,.401),'438588')
            for j in range(14):
                t=j*2.41;a=sin(j)*.741
                R.ball((x+.369*cos(t)*cos(a),d-.521+.369*sin(t)*cos(a),1.507+.369*sin(a)),(.095,.089,.116),'b4a857')
            P('Field telescope',.56,.19,0)
            x=w-1.89
            for i in range(3):
                a=i*tau/3
                R.beam((x+.48*cos(a),.692+.48*sin(a),.03),(x,.692,1.261),.078,trim)
            T((x-.61,.67,1.151),(x+.68,.67,1.648),.069,gold,.149)
            T((x+.62,.67,1.621),(x+.71,.67,1.664),.156,'292c30')
    # Framed miniature landscapes, stitched cushions and hand-strung lights.
    for x in ([1.265] if not who else [1.16,w-1.11] if who==2 else [w-1.264]):
        z=1.791 if who in (0,2) else 2.65
        P('Gilt miniature',.455,.143,z-.381,.13)
        C((x,d-.137,z),(1.12,.113,.759),trim)
        C((x,d-.208,z),(1.066,.032,.706),gold)
        C((x,d-.237,z),(.976,.036,.622),cream)
        C((x,d-.263,z),(.86,.025,.53),'8ca5a4')
        T((x+.182,d-.27,z+.085),(x+.182,d-.303,z+.085),.09,'ffe59d')
        for j in range(3):
            y=d-.29-j*.015
            B.geom([(x-.43,y,z-.264),(x-.43,y,z-.067*j),(x-.25+.22*j,y,z+.154-.083*j),(x+.43,y,z-.061*j),(x+.43,y,z-.264)],[(0,1,2,3,4)],shade(['496358','80904f','c18438'][j]))
    if who in (0,2):
        for x in ([1.34] if not who else [1.34,w-1.36]):
            P('Pinstripe cushion',.651,.138,.58,.21)
            C((x,1.347,.787),(.547,.228,.361),teal if not who else gold,.086,rot(-.13,'Y'))
            R.ball((x,1.228,.793),(.037,.012,.037),cream)
    if who!=2:
        for j in range(22):
            x=.12+j*(w-.24)/21;z=h-.308-.27*abs(sin(3*pi*j/21))
            P('Festoon lights',.54+j*.009,.13,z-.014,.07)
            if j:R.beam(last,(x,d-.38,z),.016,'493928')
            last=(x,d-.38,z)
            R.ball((x,d-.38,z-.045),(.045,.043,.054),'+ffca69')
    if who==1:plant(w-2.345,1.92,0,1.39)
    plant(mid-.47,d-.442,.816,.51)
    R.finish()
