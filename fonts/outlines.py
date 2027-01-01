"""Оригинальные контуры VOIDGLYPH. Система координат направлена вверх.
Ось скелета занимает 500 × 700. Её пропорции, толщина и срезы
вычисляются отдельно для каждого знака. Величины t/b/l/r обозначают
края с учётом толщины штриха. Высоты отсчитываются от базовой линии.
"""
from fontTools.svgLib.path import parse_path
import pathops

# Ширина скелета до добавления штриха и боковых полей.
WIDTHS = {
 'A':497,'B':445,'C':464,'D':465,'E':407,'F':396,'G':475,'H':467,'I':205,
 'J':370,'K':431,'L':375,'M':605,'N':478,'O':488,'P':422,'Q':488,'R':437,
 'S':428,'T':417,'U':466,'V':505,'W':739,'X':459,'Y':462,'Z':423,
 'Б':437,'Г':384,'Д':475,'Ж':694,'З':417,'И':481,'Л':476,'П':465,'У':451,
 'Ф':565,'Ц':453,'Ч':434,'Ш':669,'Щ':664,'Ъ':458,'Ы':637,'Ь':411,
 'Э':457,'Ю':656,'Я':425,
 'a':377,'b':377,'c':355,'d':377,'e':370,'f':199,'g':380,'h':367,'i':1,
 'j':104,'k':336,'l':79,'m':602,'n':366,'o':381,'p':377,'q':377,'r':239,
 's':343,'t':208,'u':366,'v':391,'w':562,'x':360,'y':380,'z':350,
 'б':375,'в':344,'г':296,'д':391,'ж':571,'з':320,'и':381,'к':350,'л':380,
 'м':479,'н':363,'п':364,'т':335,'у':380,'ф':518,'ц':362,'ч':340,'ш':543,
 'щ':543,'ъ':380,'ы':530,'ь':332,'э':353,'ю':557,'я':350
}
ALIASES = dict(zip('АВЕКМНОРСТХаеорсх','ABEKMHOPCTXaeopcx'))
ALIASES.update({'Ё':'E','ё':'e','Й':'И','й':'И'})
for a,b in zip('бвгджзиклмнптуфцчшщъыьэюя','БВГДЖЗИКЛМНПТУФЦЧШЩЪЫЬЭЮЯ'):
    if a not in 'буф': ALIASES[a]=b

class Outline:
    def __init__(self,width=450,height=700,weight=100,ui=False):
        self.body=pathops.Path()
        self.cuts=pathops.Path()
        self.ui=ui
        self.weight=weight
        self.h=height
        self.w=width
        self.sx=width/500
        self.sy=(height-weight)/700
        self.mid=weight/2
        self.b=-self.mid/self.sy
        self.t=700-self.b
        self.l=-self.mid/self.sx
        self.r=500-self.l
        self.asc=self.t+(700-height)/self.sy
        self.desc=self.b-173/self.sy
    def add(self,path,weight=1,cut=False,rounding=False):
        p=pathops.Path()
        coords={'b':self.b,'t':self.t,'l':self.l,'r':self.r,'asc':self.asc,'desc':self.desc}
        parse_path(path.format(**coords),p.getPen())
        p=p.transform(scaleX=self.sx, scaleY=self.sy,translateY=self.mid)
        if weight:
            p.stroke(weight*self.weight,pathops.LineCap.BUTT_CAP,
                     pathops.LineJoin.ROUND_JOIN if rounding else pathops.LineJoin.MITER_JOIN,2)
            p.convertConicsToQuads(.4)
            # Штрихи и заливки объединяются после нормализации ориентации.
            p=pathops.simplify(p,clockwise=True)
        elif not p.clockwise:
            p.reverse()
        (self.cuts if cut else self.body).addPath(p)
    def fill(self,path): self.add(path,0)
    def cut(self,path): self.add(path,0,True)
    def dot(self,x,y,size=1):
        a,b=self.weight*size/2/self.sx,self.weight*size/2/self.sy
        self.fill(f'M{x-a} {y-b}V{y+b*.32}L{x-a*.32} {y+b}H{x+a}V{y-b*.32}L{x+a*.32} {y-b}Z')
    def finish(self):
        shape=pathops.simplify(self.body,clockwise=True)
        if self.cuts.verbs:
            shape=pathops.op(shape,self.cuts,pathops.PathOp.DIFFERENCE,clockwise=True)
        shape.convertConicsToQuads(.42)
        return shape

