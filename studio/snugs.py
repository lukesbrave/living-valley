"""Furnish the open dolls' houses. Positions and dimensions in metres."""
from random import Random
from math import sin, cos, tau
from mathutils import Matrix

brass='e1ab54'
iron='302c30'
milk='ffedce'
oak='a45b34'
walnut='5e3527'
ruby='ae3027'
blue='38677b'


def rot(a,axis='Z'):
    return Matrix.Rotation(a,3,axis)


def jug(R,x,y,z,c):
    R.ball((x,y,z+.106),(.116,.105,.132),c)
    R.tube((x,y,z+.145),(x,y,z+.246),.065,c,.081)
    R.ball((x+.089,y,z+.14),(.064,.026,.073),c)
    R.ball((x+.106,y-.019,z+.14),(.028,.022,.041),'81593d')
    R.ball((x-.072,y,z+.237),(.039,.055,.015),c)


def teacup(R,x,y,z):
    R.tube((x,y,z),(x,y,z+.024),.081,milk,.11)
    R.tube((x,y,z+.024),(x,y,z+.121),.049,'fff6d9',.074)
    R.tube((x,y,z+.12),(x,y,z+.124),.065,'683822')
    R.ball((x+.069,y,z+.082),(.037,.015,.034),milk)


def kitchen(R):
    box,tube,ball,part=R.box,R.tube,R.ball,R.part
    w=R.w
    mid=w*.50
    a=mid-.60
    sage='508580'
    high='7faa9c'
    low='305e5c'
    # The two runs of painted joinery frame a freestanding range.
    for i,x in enumerate((.055+a/2,w-.055-a/2)):
        part('Shaker cabinets',.20+.033*i,.18)
        box((x,3.314,.08),(a-.08,.53,.16),low)
        box((x,3.28,.466),(a,.626,.72),sage)
        box((x,3.27,.866),(a+.03,.71,.086),'d89b60',.026)
        for j in (-1,1):
            X=x+j*a*.248
            box((X,2.949,.457),(a*.485,.035,.66),high)
            box((X,2.93,.457),(a*.485-.102,.009,.545),sage,.003)
            ball((x+j*.067,2.901,.687 if i else .52),(.032,.029,.032),brass)
    part('Belfast sink',.335,.143,.624,.19)
    x=.055+a/2
    box((x,3.219,.806),(.836,.65,.261),milk,.05)
    box((x,3.214,.933),(.734,.502,.013),'b4a489')
    tube((x,3.534,.9),(x,3.534,1.194),.023,brass)
    tube((x,3.534,1.193),(x,3.328,1.193),.022,brass)
    tube((x,3.328,1.193),(x,3.328,1.13),.023,brass)
    for sign in (-1,1):
        tube((x+sign*.139,3.519,.9),(x+sign*.139,3.519,1.003),.027,brass)
        ball((x+sign*.139,3.519,1.008),(.051,.024,.021),milk)

    part('Enamel range',.27,.167,0,.084)
    box((mid,3.235,.071),(1.015,.571,.142),iron)
    box((mid,3.205,.472),(1.06,.682,.759),'982721',.044)
    box((mid,3.205,.866),(1.115,.756,.072),iron,.029)
    for s in (-1,1):
        x=mid+s*.254
        tube((x,3.208,.895),(x,3.208,.942),.215,'545056',.206,26)
        tube((x,3.208,.938),(x,3.208,.955),.189,'898383',None,26)
        for z in (.289,.591):
            box((x,2.841,z),(.467,.069,.278),ruby,.031)
            box((x,2.797,z),(.393,.022,.207),'be3827',.011)
            box((x-.167,2.783,z+.05),(.089,.051,.04),brass)
            for dz in (-.061,.061):
                box((x+.214,2.795,z+dz),(.044,.03,.062),iron,.008)
        tube((mid+s*.45,2.872,.815),(mid+s*.45,2.704,.815),.024,brass)
    tube((mid-.526,2.716,.815),(mid+.526,2.716,.815),.022,brass)
    box((mid+.284,2.682,.645),(.247,.042,.363),milk,.019)
    for z in (.502,.538):
        box((mid+.284,2.656,z),(.245,.014,.016),ruby,.003)
    part('Glazed tiles',.31,.15,.9)
    for j in range(6):
        for i in range(7):
            box((mid+(i-3)*.162,3.617,1+j*.162),(.158,.044,.157),
                ('c6d8c4','edf0d9')[(i+j)%2],.009)
    part('Chimney breast',.357,.17,1.867)
    box((mid,3.413,2.308),(1.122,.417,.77),'f2dcba',.027)
    box((mid,3.354,1.925),(1.27,.573,.1),oak,.021)
    box((mid,3.333,1.869),(1.19,.539,.05),walnut)
    box((mid,3.343,1.837),(.772,.089,.023),'+ffc369')
    # Blue-rimmed china in the plate rack and an antique kitchen clock.
    part('Saucers and clock',.413,.154,1.416,.124)
    x=.048+a/2
    box((x,3.443,1.56),(a-.049,.378,.064),oak)
    for side in (-1,1):
        box((x+side*(a*.5-.066),3.484,1.83),(.044,.292,.527),sage)
    box((x,3.453,2.104),(a-.037,.366,.068),sage)
    for j in (-1,0,1):
        X=x+j*(a-.125)/3
        for depth,r,c in [(3.457,.165,blue),(3.439,.143,milk),(3.422,.076,'98b7b4')]:
            tube((X,depth+.022,1.766),(X,depth,1.766),r,c,None,24)
        tube((X,3.396,2.135),(X,3.396,2.316),.091,['c49151',milk,blue][j])
        tube((X,3.396,2.317),(X,3.396,2.344),.095,walnut)
    tube((x-a*.46,3.278,1.681),(x+a*.46,3.278,1.681),.014,brass)
    for Y,r,c in [(3.196,.23,walnut),(3.17,.209,brass),(3.157,.19,milk)]:
        tube((mid,Y+.031,2.281),(mid,Y,2.281),r,c,None,32)
    for dx,dz in ((-.082,.066),(.066,.123)):
        tube((mid,3.135,2.281),(mid+dx,3.135,2.281+dz),.013,iron)
    ball((mid,3.12,2.281),(.021,.015,.021),brass)

    x=w-.061-a/2
    part('Oak pan shelf',.36,.136,1.872)
    box((x,3.444,2.05),(a-.052,.343,.062),oak)
    tube((x-a*.454,3.338,1.955),(x+a*.454,3.338,1.955),.02,iron)
    for j in (-1,0,1):
        X=x+j*(a-.025)*.31
        tube((X,3.404,2.08),(X,3.404,2.258),.101,['893929','ba6235','d78624'][j])
        tube((X,3.404,2.252),(X,3.404,2.292),.116,milk,.1)
        box((X,3.298,2.179),(.118,.012,.087),milk,.005)
        part('Copper skillets',.445+.031*(1+j),.112,1.955,.176)
        z=1.49+(.065 if j else 0)
        r=.145 if j else .177
        tube((X,3.342,z),(X+j*.041,3.342,1.961),.026,iron,.016)
        ball((X+j*.041,3.329,1.949),(.03,.024,.031),brass)
        tube((X,3.398,z),(X,3.28,z),r,'994122',r*.873,24)
        tube((X,3.283,z),(X,3.251,z),r*.876,'cf6b34',r*.78,24)
        ball((X,3.252,z),(.69*r,.021,.69*r),'ea9350')
    part('Pale blue kettle',.505,.125,.954,.184)
    x=mid-.241
    ball((x,3.124,1.072),(.183,.143,.129),blue)
    tube((x-.107,3.139,1.035),(x-.264,3.139,1.21),.07,blue,.031)
    tube((x,3.124,1.171),(x,3.124,1.201),.118,milk,.09)
    ball((x,3.124,1.215),(.036,.036,.028),iron)
    for j in (-1,1):
        tube((x+j*.142,3.128,1.103),(x+j*.099,3.128,1.322),.019,iron)
    tube((x-.103,3.128,1.322),(x+.103,3.128,1.322),.022,walnut)
    part('Orange bowl',.558,.132,.91,.164)
    x=w-.42
    tube((x,3.221,.911),(x,3.221,1.023),.113,milk,.19)
    for dx,dy,dz in ((-.08,0,0),(.063,-.051,0),(.052,.064,0),(0,.019,.096)):
        ball((x+dx,3.221+dy,1.051+dz),(.072,.072,.069),'ee9228')
    for j in range(3):
        X=w-a+.097+j*.076
        box((X,3.404,1.065),(.072,.267,.291+.048*j),(sage,ruby,'dfb567')[j])

    # Round breakfast table and a pair of splayed Windsor chairs.
    x=mid-.459
    y=1.312
    part('Turned breakfast pedestal',.388,.183)
    tube((x,y,.064),(x,y,.748),.088,oak,.062)
    for z,r in ((.142,.126),(.25,.109),(.609,.119)):
        ball((x,y,z),(r,r,.081),oak)
    for i in range(4):
        a=tau*(i+.5)/4
        R.beam((x,y,.135),(x+.341*cos(a),y+.341*sin(a),.041),.086,oak)
    tube((x,y,.686),(x,y,.739),.546,walnut,None,36)
    tube((x,y,.738),(x,y,.797),.621,'de995a',None,44)
    box((x,y,.806),(.396,1.147,.021),milk,.009)
    for s in (-1,1):
        box((x,y+s*.567,.657),(.397,.028,.304),milk)
        for j in (-1,1):
            box((x+j*.144,y+s*.583,.657),(.023,.009,.295),ruby,.004)
    for j in (-1,1):
        X,Y=x+.823*j,y+.259*j
        a=j*1.277
        def seat(u,v,z):
            return (X+u*cos(a)-v*sin(a),Y+u*sin(a)+v*cos(a),z)
        # Face inward, showing the turned spindles from the aisle.
        a=-a
        part('Windsor chair',.484+.051*j,.166)
        box(seat(0,0,.462),(.458,.452,.079),sage,.039,rot(a))
        for side in (-1,1):
            for v in (-1,1):
                tube(seat(side*.211,v*.211,.018),seat(side*.16,v*.169,.447),.019,low,.027)
            tube(seat(.188*side,.18,.448),seat(.221*side,.266,1.012),.026,sage,.031)
        for k in (-1,0,1):
            tube(seat(k*.094,.174,.468),seat(k*.099,.265,.977),.015,high)
        box(seat(0,.267,.994),(.517,.07,.105),sage,.024,rot(a))
    part('Bread and tea',.609,.122,.814,.129)
    teacup(R,x+.332,y-.203,.797)
    teacup(R,x-.369,y+.072,.797)
    tube((x,y-.307,.818),(x,y-.307,.844),.179,blue,None,24)
    ball((x,y-.307,.902),(.155,.082,.078),'d28638')
    for j in (-1,0,1):
        box((x+j*.062,y-.307,.972-abs(j)*.01),(.02,.086,.01),'f6c783',.004,rot(.29))
    part('Poppies in a pitcher',.694,.142,.815)
    jug(R,x,y+.209,.815,milk)
    for j in range(6):
        a=j*2.4
        p=(x+.171*cos(a),y+.213+.115*sin(a),1.235+.088*sin(j*3.5))
        tube((x,y+.209,1.005),p,.009,'426535')
        ball(p,(.069,.053,.056),['eb4332','b43026','f26439'][j%3])
        ball((p[0],p[1]-.048,p[2]+.014),(.021,.017,.02),'4a3025')
    part('Schoolhouse pendant',.698,.166,2.703)
    tube((x,y,2.709),(x,y,2.128),.012,iron)
    tube((x,y,2.182),(x,y,2.057),.059,brass,.079)
    tube((x,y,2.089),(x,y,1.932),.089,'246463',.279,32)
    tube((x,y,1.944),(x,y,1.915),.291,sage,None,32)
    ball((x,y,1.912),(.091,.091,.084),'+fff0bb')
    R.light((x,y,1.781),'ffcf86',8,.19)


