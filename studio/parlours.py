"""One room for a long cream tea and one for a Saturday matinee.

furnish(R,0) dresses Rose Cottage. furnish(R,1) dresses the Mill House.
All pieces are made in room space, in metres, with a clear front cut line.
"""
from math import sin, cos, radians, pi
from mathutils import Matrix

brass='c7974f'
walnut='6c3f2a'
cream='edd9b2'
oak='a56940'
ink='292629'
leaf='486c48'
books=('39646a','bb5840','d39143','685345','ede0bf','4c5962','8da477')

def rot(deg,axis='Z'):
    return Matrix.Rotation(radians(deg),3,axis)

def furnish(R,who):
    mill=bool(who)
    x=R.w/2
    B,T,A,P=R.box,R.tube,R.ball,R.part
    def disc(u,v,z,r,h,c,r2=None):
        T((u,v,z),(u,v,z+h),r,c,r2,N=24)

    def shelf_books(u,y,z,n):
        for i in range(n):
            h=(.215,.164,.19,.21,.158)[i%5]
            b=u+i*.055
            B((b,y,z+h*.5),(.052,.157,h),books[i%7],.004)
            if i%2==0:
                B((b,y-.079,z+h-.045),(.049,.004,.014),cream,.001)

    def vase(u,y,z,c):
        disc(u,y,z,.059,.127,c,.079)
        disc(u,y,z+.12,.078,.067,c,.034)
        disc(u,y,z+.18,.035,.044,c)
        for j in range(5):
            h=(.393,.456,.365,.465,.38)[j]
            end=(u+(j-2)*.055,y+.05*sin(j*4),z+h)
            T((u,y,z+.19),end,.006,leaf)
            A(end,(.053,.041,.052),(cream,'c46863','ecc99a')[j%3])

    def lamp(u,y,base,stem,shade,t):
        P('Reading lamp',t,.142,base,.085)
        disc(u,y,base,.132,.033,walnut)
        disc(u,y,base+.032,.104,.04,brass,.067)
        disc(u,y,base+.06,.021,stem,brass)
        top=base+stem
        A((u,y,top-.024),(.065,.065,.107),'365e58')
        disc(u,y,top+.03,.219,.259,shade,.129)
        disc(u,y,top+.025,.222,.02,brass,.216)
        disc(u,y,top+.28,.135,.018,brass,.128)
        A((u,y,top+.305),(.028,.028,.041),brass)
        disc(u+.104,y,top-.114,.004,.17,walnut)
        A((u+.104,y,top-.114),(.018,.018,.022),oak)

    def seat(name,u,y,angle,w,cloth,shadow,piping,pad,t,rolled=True):
        # The front of every chair points slightly into the room.
        c,s=cos(radians(angle)),sin(radians(angle))
        def pt(a,b,h):
            return (u+a*c-b*s,y+b*c+a*s,h)
        def block(a,b,h,dims,tone,bevel=.032,tip=0,lean=0):
            B(pt(a,b,h),dims,tone,bevel,rot(angle)@rot(tip,'X')@rot(lean,'Y'))
        P(name,t,.17,0,.23)
        for sign in (-1,1):
            for b in (-.273,.26):
                T(pt(sign*(w*.5-.13),b,.017),pt(sign*(w*.5-.14),b,.211),.043,walnut,.064)
                T(pt(sign*(w*.5-.13),b,.015),pt(sign*(w*.5-.13),b,.046),.046,brass)
        block(0,0,.248,(w,.782,.234),shadow,.082)
        block(0,-.389,.27,(w-.079,.024,.021),piping,.01)
        block(0,.278,.578,(w,.24,.707),cloth,.103,-6)
        for side in (-1,1):
            a=side*(w*.5-.098)
            block(a,-.022,.46,(.203,.749,.455),cloth,.093)
            if rolled:
                T(pt(a,-.352,.616),pt(a,.253,.646),.112,cloth,N=24)
                T(pt(a,-.371,.616),pt(a,-.353,.616),.105,piping,N=24)
                T(pt(a,-.384,.616),pt(a,-.37,.616),.096,cloth,N=24)
            else:
                block(a,-.038,.648,(.197,.715,.087),piping,.039)
        P(name+' · upholstery',t+.064,.133,.32,.097)
        n=1 if w<1.25 else 2
        span=(w-.386)/n
        for j in range(n):
            a=span*(j-(n-1)*.5)
            block(a,-.104,.41,(span-.006,.615,.185),cloth,.076)
            block(a,-.408,.415,(span-.112,.02,.017),piping,.007)
            block(a,.144,.717,(span,.222,.515),cloth,.093,-10)
            for k in (-1,1):
                A(pt(a+span*k*.211,.027,.714),(.024,.02,.024),shadow)
        P(name+' · handwoven cushions',t+.14,.12,.449,.142)
        for j in range(n):
            side=-1 if j==0 else 1
            a=(w*.5-.364)*side
            block(a,-.092,.668,(.341,.152,.347),pad[j],.069,-16,side*14)
            block(a,-.17,.692,(.134,.019,.136),pad[2],.012,-16,45)
            block(a,-.181,.695,(.059,.018,.059),pad[j],.008,-16,45)

    def rug():
        P('Knotted wool carpet',.242,.19,.001,.035)
        y=1.53
        tones=('6a4435','be7747','dab387','56756e') if mill else ('784435','b75d4b','e3b989','3d5d62')
        for j,tone in enumerate(tones):
            B((x,y,.018+j*.004),(2.77-.137*j,2.20-.137*j,.02),tone,.009)
        for side in (-1,1):
            for k in range(-10,11):
                if k%2==0:
                    B((x+k*.119,y+side*1.117,.017),(.076,.098,.013),cream,.006)
                if k%3==0:
                    B((x+k*.124,y+side*.819,.044),(.097,.097,.012),tones[1],.005,rot(45))
            B((x+side*1.068,y,.044),(.029,1.614,.011),tones[2],.004)
        for j in range(-2,3):
            b=x+j*.392
            for m in (-1,1):
                B((b,y+m*.445,.045),(.175,.175,.01),tones[2],.004,rot(45))
                B((b,y+m*.445,.051),(.098,.098,.01),tones[1],.004,rot(45))

    def print_frame(u,z,width,height,variation):
        # A pressed specimen, in a warm mount.
        B((u,3.596,z),(width,.071,height),walnut,.014)
        B((u,3.558,z),(width-.045,.012,height-.045),brass,.004)
        B((u,3.548,z),(width-.063,.014,height-.065),cream,.002)
        T((u-.031,3.532,z-height*.306),(u+.016,3.532,z+height*.198),.007,leaf)
        for i in range(4):
            sign=(-1)**i
            b=u+sign*.054
            A((b,3.53,z+height*(i*.09-.175)),(.063,.009,.025),('758258',leaf)[i%2])
        A((u+.017,3.527,z+height*.178),(.065,.014,.067),('c26444','d4a343')[variation])

    def tea(u,y,z):
        # Cup, full pot with a porcelain hoop, and a plate of buns.
        disc(u-.23,y-.085,z,.091,.012,cream)
        disc(u-.23,y-.085,z+.01,.05,.084,'edead7',.061)
        disc(u-.23,y-.085,z+.094,.051,.003,'68351c')
        A((u-.167,y-.085,z+.063),(.026,.017,.03),cream)
        a=u+.061
        A((a,y+.048,z+.108),(.124,.114,.107),'708b83')
        T((a-.09,y+.048,z+.091),(a-.188,y+.048,z+.185),.046,'708b83',.021)
        A((a+.109,y+.058,z+.121),(.076,.029,.072),'708b83')
        A((a+.119,y+.041,z+.12),(.038,.032,.041),walnut)
        disc(a,y+.048,z+.184,.076,.023,cream,.046)
        A((a,y+.048,z+.221),(.027,.027,.028),brass)
        disc(u+.25,y-.102,z,.117,.018,'f2d89c')
        for j in (-1,1):
            A((u+.25+j*.049,y-.102,z+.042),(.053,.053,.036),'c37836')

    def hearth():
        # Iron fire basket, glowing coals and a stepped limestone surround.
        P('Limewashed chimney breast',.205,.182)
        B((x,3.522,1.36),(1.54,.256,2.72),'d0bfa4',.019)
        B((x,3.196,.054),(1.648,.835,.104),'888072',.031)
        B((x,3.337,.519),(1.16,.132,.855),'372d2a',.024)
        B((x,3.265,.495),(.926,.037,.761),'231c20',.01)
        for side in (-1,1):
            a=x+side*.62
            B((a,3.266,.571),(.229,.341,.976),'d5bd98',.019)
            B((a,3.089,.562),(.104,.038,.658),'eed8b8',.016)
            for z in (.167,.952):
                B((a,3.227,z),(.301,.401,.144),'e3cfad',.025)
        for j,(w,h,z) in enumerate(((1.459,.202,1.012),(1.58,.069,1.138),(1.716,.07,1.2))):
            B((x,3.215,z),(w,.41+.041*j,h),('d7be9a','f3dfbc',walnut)[j],.019)
        P('Ash bucket and grate',.372,.135,.106,.124)
        for a in (-.312,.312):
            for b in (2.987,3.177):
                disc(x+a,b,.106,.021,.194,ink)
            A((x+a,2.987,.307),(.04,.04,.045),brass)
        for i in range(3):
            T((x-.355,2.992,.181+.047*i),(x+.355,2.992,.181+.047*i),.013,ink)
        for i in range(4):
            T((x-.321,3.052+i*.039,.202),(x+.309,3.17-i*.039,.242),.043,walnut,N=10)
        P('First sparks',.688,.153,.194)
        for i in range(-3,4):
            h=.106+.03*cos(i*2.13)+.045*cos(i*.92)
            A((x+i*.076,3.122,.224+h),(.053,.077,h),'+ff712a')
            A((x+i*.076,3.055,.237+h*.559),(.032,.035,h*.68),'+ffd574')
        R.light((x,2.89,.433),'ff843d',8,.25)
        P('Antique gilded looking glass',.412,.16,1.241,.06)
        for j,(w,h,c) in enumerate(((.436,.541,'79502e'),(.417,.521,brass),(.379,.482,'f4d896'),(.359,.46,'738885'))):
            A((x,3.369-j*.023,1.903),(w,.047,h),c)
        A((x,3.331,2.449),(.073,.036,.061),brass)
        for side in (-1,1):
            B((x+.21*side,3.306,2.437),(.098,.038,.069),brass,.019,rot(31*side,'Y'))
        P('Midsummer posy and candlesticks',.591,.136,1.235,.12)
        vase(x-.592,3.189,1.235,'477c85')
        for i in range(2):
            a=x+.481+i*.168
            h=.14+i*.117
            disc(a,3.206,1.235,.068,.019,brass,.044)
            disc(a,3.206,1.249,.013,h,brass)
            disc(a,3.206,1.236+h,.036,.049,brass,.044)
            disc(a,3.206,1.28+h,.026,.164,cream)
            A((a,3.206,1.47+h),(.014,.014,.04),'+ffcc66')

    def telly():
        P('Teak cabinet',.217,.162,0,.077)
        for side in (-1,1):
            a=x+side*.894
            for y in (3.04,3.428):
                T((a+.054*side,y,0),(a,y,.191),.033,walnut,.054)
        B((x,3.281,.387),(2.206,.506,.462),walnut,.036)
        B((x,3.269,.625),(2.273,.558,.072),oak,.026)
        for side in (-1,1):
            a=x+side*.754
            B((a,3.017,.388),(.623,.053,.369),oak,.011)
            for j in range(-5,6):
                B((a+j*.052,2.986,.391),(.021,.029,.346),'b27b50',.007)
            A((a-side*.205,2.947,.401),(.043,.035,.043),brass)
        B((x,3.018,.394),(.813,.042,.364),ink,.009)
        B((x,2.98,.402),(.801,.117,.026),oak,.008)
        B((x,2.953,.487),(.567,.104,.121),'534f49',.015)
        for side in (-1,1):
            T((x+.206*side,2.897,.49),(x+.206*side,2.877,.49),.036,cream)
        A((x,2.89,.484),(.018,.009,.012),'+ff8054')
        for j in range(3):
            B((x-.089+.032*j,2.987,.261+.038*j),(.478,.17,.038),books[j],.005)
        P('Matinee television',.362,.159,.66,.105)
        for side in (-1,1):
            for sign in (-1,1):
                T((x+.548*side+.092*sign,3.192,.66),(x+.548*side,3.289,.817),.022,ink)
        B((x,3.321,1.308),(1.902,.117,1.102),ink,.036)
        B((x,3.254,1.31),(1.813,.024,1.013),'182835',.018)
        A((x,3.249,.788),(.023,.011,.007),'+ec8f5e')
        P('On screen · a lake at sunset',.675,.115,1.311)
        # Flat cut-paper hills against a glowing sky, framed inside the bezel.
        def card(a,z,w,h,tone,layer,angle=0):
            B((x+a,3.24-layer*.005,z),(w,.005,h),tone,.002,rot(angle,'Y'))
        card(0,1.31,1.782,.992,'+b5694f',1)
        card(0,1.623,1.78,.365,'+9f5650',2)
        card(0,1.712,1.78,.186,'+874554',3)
        T((x+.293,3.217,1.481),(x+.293,3.212,1.481),.194,'+ffbf5e',N=36)
        for j in range(3):
            card(-.465+j*.237,1.633-.049*j,.311-j*.057,.014,'+ffc17b',6)
        for i,(a,z,w) in enumerate([(-.502,1.248,.512),(-.11,1.15,.438),(.13,1.167,.412),(.477,1.17,.405),(.656,1.166,.308)]):
            card(a,z,w,w,('694057','945765','825364','915966','775067')[i],7+i,45)
        for i,(a,z,w) in enumerate([(-.639,1.204,.341),(-.412,1.102,.349),(.581,1.12,.412),(.702,1.225,.253)]):
            card(a,z,w,w,('3a394f','414353','473951','363c4e')[i],13+i,45)
        card(0,1.004,1.78,.378,'355463',17)
        for i in range(9):
            card(.29+.036*sin(i*3),1.167-.038*i,.251-.018*i,.015,'+f4984c',18)
        for i in range(4):
            card(-.5+.063*cos(i*7),1.143-.072*i,.314-.041*i,.01,'80a6a7',18)
        for i in range(3):
            # Swallows above the water
            for side in (-1,1):
                card(-.083+side*.031+i*.095,1.697+.033*sin(i*4),.076,.017,ink,19,-side*22)
        for side in (-1,1):
            for j in range(3):
                a=x+side*(.642+j*.083)
                h=.184+j*.088
                T((a,3.109,.883),(a,3.109,.883+h),.073,'1c3336',.003,N=9)
                T((a,3.108,.849),(a,3.108,.866+h),.08,'1c3336',.005,N=9)
        card(0,.853,1.78,.071,'192d31',44)

    def side_shelves(u,t,mill):
        P('Little library',t,.172,0,.093)
        w=.69 if not mill else .486
        h=1.214 if not mill else 1.38
        B((u,3.552,h/2),(w,.102,h),walnut,.019)
        for side in (-1,1):
            B((u+side*(w*.5-.022),3.409,h/2),(.045,.314,h),oak,.013)
        for z in (.067,h-.047,h-.382,h-.738):
            B((u,3.403,z),(w+.032,.372,.061),oak,.016)
        B((u,3.252,(h-.662)*.5),(w-.078,.058,h-.891),oak,.013)
        A((u,3.218,(h-.7)*.5),(.025,.027,.025),brass)
        P('Penguin clothbacks',t+.105,.137,h-.706,.077)
        shelf_books(u-w*.5+.093,3.339,h-.707,6 if mill else 9)
        shelf_books(u-w*.5+.093,3.339,h-.351,5 if mill else 7)
        if not mill:
            vase(u+.123,3.391,h-.016,'8f6041')
            for j in range(4):
                B((u-.151,3.381,h+.027*j),(.191,.221,.027),books[j],.006,rot(j*6))
        else:
            # Paired ceramic vessels.
            for j in (-1,1):
                a=u+.089*j
                k=h+.072
                A((a,3.441,k),(.083,.083,.104),'6c9295')
                disc(a,3.441,k+.067,.045,.077+.044*j,'6c9295')

    def cat(u,y):
        P('By the fire · marmalade cat',.738,.156,.046,.082)
        A((u,y,.109),(.338,.24,.081),'a0704e')
        A((u,y,.179),(.257,.181,.126),'cd8442')
        A((u+.128,y-.081,.226),(.118,.113,.108),'e6a361')
        for sign in (-1,1):
            a=u+.128+sign*.061
            T((a,y-.093,.278),(a+.021*sign,y-.089,.365),.051,'bf6e39',.006,N=6)
            A((u+.132+.043*sign,y-.185,.24),(.021,.008,.007),walnut)
        A((u-.089,y-.146,.165),(.159,.056,.058),'d88f47')
        A((u+.032,y-.149,.17),(.061,.053,.052),cream)

    def coffee_table(u,y):
        P('Tea table',.538,.174,.044,.173)
        if mill:
            for side in (-1,1):
                for sign in (-1,1):
                    T((u+.405*side,y+.197*sign,.047),(u+.345*side,y+.154*sign,.42),.027,walnut,.052)
            B((u,y,.246),(.789,.372,.034),walnut,.016)
            B((u,y,.439),(1.044,.583,.079),oak,.039)
            P('The Saturday papers',.639,.118,.479,.088)
            for i in range(3):
                B((u-.209,y-.034,.49+.022*i),(.279,.326,.022),('f6e7c4','99644a','3f6474')[i],.005,rot(i*7))
            B((u+.041,y-.149,.503),(.072,.178,.038),ink,.011,rot(-14))
            for i in range(3):
                A((u+.034+.008*i,y-.18+.032*i,.523),(.014,.014,.004),cream)
            P('A bowl of popcorn',.731,.114,.479,.137)
            disc(u+.218,y+.052,.48,.084,.159,'b45038',.168)
            disc(u+.218,y+.052,.618,.163,.024,cream,.169)
            for i in range(15):
                r=.113 if i<10 else .055
                a=i*pi*.6
                A((u+.218+r*cos(a),y+.052+r*sin(a),.648+.025*int(i>=10)),(.042,.046,.042),cream if i%2 else 'efb958')
        else:
            disc(u,y,.046,.244,.048,walnut,.203)
            disc(u,y,.079,.124,.116,walnut,.064)
            A((u,y,.217),(.093,.093,.114),oak)
            disc(u,y,.207,.058,.179,walnut,.109)
            disc(u,y,.345,.137,.068,walnut,.213)
            disc(u,y,.397,.428,.041,walnut)
            disc(u,y,.435,.447,.047,oak)
            P('Porcelain tea service',.685,.149,.482,.161)
            tea(u,y,.482)

    def fern(u,y,z,t):
        P('Victorian fern',t,.155,z,.084)
        disc(u,y,z,.122,.254,'a55739',.172)
        disc(u,y,z+.21,.178,.051,'bd7044',.181)
        disc(u,y,z+.262,.159,.009,'503a27')
        for i in range(10):
            a=i*2.399
            r=.221+.079*sin(i*4)
            h=.596+.148*cos(i*3.81)
            b,c=u+r*cos(a),y+r*sin(a)
            T((u,y,z+.245),(b,c,z+h),.009,leaf)
            T((b,c,z+h),(b+.084*cos(a),c+.096*sin(a),z+h-.06),.044,('6a8751','8a984c')[i%2],.004,N=8)
            A((u+(b-u)*.75,y+(c-y)*.75,z+h-.052),(.062,.049,.088),('476848','607b4e')[i%2])

    def curios():
        P('Picture rail',.333,.153,2.067,.035)
        B((x,3.495,2.082),(1.991,.285,.055),oak,.017)
        for u in (x-.72,x+.72):
            B((u,3.53,2.018),(.042,.184,.108),walnut,.014)
        P('Above the screen',.536,.131,2.11,.109)
        # Turned oak clock.
        a=x-.687
        B((a,3.479,2.136),(.394,.158,.061),walnut,.017)
        for j,(tone,r) in enumerate(((walnut,.161),(brass,.137),(cream,.122))):
            T((a,3.432-j*.017,2.279),(a,3.514,2.279),r,tone,N=26)
        T((a,3.392,2.279),(a-.057,3.392,2.329),.009,ink)
        T((a,3.392,2.279),(a+.035,3.392,2.369),.008,ink)
        A((a,3.388,2.279),(.017,.013,.017),brass)
        for j in range(4):
            B((x-.189,3.495,2.127+j*.035),(.305,.199,.035),books[j+2],.003,rot(3*j))
        A((x-.183,3.478,2.307),(.063,.084,.059),'407071')
        A((x-.242,3.465,2.351),(.046,.053,.047),'407071')
        T((x-.261,3.464,2.353),(x-.333,3.464,2.344),.027,brass,.001,N=8)
        T((x-.15,3.469,2.305),(x-.049,3.469,2.363),.035,'365559',.008,N=8)
        shelf_books(x+.121,3.484,2.11,5)
        vase(x+.697,3.493,2.11,'4d7871')

    rug()
    if mill:
        telly()
        curios()
        fern(.444,2.614,0,.526)
        R.light((R.w-.46,2.618,1.368),'ffca84',7,.187)
        side_shelves(.334,.304,True)
        P('Botanical studies',.45,.12,1.621,.052)
        print_frame(R.w-.363,1.79,.432,.623,0)
        print_frame(R.w-.363,1.117,.432,.564,1)
        lamp(R.w-.46,2.707,0,1.347,'+ffcb82',.392)
        seat('Corduroy two-seater',R.w-.827,1.562,-61,1.782,'bd653d','873e27','db855a',('416765','efc77e',cream),.326,False)
        seat('Peacock velvet chair',.678,1.491,44,1.024,'39646a','244650','648079',('d4a348',cream,cream),.428)
        coffee_table(x-.033,1.294)
    else:
        hearth()
        side_shelves(R.w-.484,.312,False)
        P('A pair of pressed roses',.446,.127,1.31,.034)
        print_frame(.493,1.937,.51,.619,0)
        print_frame(.493,1.326,.413,.487,1)
        lamp(.443,2.808,0,1.223,'+ffd898',.386)
        seat('Rose linen settee',.837,1.571,62,1.712,'ba6765','87424b','e9a18d',('ecc9a5','516d64','b57c42'),.342)
        seat('Lamplight chair',R.w-.707,1.631,-43,1.092,'d19c56','946535','f4c784',('456659',cream,cream),.447)
        coffee_table(x+.01,1.217)
        cat(x-.143,2.353)
        P('Gilded pearls',.481,.136,1.292,.037)
        for i in range(38):
            a=2*pi*i/38
            A((x+.398*cos(a),3.331,1.903+.501*sin(a)),(.018,.019,.019),'dfb35e')
        P('Rose at the right of the hearth',.417,.135,1.662,.073)
        print_frame(R.w-.491,2.047,.49,.602,0)