def draw(ch,ui=False):
    key=ALIASES.get(ch,ch)
    small=ch.islower()
    height=(525 if ui else 514) if small else 700
    weight=(83 if small else 89) if ui else (102 if small else 122)
    width=WIDTHS.get(ch,WIDTHS.get(key,419))
    if ch.isdigit():width=405
    if ui: width*=.953
    g=Outline(width,height,weight,ui)
    s,f,c,dot=g.add,g.fill,g.cut,g.dot
    b,t,l,r,asc,desc=g.b,g.t,g.l,g.r,g.asc,g.desc
    # Косой стык сверху слева. Остальные плечи продолжаются по касательной.
    ring=('M0 193V509 Q0 700 195 700 H305 Q500 700 500 509 V193 Q500 0 305 0 H195 Q0 0 0 193Z'
          if ui else 'M0 181V565L132 700H310Q500 700 500 512V133L369 0H190Q0 0 0 181Z')
    if key=='A':
        s('M-28 -49L211 700H289L528 -49',.99)
        s('M50 222H455',.80)
        if not ui:c('M84 153H119L156 281H121Z')
    elif key in ('B','В'):
        s('M0 0V700H303Q465 700 465 537V516Q465 359 295 359H0M294 359Q500 359 500 186V163Q500 0 301 0H0',.98)
    elif key=='C' or key=='c':
        s('M500 500Q500 700 294 700H196Q0 700 0 503V198Q0 0 196 0H294Q500 0 500 201' if ui else
          'M500 508Q500 700 301 700H139L0 562V197Q0 0 201 0H361L500 137V207')
        if not ui:c('M410 550L590 480V455H410Z M410 241L590 161V255H410Z')
    elif key=='D':
        s('M0 0V700H245Q500 700 500 448V260Q500 0 245 0Z' if ui else
          'M0 0V700H250Q500 700 500 450V160L337 0Z')
        if not ui:c('M-100 493H104V528H-100Z')
    elif key in 'EFГ':
        s('M0 {b}V700H{r}' if key!='E' else 'M{r} 0H0V700H{r}')
        if key!='Г':s('M0 359H449',.83)
        if not ui:
            c('M470 600L590 776L650 600Z')
            if key=='E':c('M470 -96L590 77L650 -96Z')
    elif key=='G':
        s('M500 503Q500 700 301 700H196Q0 700 0 501V200Q0 0 196 0H304Q500 0 500 185V303H255' if ui else
          'M500 505Q500 700 299 700H136L0 564V200Q0 0 201 0H372L500 130V315H257')
    elif key in ('H','Н'):
        s('M0 {b}V{t}M500 {b}V{t}')
        s('M0 347H500',.92)
    elif key=='I':
        s('M250 0V700M{l} 700H{r}M{l} 0H{r}',.94)
    elif key=='J':
        s('M500 {t}V196Q500 0 284 0H214Q0 0 0 188')
        if not ui:s('M211 700H500',.89)
    elif key in ('K','К'):
        s('M0 {b}V{t}M35 345H180L518 741M180 345L538 -39',.96)
    elif key=='L':
        s('M0 {t}V0H{r}')
        if not ui:c('M438 -100L610 100L645 -100Z')
    elif key=='M' or key=='М':
        s('M0 {b}V700H14L250 225L486 700H500V{b}',.92)
    elif key in ('N','И'):
        s('M0 {b}V700H13L487 0H500V{t}' if key=='N' else 'M0 {t}V0H13L487 700H500V{b}',.95)
    elif key in ('O','o','Q'):
        s(ring)
        if key=='Q':s('M289 211L543 -35',.86)
    elif key in ('P','R','Я'):
        if key=='Я':
            s('M500 {b}V700H182Q0 700 0 516V488Q0 310 184 310H500M245 310L-34 -40')
        else:
            s('M0 {b}V700H316Q500 700 500 519V495Q500 310 317 310H0' if ui else
              'M0 {b}V700H309Q500 700 500 513V438L369 310H0')
            if key=='R':s('M243 310L531 -43')
    elif key in ('S','s'):
        s('M486 530Q486 700 293 700H199Q7 700 7 534Q7 400 153 372L350 329Q500 297 500 161Q500 0 305 0H194Q0 0 0 174',.94)
    elif key in ('T','Т'):
        s('M250 700V{b}M{l} 700H{r}')
        if not ui:c('M418 592L626 792H640V590Z')
    elif key=='U':
        s('M0 {t}V211Q0 0 203 0H297Q500 0 500 211V{t}' if ui else
          'M0 {t}V209Q0 0 206 0H366L500 136V{t}')
    elif key in ('V','v'):
        s('M-32 744L222 0H278L532 744')
    elif key in ('W','w'):
        s('M-20 742L95 0H118L250 480L382 0H405L520 742',.94)
    elif key in ('X','x'):
        s('M-38 730L538 -30M538 730L-38 -30',.94)
    elif key=='Y':
        s('M-39 733L250 324L539 733M250 324V{b}')
    elif key in ('Z','z'):
        s('M{l} 700H500V674L0 26V0H{r}',.96)
    elif key=='Б':
        s('M{r} 700H0V0H303Q500 0 500 173V196Q500 353 303 353H0')
    elif key in ('Д','Л'):
        s('M-18 -14Q95 0 115 189L165 700H460V{b}' if key=='Л' else 'M23 0Q96 44 117 202L161 700H449V0')
        if key=='Д':s('M-25 -245V0H538V-245',.87)
    elif key=='Ж':
        s('M250 {b}V{t}M96 344H404M-21 737L152 344L-28 -42M521 737L348 344L528 -42',.90)
    elif key=='З':
        s('M5 544Q5 700 210 700H270Q466 700 466 529Q466 357 256 357H170M264 357Q500 357 500 178Q500 0 288 0H203Q0 0 0 158',.93)
    elif key=='П':
        s('M0 {b}V700H500V{b}')
    elif key=='У':
        s('M-35 742L217 241H279M532 740L225 122Q159 0 69 0H-19',.95)
    elif key in ('Ф','ф'):
        s('M250 {asc}V{desc}' if key=='ф' else 'M250 -112V811',.86)
        s(ring if key=='ф' else 'M205 86Q0 86 0 330V380Q0 616 205 616H295Q500 616 500 380V330Q500 86 295 86Z',.90)
    elif key in ('Ц','Щ','Ш'):
        s('M0 {t}V0H500V{t}')
        if key!='Ц':s('M250 0V{t}')
        if key!='Ш':s('M481 0H572V-232',.88)
    elif key=='Ч':
        s('M0 {t}V440Q0 246 203 246H500M500 {t}V{b}')
    elif key in ('Ъ','Ы','Ь'):
        x=147 if key=='Ъ' else 0
        z=326 if key=='Ы' else 500
        s(f'M{x} {t}V0H{z-155}Q{z} 0 {z} 167V195Q{z} 358 {z-155} 358H{x}')
        if key=='Ъ':s('M{l} 700H147')
        if key=='Ы':s('M500 {b}V{t}')
    elif key=='Э':
        s('M0 503Q0 700 198 700H292Q500 700 500 503V192Q500 0 292 0H207Q0 0 0 186')
        s('M500 351H158',.78)
    elif key=='Ю':
        s('M0 {b}V{t}M0 350H162M162 201V499Q162 700 320 700H342Q500 700 500 499V201Q500 0 342 0H320Q162 0 162 201Z',.95)
    elif key=='a':
        s('M10 541Q10 700 197 700H299Q500 700 500 512V{b}M500 358H201Q0 358 0 164Q0 0 186 0H259Q500 0 500 205',.92)
    elif key in 'bdgpq':
        if key in 'bp':
            s('M0 {b}V{asc}' if key=='b' else 'M0 {desc}V{t}')
            s('M0 441Q0 700 223 700H279Q500 700 500 442V258Q500 0 279 0H223Q0 0 0 257',.96)
        else:
            s('M500 {b}V{asc}' if key=='d' else ('M500 {desc}V{t}' if key=='q' else 'M500 {t}V-60Q500 -285 271 -285H164Q45 -285 0 -190'))
            s('M500 441Q500 700 277 700H221Q0 700 0 442V258Q0 0 221 0H277Q500 0 500 257',.96)
    elif key=='б':
        s(ring,.94)
        s('M0 347V667Q0 900 212 928L393 954Q467 964 481 1020',.91)
    elif key=='e':
        s('M0 364H500V464Q500 700 267 700H219Q0 700 0 462V236Q0 0 219 0H307Q462 0 499 133',.91)
    elif key=='f':
        s('M123 {b}V755Q123 978 392 978H{r}M{l} 641H510')
    elif key in ('h','n','r'):
        s('M0 {b}V{asc}' if key=='h' else 'M0 {b}V{t}')
        s('M0 384Q0 700 414 700H{r}' if key=='r' else 'M0 390Q0 700 260 700H296Q500 700 500 445V{b}')
    elif key in ('i','j'):
        s('M0 {b}V{t}' if key=='i' else 'M469 {t}V-46Q469 -290 -211 -290H-500')
        dot(0 if key=='i' else 469,1008,1.08)
    elif key=='k':
        s('M0 {b}V{asc}M29 339H172L522 755M172 339L532 -58',.94)
    elif key=='l':
        s('M0 {asc}V146Q0 0 395 0H{r}')
    elif key=='m':
        s('M0 {b}V{t}M0 387Q0 700 125 700Q250 700 250 457V{b}M250 387Q250 700 375 700Q500 700 500 457V{b}',.96)
    elif key=='t':
        s('M94 994V210Q94 0 387 0H{r}M{l} 661H{r}')
    elif key=='u':
        s('M500 {b}V{t}M500 310Q500 0 240 0H204Q0 0 0 255V{t}')
    elif key in ('y','у'):
        s('M-33 765L204 0H250M534 765L205 -139Q157 -279 28 -279H-35',.96)
    elif ch.isdigit(): numbers(g,ch,ui)
    else:return punctuation(ch,ui)
    if ch in 'Ёё':
        y=700+143/g.sy
        dot(110,y,.84 if not ui else .98)
        dot(390,y,.84 if not ui else .98)
    if ch in 'Йй':
        y=700+145/g.sy
        s(f'M110 {y+30} Q250 {y-85} 390 {y+30}',.66)
    if not ui and key in 'HШЩNИПЦЧМMКKЬЫЮГTТЛ':
        # Керамическая грань на внешних углах длинных стоек.
        c(f'M{l-10} {b-10}L{l-10} {b+60}L{l+67} {b-10}Z')
        c(f'M{r+10} {t+10}L{r+10} {t-61}L{r-62} {t+10}Z')
    return g.finish()