def library(R):
    box,tube,ball,part=R.box,R.tube,R.ball,R.part
    w=R.w
    mid=w*.5
    rand=Random(501)
    # Panelled walnut bays and a library of leather and cloth bindings.
    bay=mid-.743
    colours=['933a2a','68775b','315867','cb9450','813e31','b67538','dcc094','375347','673536']
    for i,x in enumerate((.051+bay/2,w-.051-bay/2)):
        part('Library joinery',.213+.053*i,.208)
        box((x,3.538,1.294),(bay,.103,2.479),'39251f')
        box((x,3.321,.338),(bay,.481,.579),walnut)
        for z,d,h,c in ((.081,.573,.127,walnut),(.631,.574,.069,oak),
                        (2.523,.491,.118,walnut),(2.593,.546,.059,oak)):
            box((x,3.351,z),(bay+.055,d,h),c)
        for j in (-1,1):
            X=x+j*bay*.237
            box((X,3.057,.372),(.453*bay,.042,.42),'895037')
            box((X,3.031,.372),(.368*bay,.025,.323),walnut)
            ball((x+j*.059,2.991,.387),(.028,.025,.028),brass)
            box((x+j*(bay*.5-.037),3.344,1.561),(.082,.389,1.828),'855036')
            box((x+j*(bay*.5-.037),3.143,1.561),(.044,.031,1.828),oak)
        for k in range(5):
            z=.666+k*.359
            if k:box((x,3.352,z-.024),(bay-.09,.393,.048),'8f5635')
            part('Clothbound volumes',.322+.054*k+.047*i,.122,z,.11)
            left=x-bay*.5+.09
            n=round((bay-.18)/.094)
            step=(bay-.18)/n
            if (k+2*i)%4==2:
                n-=4
                X=left+step*(n+2)
                for m in range(3):
                    box((X,3.338,z+.036+.069*m),(.302,.232,.066),colours[m+2],.008,rot(.088*m))
                ball((X,3.328,z+.247),(.074,.071,.054),brass)
            for j in range(n):
                X=left+step*(j+.5)
                h=rand.uniform(.209,.303)
                Y=rand.uniform(3.306,3.352)
                box((X,Y,z+h/2),(step-.004,.24,h),rand.choice(colours),.008)
                if rand.random()<.72:
                    box((X,Y-.123,z+h*.769),(step-.015,.01,.018),brass,.004)
    part('Chimney and hearth',.206,.185)
    box((mid,3.407,1.349),(1.327,.437,2.686),'6a7659')
    box((mid,2.963,.053),(1.492,.66,.105),'75645a',.029)
    box((mid,3.161,.511),(.925,.147,.899),'241c1b')
    for s in (-1,1):
        X=mid+.544*s
        box((X,3.053,.546),(.229,.312,.922),'cba879')
        box((X,2.898,.546),(.148,.042,.807),'ead2a4')
        for z in (.169,.951):
            box((X,3.022,z),(.277,.364,.121),'e5c092')
    box((mid,3.021,1.038),(1.295,.349,.154),'cba879')
    box((mid,3.021,1.148),(1.398,.425,.082),'f3d3a4')
    box((mid,3.015,1.207),(1.445,.476,.057),'955936')
    part('Logs and fire',.458,.146,.102)
    for j in range(4):
        tube((mid-.333,2.879+j*.041,.185+.033*j),(mid+.333,3.012-j*.03,.198+.046*j),.062,walnut)
    for j in range(11):
        h=rand.uniform(.118,.336)
        X=mid+(j-5)*.051
        ball((X,2.956,.256+h*.5),(.059,.044,h*.51),'+ff7322')
        ball((X,2.889,.235+h*.319),(.048,.047,h*.314),'+ffd768')
    for j in range(-3,4):
        tube((mid+j*.111,2.786,.104),(mid+j*.111,2.793,.331),.016,iron)
    for z in (.159,.299):
        tube((mid-.377,2.792,z),(mid+.377,2.792,z),.017,iron)
    # Gold-framed landscape in shallow relief.
    part('The little hill painting',.534,.155,1.524,.195)
    for k,(dx,dz,c) in enumerate([(1.031,.806,walnut),(.98,.767,brass),(.916,.701,'fae0b3'),(.813,.605,'87a899')]):
        box((mid,3.139-k*.023,1.965),(dx,.036,dz),c,.012)
    tube((mid+.153,3.053,2.065),(mid+.153,3.032,2.065),.089,'ffdda2',None,24)
    for j in (-1,1):
        ball((mid+j*.167,3.054,1.802),(.237,.022,.131+j*.041),'577058')
    box((mid,3.026,1.72),(.806,.041,.113),'415341',.007)
    for j in (-1,1):
        X=mid+.562*j
        tube((X,2.964,1.226),(X,2.964,1.272),.075,brass,.044)
        tube((X,2.964,1.265),(X,2.964,1.421),.022,brass)
        tube((X,2.964,1.395),(X,2.964,1.469),.031,brass,.061)
        tube((X,2.964,1.454),(X,2.964,1.615),.033,milk)
        ball((X,2.964,1.649),(.019,.019,.043),'+ffe6a1')

    part('Persian carpet',.226,.117)
    for j,(margin,c) in enumerate([(0,'892c26'),(.07,'e1a865'),(.103,'315962'),(.245,'d69153'),(.281,'9b392e')]):
        box((mid,1.442,.009+.005*j),(w-.356-margin*2,2.286-margin*2,.014),c,.005)
    for j in range(-5,6):
        for y in (.461,2.41):
            box((mid+j*.261,y,.029),(.103,.096,.012),'eec081',.004,rot(.7854))
    for j in range(3):
        size=.898-.261*j
        box((mid,1.455,.043+.005*j),(size,size,.011),['da9852','325356','eed39b'][j],.004,rot(.7854))

    # Deep buttoned oxblood wingback angled toward the open wall.
    part('Oxblood wing chair',.392,.199,.036,.16)
    x,y=mid-.842,1.37
    a=.331
    def at(u,v,z):
        return (x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z)
    def chair(u,v,z,s,c,b=.046,r=0):
        box(at(u,v,z),s,c,b,rot(a)@rot(r,'X'))
    leather='8d3025'
    welting='bc5434'
    chair(0,0,.292,(.938,.876,.224),leather,.072)
    chair(0,-.074,.477,(.742,.757,.172),'a13c29',.079)
    chair(0,.336,.868,(.908,.224,1.111),leather,.108,-.132)
    chair(0,.239,.959,(.741,.189,.81),'a4402b',.088,-.132)
    for j in (-1,1):
        for k in (-1,1):
            tube(at(j*.393,k*.344,.036),at(j*.351,k*.32,.234),.039,walnut,.056)
            ball(at(j*.393,k*.344,.071),(.052,.052,.038),oak)
        chair(j*.419,.202,1.037,(.157,.426,.645),leather,.077,-.192)
        chair(j*.414,-.066,.523,(.183,.783,.415),leather,.079)
        chair(j*.429,-.122,.732,(.226,.801,.162),'a4402b',.071)
        for k in range(5):
            ball(at(j*.422,-.46,.341+.081*k),(.015,.015,.015),brass)
    for j in range(3):
        for k in (-1,0,1):
            ball(at(k*.185,.136+j*.023,.862+j*.171),(.024,.021,.024),'60251c')
    part('Saffron cushion',.578,.127,.534,.219)
    box(at(.058,-.02,.767),(.454,.204,.396),'e6a035',.09,rot(a)@rot(.226,'Y')@rot(-.243,'X'))
    ball(at(.049,-.117,.767),(.026,.018,.025),'ae6726')

    part('Footstool',.517,.169,.039,.133)
    X=mid-.489
    for i in (-1,1):
        for j in (-1,1):
            tube((X+i*.223,.539+j*.127,.04),(X+i*.216,.539+j*.12,.209),.03,walnut,.045)
    box((X,.539,.213),(.568,.397,.109),walnut,.021)
    box((X,.539,.337),(.614,.434,.196),welting,.084)
    part('Walnut tea table',.495,.163,.024)
    x=mid+.841
    y=1.127
    tube((x,y,.029),(x,y,.118),.248,walnut,.198,28)
    tube((x,y,.111),(x,y,.695),.061,oak,.043)
    for z in (.177,.583):
        ball((x,y,z),(.085,.085,.09),walnut)
    tube((x,y,.664),(x,y,.729),.391,walnut,.422,32)
    tube((x,y,.723),(x,y,.761),.425,'ad703e',None,32)
    part('Tea and a good book',.66,.151,.763,.149)
    teacup(R,x+.159,y-.119,.764)
    for k in range(3):
        z=.791+k*.065
        box((x-.115,y+.035,z),(.311,.229,.064),[blue,ruby,'315647'][k],.009,rot(.151*k))
        box((x-.115,y+.031,z),(.317,.202,.041),milk,.005,rot(.151*k))
    part('Standard lamp',.61,.182)
    x=mid+1.163
    y=1.957
    tube((x,y,.031),(x,y,.098),.213,walnut,.182,26)
    tube((x,y,.085),(x,y,1.642),.029,brass)
    for z in (.161,1.249,1.355):
        ball((x,y,z),(.068,.068,.075),brass)
    tube((x,y,1.436),(x,y,1.872),.364,'+ffc376',.21,32)
    for z,r in ((1.432,.373),(1.871,.219)):
        tube((x,y,z-.016),(x,y,z+.016),r,'995532',None,32)
    for i in range(14):
        a=tau*i/14
        tube((x+.363*cos(a),y+.363*sin(a),1.444),(x+.21*cos(a),y+.21*sin(a),1.867),.008,'f0af65')
    R.light((x,y,1.364),'ffbf68',9,.247)


def furnish(R,who):
    if who==2:
        kitchen(R)
    elif who==3:
        library(R)
