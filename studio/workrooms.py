"""Four cottage workshops. All coordinates are in metres, relative to the open front."""
from math import pi, cos, sin, tau
from mathutils import Matrix
from random import Random

ivory='f9edd5'; flax='dfbf89'; walnut='69351e'; oak='af6834'; tea='cd8b52'
navy='163347'; ink='172026'; metal='303841'; jet='0c141a'; nickel='aabac1'; pewter='68737b'
pine='215450'; sage='639377'; turquoise='21a49b'; cobalt='366596'
leather='8c3625'; vermilion='d34926'; coral='f67460'; yellow='ffa920'
brass='d99235'; gilt='ffce68'; gold='ffc043'; plum='872744'
greens=('245439','438152','709143','96aa50','42765c')
library=(pine,leather,vermilion,sage,cobalt,oak,brass,plum,turquoise,navy)

def _turn(a):
    return Matrix.Rotation(a,3,'Y')

def _bead(R,x,y,z,r,m):
    R.ball((x,y,z),(r,r,r),m)

def _dial(R,x,y,z,r,m):
    R.tube((x,y+.016,z),(x,y,z),r,m,N=24)

def _rug(R,base,border,accent):
    b=R.box; x=R.w/2
    R.part('Loom • woven border',.20,.15)
    w=R.w-.78
    for i,m in enumerate((border,base,accent,base)):
        b((x,1.49,.012+.005*i),(w-.103*i,2.29-.103*i,.019),m,.006)
    for i in range(-6,7):
        X=x+i*w*.065
        b((X,.314,.013),(.065,.112,.014),flax,.004)
        b((X,.614,.04),(.094,.069,.016),accent if i%2 else border,.006,Matrix.Rotation(pi/4,3,'Z'))

def _plant(R,x,y,z,h,colour,start):
    """Earthenware, with a spray of upward leaves on separate stems."""
    R.part('Windowsill • foliage',start,.17,z,.072)
    r=h*.152
    R.tube((x,y,z),(x,y,z+.28*h),r*.74,colour,r)
    R.tube((x,y,z+.219*h),(x,y,z+.283*h),r*1.086,colour)
    R.tube((x,y,z+.28*h),(x,y,z+.29*h),r*.9,walnut)
    for i in range(12):
        a=2.399*i;d=.21*(1-i/16)*h
        X=x+cos(a)*d;Y=y+sin(a)*d;Z=z+h*(.413+.044*i)
        R.tube((x,y,z+.272*h),(X,Y,Z),.012*h,greens[0],.007*h,N=6)
        R.ball((X,Y,Z),(.088*h,.071*h,.122*h),greens[i%5])

def _books(R,x,y,z,n,seed):
    rng=Random(seed)
    for i in range(n):
        h=rng.uniform(.197,.318);w=rng.uniform(.068,.109)
        R.box((x+w*.5,y,z+h*.5),(w,.216,h),rng.choice(library),.007)
        if i%3!=2:
            R.box((x+w*.5,y-.112,z+h*.68),(w*.88,.009,.018),flax,.002)
        x+=w+.004

def _frame(R,x,y,z,w,h,border,matting,inner):
    for i,col in enumerate((border,matting,inner)):
        R.box((x,y-.021*i,z),(w*(1-.091*i),.041,h*(1-.091*i)),col,.008)

def _desk(R,x,y,w,h,front,drawers=3):
    b=R.box
    R.part('Joinery • pedestal drawers',.328,.215)
    b((x,y,h-.052),(w,.84,.104),oak,.028)
    b((x,y-.012,h-.112),(w-.06,.781,.051),walnut,.012)
    b((x,y,h-.191),(w-.148,.64,.167),front)
    for X in (x-w*.5+.345,x+w*.5-.345):
        b((X,y,.5*h-.035),(.541,.698,h-.185),walnut,.027)
        b((X,y,.094),(.603,.718,.121),front,.025)
        step=(h-.299)/drawers
        for i in range(drawers):
            zz=.154+step*(i+.5)
            b((X,y-.36,zz),(.499,.039,step-.018),front,.011)
            b((X,y-.389,zz),(.411,.029,step-.063),front,.008)
            _bead(R,X,y-.427,zz,.032,gilt)