def numbers(g,ch,ui):
    s,c=g.add,g.cut
    if ch=='0':
        s('M0 211V491Q0 700 217 700H283Q500 700 500 491V211Q500 0 283 0H217Q0 0 0 211Z')
        s('M103 130L398 573',.58)
    elif ch=='1':s('M-10 518L241 700H287V0M14 0H528')
    elif ch=='2':s('M0 504Q0 700 199 700H297Q500 700 500 531Q500 411 332 326L123 218Q0 155 0 43V0H{r}')
    elif ch=='3':s('M{l} 700H481V652L226 389H295Q500 389 500 191Q500 0 291 0H200Q0 0 0 161')
    elif ch=='4':s('M376 {b}V700H335L-4 254V182H{r}')
    elif ch=='5':s('M{r} 700H21L0 367H315Q500 367 500 186Q500 0 311 0H193Q0 0 0 155')
    elif ch in '69':
        s('M488 544Q459 700 253 700Q0 700 0 433V184Q0 0 216 0H291Q500 0 500 190Q500 380 295 380H217Q0 380 0 192',.94)
        if ch=='9':g.body=g.body.transform(scaleX=-1,scaleY=-1,translateX=g.w,translateY=g.h)
    elif ch=='7':s('M{l} 700H486V661L111 -31')
    else:s('M275 362H215Q24 362 24 537Q24 700 220 700H275Q476 700 476 537Q476 362 275 362Q500 362 500 180Q500 0 277 0H221Q0 0 0 180Q0 362 215 362',.91)

EXTRA='⌘⌦⌫⌥⌃⎋↵↻⇧⇥⌖▲▼◈ —–‑‑−×÷=±≠≤≥∞…·•«»“”„‘’‹›№₽↑↓←→↔↗↖↘↙✓°²³∆◇◆○●☆★‒‑   \u00a0'
def punctuation(ch,ui):
    g=Outline(410 if ui else 433,700,73 if ui else 91,ui)
    s,dot=g.add,g.dot
    if ch.isspace():return g.body
    if ch in '-–—‑‒−+=±≠÷':
        x,y={'-':(60,440),'‑':(60,440),'–':(-50,550),'‒':(-50,550),'—':(-270,770)}.get(ch,(-25,525))
        if ch in '=≠':
            s(f'M{x} 220H{y} M{x} 475H{y}',.89)
            if ch=='≠':s('M130 42L352 643',.75)
        else:
            s(f'M{x} 330H{y}')
            if ch in '+±':s('M250 85V575')
            if ch=='±':s('M-25 0H525',.85)
            if ch=='÷':dot(250,110,1.21);dot(250,550,1.21)
    elif ch in '<>‹›«»≤≥':
        left=ch in '<‹«≤'
        q=238 if ch in '«»‹›' else 352
        for off in ([0,330] if ch in '«»' else [0]):
            v=off+q if left else off
            z=off if left else off+q
            offset=57 if ch in '≤≥' else -42 if ch in '«»‹›' else 0
            s(f'M{v} {558+offset}L{z} {324+offset}L{v} {91+offset}',.94)
        if ch in '≤≥':s('M-12 0H390',.83)
    elif ch=='×':s('M0 94L500 589M0 589L500 94')
    elif ch=='/':s('M36 -74L482 765',.91)
    elif ch=='\\':s('M36 765L482 -74',.91)
    elif ch=='|':s('M250 -129V802',.93)
    elif ch in '.,:;·…':
        for x in ([0,279,558] if ch=='…' else [0]):dot(x,287 if ch=='·' else 8,1.21)
        if ch in ':;':dot(0,464,1.21)
        if ch in ',;':g.fill('M-24 0L60 27L-14 -196H-82Z')
    elif ch in '!?':
        if ch=='!':s('M250 {t}V181',1.22)
        else:s('M0 537Q0 700 215 700H264Q460 700 460 561Q460 444 356 385Q218 324 218 192',1.14)
        dot(250 if ch=='!' else 218,11,1.28)
    elif ch in '“”„‘’\'"':
        for x in ([0,207] if ch in '“”„"' else [0]):
            y=56 if ch=='„' else 655
            if ch in "”’„":g.fill(f'M{x-41} {y+88}H{x+75}L{x-12} {y-149}H{x-78}Z')
            elif ch in "“‘":g.fill(f'M{x+65} {y+98}H{x-9}L{x-77} {y-132}H{x+36}Z')
            else:s(f'M{x} 742V504')
    elif ch in '()[]{}':
        if ch in '()':s('M207 766Q0 688 0 310Q0 -68 207 -145',.89)
        elif ch in '[]':s('M214 746H0V-135H214',.87)
        else:s('M236 760Q63 760 63 615V462Q63 316 -53 316Q63 316 63 165V0Q63 -131 236 -131',.88)
        if ch in ')]}':g.body=g.body.transform(scaleX=-1)
    elif ch in '_~^':
        if ch=='_':s('M-89 -119H587',.9)
        elif ch=='^':s('M5 423L250 700L495 423',.93)
        else:s('M-36 292Q77 423 226 324Q376 225 543 337',.86)
    elif ch=='`':s('M11 734L191 570',.92)
    elif ch=='*':s('M210 713V313M0 421L412 606M0 606L412 421',.76)
    elif ch=='#':s('M177 720L60 -19M442 720L325 -19M-42 238H553M-14 471H584',.82)
    elif ch in '%°':
        s('M0 568Q0 705 126 705Q250 705 250 568Q250 431 126 431Q0 431 0 568Z',.82)
        if ch=='%':s('M396 123Q396 260 522 260Q646 260 646 123Q646 -14 522 -14Q396 -14 396 123Z M67 -36L576 742',.79)
    elif ch=='$':
        s('M454 546Q454 700 241 700Q31 700 31 547Q31 433 166 383L336 322Q484 267 484 162Q484 0 246 0Q0 0 0 150M246 -124V802',.98)
    elif ch=='₽':s('M72 {b}V700H303Q500 700 500 514Q500 323 303 323H-80M-80 132H329',1.09)
    elif ch=='№':s('M0 {b}V700L400 0V{t}M544 540Q544 700 682 700Q820 700 820 540Q820 380 682 380Q544 380 544 540Z M507 232H847',.92)
    elif ch=='@':s('M625 18Q390 -139 144 -8Q-84 115 -3 448Q52 697 362 697Q703 697 703 367Q703 149 555 149Q487 149 487 223V536M485 456Q303 584 209 418Q125 151 312 151Q425 151 487 277',.88)
    elif ch=='&':s('M550 -19L99 462Q-41 613 120 686Q313 756 387 630Q453 515 174 376Q-53 273 12 104Q67 -34 264 -2Q453 29 551 336',.95)
    elif ch in '↑↓←→↔':
        s('M-80 320H581M330 585L592 320L330 55',.93)
        if ch=='↔':s('M169 585L-91 320L169 55',.93)
        if ch=='←':g.body=g.body.transform(scaleX=-1)
        if ch in '↑↓':g.body=g.body.transform(scaleX=0,skewY=1 if ch=='↑' else -1,skewX=1,scaleY=0,translateY=130 if ch=='↑' else 575)
    elif ch in '↗↖↘↙':
        s('M-28 34L510 587M47 587H510V121',.93)
        if ch in '↖↙':g.body=g.body.transform(scaleX=-1)
        if ch in '↘↙':g.body=g.body.transform(scaleY=-1,translateY=650)
    elif ch=='⌘':
        # Continuous stroke with four open eyes. The central crossing
        # and the corner radii stay visible at the scale of a key hint.
        s('M90 189V511H-17Q-131 511-131 612Q-131 719-18 719Q90 719 90 612V511H410V612Q410 719 519 719Q632 719 632 612Q632 511 519 511H410V189H519Q632 189 632 88Q632 -19 519 -19Q410 -19 410 88V189H90V88Q90 -19-18 -19Q-131 -19-131 88Q-131 189-17 189Z',.84,rounding=True)
    elif ch in '⌦⌫':
        s('M541 30H55L-198 350L55 670H608V30Z',.85)
        s('M142 506L445 194M445 506L142 194',.85)
        if ch=='⌦':g.body=g.body.transform(scaleX=-1)
    elif ch=='⌥':
        s('M-159 633H81L433 67H671M328 633H671',1.04)
    elif ch=='⌃':s('M-68 201L250 552L566 201',1.04)
    elif ch=='⎋':
        s('M25 624L22 424M25 624H231M25 624L443 206',.91)
        s('M31 321Q31 56 322 56Q609 56 609 334Q609 584 332 584',.84)
    elif ch=='↵':s('M550 650V297H-38M186 534L-52 297L186 61',.96)
    elif ch=='↻':
        s('M537 295Q524 50 259 50Q-36 50 -36 341Q-36 632 249 632Q423 632 527 486',.92)
        s('M286 459H551V723',.91)
    elif ch=='⇧':s('M264 693L-89 333H103V34H425V333H617Z',.82)
    elif ch=='⇥':s('M-100 324H446M189 577L456 324L189 69M627 19V643',.87)
    elif ch=='⌖':
        s('M-15 345Q-15 606 250 606Q515 606 515 345Q515 84 250 84Q-15 84 -15 345Z',.77)
        s('M250 -48V207M250 483V740M-145 345H112M388 345H645',.76)
    elif ch in '▲▼':
        g.fill('M-68 89L247 628L568 89Z')
        if ch=='▼':g.body=g.body.transform(scaleY=-1,translateY=690)
    elif ch=='◈':
        s('M-62 340L250 666L562 340L250 14Z',.74)
        g.fill('M125 340L250 477L375 340L250 203Z')
    elif ch=='✓':s('M-25 338L164 108L549 619',1.2)
    elif ch in '◆◇':s('M0 331L250 596L500 331L250 66Z',0 if ch=='◆' else .76)
    elif ch in '●•○':s('M0 344Q0 553 204 553Q414 553 414 344Q414 135 204 135Q0 135 0 344Z',.72 if ch=='○' else 0)
    elif ch in '☆★':s('M250 659L333 431L575 431L386 273L458 51L250 184L42 51L114 273L-75 431L167 431Z',.58 if ch=='☆' else 0)
    elif ch=='∞':s('M340 326Q210 525 122 525Q-27 525 -27 326Q-27 127 122 127Q210 127 340 326Q470 525 558 525Q707 525 707 326Q707 127 558 127Q470 127 340 326Z',.96)
    elif ch in '²³':return numbers_small(ch,ui)
    elif ch=='∆':s('M245 700L-49 0H550Z',.87)
    else: raise KeyError(ch)
    return g.finish()

def numbers_small(ch,ui):
    g=Outline(223,384,58 if ui else 73,ui)
    numbers(g,{'²':'2','³':'3'}[ch],ui)
    return g.finish().transform(translateY=317)