def _stool(R,x,y,h,top,start):
    R.part('Turned stool',start,.16,0,.177)
    for i in (-1,1):
        for j in (-1,1):
            R.tube((x+i*.232,y+j*.206,.035),(x+i*.152,y+j*.152,h-.074),.034,walnut,.045)
        R.beam((x-.192,y+i*.178,h*.42),(x+.192,y+i*.178,h*.42),.036,oak)
    R.tube((x,y,h-.116),(x,y,h-.067),.293,walnut,N=24)
    R.ball((x,y,h-.056),(.308,.293,.078),top)

def _mug(R,x,y,z,m):
    R.tube((x,y,z),(x,y,z+.154),.069,m,.088)
    R.tube((x,y,z+.154),(x,y,z+.16),.073,walnut)
    R.ball((x+.086,y,z+.095),(.045,.021,.054),m)
    _dial(R,x+.09,y-.02,z+.095,.025,walnut)

def _jeweller(R):
    b=R.box;t=R.tube;a=R.ball;c=R.w/2
    _rug(R,pine,flax,brass)
    R.part('Curio cabinet • dark recesses',.216,.18)
    b((c,3.493,1.28),(R.w-.24,.217,2.46),walnut,.04)
    b((c,3.341,1.32),(R.w-.41,.145,2.266),pine,.016)
    for edge in (.164,.742,R.w-.742,R.w-.164):
        b((edge,3.177,1.314),(.088,.382,2.369),oak)
    b((c,3.206,2.468),(R.w-.172,.441,.113),tea,.026)
    for side,X in enumerate((.446,R.w-.446)):
        for j in range(5):
            b((X,3.152,.834+j*.404),(.546,.37,.057),tea)
        for j in range(6):
            z=.418+j*.202
            b((X,3.118,z),(.456,.333,.19),oak)
            b((X,2.936,z),(.148,.043,.055),brass)
        for j in range(4):
            x=X+(j%2-.5)*.216
            z=1.67+.402*(j//2)
            t((x,3.107,z),(x,3.107,z+.201),.079,(turquoise,ivory,coral,brass)[(j+side)%4])
            t((x,3.107,z+.201),(x,3.107,z+.243),.069,gilt)
    R.part('The goldsmith’s rack',.344,.164,1.392)
    b((c,3.144,2.153),(R.w-1.531,.156,.079),brass)
    for i in range(7):
        x=c+(i-3)*.239
        _bead(R,x,3.036,2.143,.032,gilt)
        if i%3==0:
            t((x,3.028,2.132),(x,3.028,1.711),.035,tea)
            b((x,3.028,1.704),(.193,.121,.095),nickel)
        elif i%3==1:
            for j in (-1,1):
                R.beam((x+j*.071,3.04,1.661),(x-j*.041,3.04,2.098),.034,nickel)
                R.beam((x+j*.071,3.04,1.635),(x+j*.024,3.04,1.836),.048,vermilion)
            _bead(R,x,3,1.942,.034,gilt)
        else:
            t((x,3.019,2.155),(x,3.019,1.936),.049,tea)
            t((x,3.019,1.936),(x,3.019,1.643),.03,nickel,.01)
    _desk(R,c,1.79,2.649,.945,pine,4)
    R.part('Green baize and velvet',.472,.14,.945)
    b((c,1.797,.957),(2.212,.632,.024),pine,.011)
    x=c-.49
    b((x,1.863,1.014),(.591,.381,.121),walnut)
    a((x,1.87,1.233),(.289,.157,.244),navy)
    t((x,1.871,1.22),(x,1.871,1.57),.212,navy,.128)
    for i in range(15):
        f=(i-7)/7
        _bead(R,x+.213*f,1.72-.05*(1-f*f),1.228+.245*f*f,.022,gilt)
    a((x,1.647,1.169),(.068,.043,.076),turquoise)
    R.part('Brilliant in the ring box',.595,.153,.972,.09)
    x=c+.229
    b((x,1.637,1.032),(.399,.276,.122),plum,.044)
    b((x,1.776,1.189),(.399,.084,.362),plum,.036)
    b((x,1.634,1.096),(.348,.249,.038),flax,.013)
    for i in range(15):
        ang=i*tau/15
        _bead(R,x+.101*cos(ang),1.607,1.172+.103*sin(ang),.028,gold)
    t((x,1.61,1.24),(x,1.61,1.318),.013,'68d7ff',.093,N=7)
    t((x,1.61,1.318),(x,1.61,1.357),.093,'+b5f5ff',.046,N=7)
    R.part('Articulated task light',.556,.201,.945)
    x=c+.995
    t((x,2,.945),(x,2,1.013),.164,brass)
    for off in (0,.056):
        R.beam((x+off,2,1.008),(x+.099+off,2,1.523),.033,ink)
        R.beam((x+.099+off,2,1.523),(x-.295+off,1.745,1.814),.033,ink)
    _bead(R,x+.134,2,1.526,.071,gilt)
    t((x-.274,1.761,1.82),(x-.412,1.666,1.58),.061,pine,.204)
    a((x-.409,1.658,1.569),(.154,.123,.071),'+ffdc89')
    R.light((x-.447,1.597,1.451),'ffcc87',7.8,.137)
    R.part('Uncut stones • sorting tray',.71,.14,.951,.066)
    x=c+.783
    b((x,1.547,.998),(.497,.249,.064),brass,.017)
    b((x,1.547,1.034),(.466,.218,.019),navy,.007)
    for i,col in enumerate((turquoise,coral,'91c4ef','c46fa7')):
        X=x+.106*(i-1.5)
        t((X,1.538,1.039),(X,1.538,1.106),.021,col,.052,N=6)
        t((X,1.538,1.106),(X,1.538,1.14),.052,col,.031,N=6)
    _stool(R,c-.18,.746,.599,leather,.536)
    _plant(R,.332,.609,.022,.86,vermilion,.663)

def _editor(R):
    b=R.box;t=R.tube;c=R.w*.571
    _rug(R,navy,leather,tea)
    R.part('Edit bay • lined wall',.214,.186)
    b((R.w*.5,3.545,1.321),(R.w-.244,.153,2.445),navy,.032)
    for j in range(15):
        b((.211+j*(R.w-.422)/14,3.414,1.341),(.104,.136,2.323),walnut)
    for j in range(3):
        x=R.w*.5+(j-1)*.692
        _frame(R,x,3.277,2.031,.607,.82,ink,ivory,(coral,cobalt,turquoise)[j])
        _dial(R,x-.067,3.203,2.113,.113,(flax,yellow,ivory)[j])
        b((x,3.19,1.875),(.394,.016,.128),navy,.006,_turn(.223))
    R.part('Screening room sconces',.427,.167,1.738)
    for X in (.311,R.w-.311):
        b((X,3.304,1.964),(.167,.092,.61),ink,.028)
        t((X,3.21,1.713),(X,3.21,2.215),.064,'+ffc374')
        for z in (1.698,2.231):
            t((X,3.21,z-.041),(X,3.21,z+.041),.087,brass)
    R.part('Mixing desk',.315,.221)
    w=R.w*.753
    b((c,2.194,.853),(w,.844,.106),tea,.021)
    for x in (c-w/2+.13,c+w/2-.13):
        for off in (-.309,.309):
            b((x,2.194+off,.434),(.074,.074,.786),ink)
        b((x,2.194,.065),(.106,.77,.059),ink)
        b((x,2.187,1.174),(.286,.318,.526),metal,.031)
        for z,r in ((1.111,.099),(1.332,.053)):
            _dial(R,x,2.016,z,r,jet)
            _dial(R,x,1.993,z,r*.611,pewter)
    for j in range(2):
        R.part(('Rushes','Timeline')[j],.454+j*.054,.145,.903)
        x=c+(j-.5)*.923
        b((x,2.349,.927),(.362,.227,.041),ink)
        b((x,2.397,1.118),(.086,.081,.369),ink)
        b((x,2.315,1.413),(.911,.095,.626),ink,.029)
        b((x,2.263,1.413),(.863,.019,.568),navy,.007)
        if j==0:
            b((x,2.244,1.445),(.811,.019,.434),'+ff9770',.004)
            _dial(R,x+.062,2.221,1.511,.101,'+ffe989')
            for k in range(3):
                b((x+(k-1)*.212,2.194-k*.009,1.334),(.291,.018,.198),(cobalt,'185970',pine)[k],.003,_turn((k-1)*.317))
            b((x,2.167,1.233),(.809,.011,.073),turquoise,.003)
        else:
            for k in range(6):
                z=1.212+k*.075
                for off,sz,col in ((-.258,.219,cobalt),(.021,.309,turquoise),(.286,.163,coral)):
                    b((x+off,2.244,z),(sz*(1-.23*(k%2)),.021,.055),'+'+col,.003)
            b((x+.101,2.22,1.418),(.015,.012,.522),'+ffebaf',.003)
    b((c,1.935,.934),(.608,.234,.048),pewter,.016)
    for j in range(4):
        b((c,1.862+.049*j,.966),(.559,.029,.021),ink,.005)
    R.part('Audio mixer • faders',.618,.148,.901)
    b((c-.589,1.933,.931),(.441,.24,.054),metal,.008)
    for i in range(5):
        X=c-.748+i*.078
        b((X,1.923,.962),(.021,.176,.008),jet,.001)
        b((X,1.906+.048*sin(i),.975),(.054,.028,.021),ivory,.002)
        _bead(R,X,2.019,.969,.021,'+ffa632')
    _mug(R,c+.692,1.891,.907,vermilion)
    R.part('Director’s chair',.551,.153,0,.08)
    x=c+.303
    for side in (-1,1):
        for d in (-1,1):
            R.beam((x+d*.28,1.079+.219*side,.045),(x-d*.264,1.079+.219*side,.562),.058,oak)
        R.beam((x+.274*side,.852,.494),(x+.274*side,.787,.998),.047,oak)
    b((x,1.067,.544),(.586,.494,.074),leather,.032)
    b((x,.797,.835),(.593,.062,.226),leather,.026)
    R.part('Camera • tripod',.452,.194)
    x=.581
    for i in range(3):
        a=-.92+i*tau/3
        X=x+.425*cos(a);Y=.982+.411*sin(a)
        t((X,Y,.062),(x,.982,1.282),.032,pewter,.043)
        t((X,Y,.062),(.56*X+.44*x,.56*Y+.44*.982,.601),.041,ink)
    b((x,.982,1.298),(.283,.283,.128),ink)
    R.part('Twin reel camera',.581,.138,1.339,.083)
    b((x,.982,1.545),(.663,.372,.436),metal,.059)
    for X in (x-.187,x+.187):
        t((X,1.102,1.902),(X,.846,1.902),.196,jet,N=24)
        _dial(R,X,.836,1.902,.167,nickel)
        for i in range(5):
            a=tau*i/5
            _dial(R,X+.096*cos(a),.814,1.902+.096*sin(a),.039,ink)
    t((x+.296,.982,1.545),(x+.587,.788,1.545),.079,ink,.199)
    _bead(R,x-.168,.784,1.543,.053,'+f23016')
    R.part('The clapper snaps down',.723,.135,0)
    x=R.w-.43
    b((x,1.325,.323),(.653,.119,.512),jet,.022)
    for j in range(3):
        b((x,1.252,.192+.094*j),(.521,.018,.028),ivory,.004)
    for k in range(2):
        b((x,1.318,.525+.121*k),(.663,.129,.087),ink,.006,_turn(-.135*k))
        for j in range(-2,3):
            b((x+.116*j,1.244,.525+(.121+.016*j)*k),(.048,.019,.076),ivory,.002,_turn(.431*(1-2*k)))

def _designer(R):
    b=R.box;t=R.tube;a=R.ball;w=R.w
    _rug(R,'cf664a',flax,yellow)
    R.part('Morning light • sash window',.213,.2)
    _frame(R,.964,3.562,1.578,1.625,1.769,sage,ivory,'+b7e4ef')
    for i in (-1,1):
        b((.964+i*.228,3.454,1.578),(.045,.083,1.5),ivory)
        b((.964,3.454,1.578+i*.245),(1.402,.083,.047),ivory)
    b((.964,3.399,.728),(1.704,.333,.118),sage)
    R.part('Inspiration • pinned colour stories',.35,.165,1.374)
    x=(w+1.677)/2
    _frame(R,x,3.573,1.938,1.365,1.121,oak,tea,'c79668')
    for i in range(6):
        X=x+.364*(i%3-1);z=1.744+.384*(i//3)
        angle=.114*(-1)**i
        b((X,3.473,z),(.312,.041,.331),ivory,.004,_turn(angle))
        b((X,3.442,z+.018),(.257,.026,.224),(turquoise,coral,pine,plum,cobalt,yellow)[i],.005,_turn(angle))
        _bead(R,X,3.417,z+.141,.024,vermilion)
    R.part('Paint table',.313,.18)
    x=w-.884
    b((x,2.071,.839),(1.497,.767,.088),tea)
    for d in (-1,1):
        for j in (-1,1):
            R.beam((x+.61*j,2.071+.262*d,.023),(x+.509*j,2.071+.204*d,.803),.088,pine)
    b((x,2.071,.23),(1.31,.517,.067),oak)
    for i in range(4):
        b((x,2.062,.293+.074*i),(.577-.043*i,.411,.074),library[i])
    R.part('Brushes and pigment pots',.488,.14,.883,.067)
    for i,col in enumerate((yellow,coral,cobalt)):
        X=x-.557+i*.228
        t((X,1.927,.884),(X,1.927,1.062),.098,ivory)
        t((X,1.927,.919),(X,1.927,1.033),.101,col)
        t((X,1.927,1.062),(X,1.927,1.099),.099,ink)
    X=x+.204
    t((X,1.899,.883),(X,1.899,1.167),.118,turquoise,.137)
    for i in range(7):
        dx=(i-3)*.073;z=1.492-i%3*.087
        t((X,1.894,1.033),(X+dx,1.897,z),.015,(oak,plum,brass)[i%3])
        a((X+dx,1.897,z),(.027,.031,.061),library[i])
    _plant(R,w-.358,2.181,.883,.803,vermilion,.549)
    R.part('Beech easel',.374,.183)
    x=.978
    for j in (-1,1):
        R.beam((x+.574*j,.943,.042),(x+.042*j,1.078,2.269),.078,oak)
    R.beam((x,1.965,.048),(x,1.088,2.17),.083,walnut)
    b((x,1.063,1.853),(.12,.134,1.118),tea)
    b((x,.913,.856),(1.529,.268,.094),oak)
    R.part('Canvas • the Riviera',.529,.164,.903,.163)
    _frame(R,x,.909,1.523,1.361,1.236,ivory,'ffe4aa','50bde2')
    _dial(R,x+.236,.839,1.794,.18,'fff19c')
    for i,col in enumerate((plum,'d17c94',cobalt)):
        b((x+(i-1)*.327,.812-.021*i,1.554),(.436,.029,.216),col,.012,_turn(.264*(-1)**i))
    b((x,.745,1.36),(1.119,.027,.317),'148599')
    for i in range(6):
        b((x+.219+(i%3-1)*.219,.715,1.331+i*.029),(.165,.017,.019),('6cd7c9',ivory)[i%2],.006)
    b((x,.706,1.142),(1.119,.031,.261),coral)
    for i in range(3):
        X=x-.42+.14*i
        a((X,.664,1.475),(.081,.029,.39-.071*i),[pine,'186252',navy][i])
    for i in range(22):
        a((x-.501+.099*(i%11),.613,1.058+.1*(i//11)+.064*sin(7*i)),(.056,.019,.058),(yellow,vermilion,ivory,plum)[i%4])
    b((x,.896,2.156),(.239,.175,.084),oak)
    R.part('Ochre, rose and ultramarine',.699,.145,.83,.073)
    for j,col in enumerate((vermilion,yellow,pine,cobalt)):
        X=x-.477+j*.143
        b((X,.753,.841),(.127,.073,.076),col,.013)
    for j,col in enumerate((yellow,turquoise,vermilion)):
        X=x-.58+.261*j
        t((X,.538,.016),(X,.538,.2),.111,ivory)
        t((X,.538,.057),(X,.538,.159),.114,col)
        t((X,.538,.199),(X,.538,.23),.124,pewter)
        t((X,.538,.23),(X,.538,.231),.106,col)
    _stool(R,w-.962,.886,.55,turquoise,.567)
    _plant(R,w-.325,.693,.015,.933,coral,.699)


def _study(R):
    b=R.box;t=R.tube;a=R.ball;c=R.w/2
    _rug(R,'96382d',navy,flax)
    R.part('Library • panelled walls',.221,.189)
    b((c,3.556,1.315),(R.w-.158,.13,2.504),pine)
    for x in (.545,R.w-.545):
        b((x,3.441,1.286),(.892,.151,2.43),walnut)
        for i in (-1,1):
            b((x+i*.418,3.288,1.279),(.071,.401,2.376),oak)
        for j in range(6):
            b((x,3.266,.531+.401*j),(.922,.462,.068),oak)
        b((x,3.281,2.564),(.993,.505,.089),walnut)
        b((x,3.227,.297),(.794,.334,.417),oak)
    R.part('Collected editions',.357,.167,.569)
    for k,x in enumerate((.545,R.w-.545)):
        for j in range(5):
            _books(R,x-.365,3.229,.568+j*.401,7,j+23*k)
    R.part('Gilt frame • downs at dusk',.389,.145,1.522)
    _frame(R,c,3.433,1.961,1.278,.934,brass,ivory,'f5ac74')
    _dial(R,c-.158,3.364,2.061,.119,'+ffe9a1')
    for i,col in enumerate((cobalt,sage,pine)):
        b((c,3.337-.034*i,1.848-.086*i),(1.023,.029,.204),col,.009,_turn(.116*(-1)**i))
    for i in range(3):
        a((c+.171+.086*i,3.191,1.852),(.056,.028,.155+i*.027),navy)
    R.part('Buttoned oxblood armchair',.309,.173)
    b((c,2.211,.348),(.779,.641,.613),leather,.119)
    b((c,2.465,1.018),(.851,.231,.931),leather,.111)
    for i in range(9):
        _bead(R,c+.196*(i%3-1),2.35,1.062+.137*(i//3),.027,walnut)
    for j in (-1,1):
        b((c+j*.352,2.214,.747),(.164,.718,.239),leather,.078)
    _desk(R,c,1.451,2.497,.863,'814021')
    R.part('Writing slope and brass fittings',.494,.156,.864)
    b((c,1.451,.875),(1.369,.706,.026),pine)
    b((c,1.099,.643),(.22,.071,.068),brass)
    x=c-.081
    b((x,1.423,.906),(.743,.457,.041),nickel,.016)
    b((x,1.593,1.14),(.745,.052,.493),pewter,.021)
    b((x,1.561,1.14),(.699,.021,.453),jet,.009)
    b((x,1.542,1.14),(.658,.016,.415),'+c4e1dc',.003)
    b((x-.251,1.526,1.14),(.141,.015,.412),navy,.004)
    for i in range(5):
        X=x-.104+.083*i
        b((X,1.527,1.021+.024*i),(.058,.024,.096+.048*i),[pine,sage,cobalt,turquoise,coral][i],.004)
    for i,m in enumerate((navy,vermilion,flax)):
        b((c+.839,1.435,.907+.077*i),(.422-.051*i,.365,.077),m)
    _mug(R,c+.807,1.393,1.099,ivory)
    R.part('Turned brass gallery rail',.653,.152,.863)
    for sign in (-1,1):
        X=c+sign*1.161
        for y in (1.189,1.716):
            t((X,y,.864),(X,y,.963),.018,brass)
            _bead(R,X,y,.969,.027,gilt)
        t((X,1.189,.951),(X,1.716,.951),.014,brass)
    R.part('The banker’s light',.612,.169,.863,.115)
    x=c-.844
    t((x,1.487,.86),(x,1.487,.944),.17,brass,.103)
    t((x,1.487,.923),(x,1.487,1.433),.034,gilt)
    for i in (-1,1):
        R.beam((x,1.487,1.275),(x+i*.221,1.445,1.455),.025,brass)
        _bead(R,x+i*.221,1.445,1.455,.039,gilt)
    b((x,1.387,1.497),(.439,.321,.211),'0a694b',.083)
    b((x,1.379,1.392),(.383,.277,.046),'+ffdf82',.022)
    R.light((x,1.327,1.289),'ffbc5a',6.3,.131)
    _plant(R,R.w-.343,.778,.015,1.014,'ad542e',.667)


def furnish(R,who):
    """Fit one of the four village trades into the open ground floor."""
    (_jeweller,_editor,_designer,_study)[who](R)
