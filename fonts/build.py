"""Сборка шрифтов из собственных контуров. python3 build.py"""
from pathlib import Path
import math
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib import TTFont
from outlines import draw, EXTRA, Outline

DIR=Path(__file__).resolve().parent
RUS='АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
CHARSET=sorted(set(''.join(map(chr,range(32,127)))+RUS+RUS.lower()+EXTRA))
def name(ch):return 'uni%04X'%ord(ch) if ch!=' ' else 'space'

def kern(ui):
    # Парная компенсация площади пустых пазух.
    pairs={}
    def add(left,right,amount):
        for a in left:
            for b in right:
                if a in CHARSET and b in CHARSET:
                    pairs[name(a),name(b)]=round(-amount*(.91 if ui else 1))
    add('AА','VWTYТУЧ',54)
    add('AА','COGQOСОФ',22)
    add('АA','vuцуоое',17)
    add('PР','АДЛA',36)
    add('PР','аоесaeo',20)
    add('PРFVWYTТГ','.,',62)
    add('ГТTYVW','АAЛД',49)
    add('TТГ','abcdegmnopqrsuvwxyaаеёжзимнопсувяычэьцшщю',48)
    add('VYУ','abcegmopqrsuaаеёжзимнопсухвяычэьцшщю',37)
    add('W','abcegmopqrsuаоеяв',24)
    add('ОOФ','VWТTYАAXХЛД',19)
    add('ХЖKКX','ОФOСCGЮ',21)
    add('АОAО','«',20)
    add('Л','ао',9)
    add('ЬЪБВЫЭ','УТАЧ',16)
    add('У','ОФС',22)
    add('У','АЛД',61)
    add('L','VYWT',60)
    add('L','OQCG',16)
    add('vwyу','.,',31)
    add('aаoоеe','уятvwy',12)
    add('т','аое',19)
    add('AVWТГТ','-',28)
    add('R','TГVWY',10)
    add('F','A',37)
    add('VY','OQCG',21)
    add('Т','ОСФ',22)
    add('D','VYW',15)
    add('Л','Яя',14)
    add('ЗЭ','ТЧУ',19)
    add('РФ','лд',23)
    add('У','еёабвгзилмнопсухыэюя',30)
    add('В','Л',16)
    add('т','лд',17)
    add('р','тч',11)
    add('ъь','тч',18)
    add('О','Я',12)
    add('КЖХ','еёяюо',15)
    add('г','доаеё',18)
    add('ГТ','«',31)
    add('ГТ','ОСЭ',17)
    add('т','.,',26)
    add('Я','Т',24)
    add('r','aeoc',12)
    add('F','aeoc',19)
    return 'languagesystem DFLT dflt; languagesystem latn dflt; languagesystem cyrl dflt; feature kern {\n'+'\n'.join('pos %s %s %s;'%(a,b,v) for (a,b),v in pairs.items())+'\n} kern;'

def build(ui=False):
    family='VOIDGLYPH UI' if ui else 'VOIDGLYPH'
    filename=family.replace(' ','-')
    fb=FontBuilder(1000,isTTF=True)
    order=['.notdef']+[name(ch) for ch in CHARSET]
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({ord(k):name(k) for k in CHARSET})
    glyphs={}
    metrics={}
    for ch in ['']+CHARSET:
        gn=name(ch) if ch else '.notdef'
        pen=TTGlyphPen(None)
        if ch and ch.isspace():
            metrics[gn]=({'\u2009':160,'\u202f':170,'\u2007':584 if ui else 610}.get(ch,282 if ui else 268),0)
        else:
            if ch: shape=draw(ch,ui)
            else:
                g=Outline(weight=52)
                g.add('M0 0H500V700H0Z M0 0L500 700')
                shape=g.finish()
            xmin,ymin,xmax,ymax=shape.controlPointBounds
            side=53 if ui else 42
            if ch.islower():side-=4
            if ch in 'ДЛЖТУХФАТVYTAWXvwyxжтхдулф':side-=11
            if ch in 'iIilj1!|:;':side+=22
            if ch in '.,':side+=10
            if ch in 'OQCGDOSОЭСФсоеoеegqcdbpабю':side-=5
            width=round(xmax-xmin)
            if ch in '0123456789':
                advance=584 if ui else 610
                side=round((advance-width)/2)
            else:advance=width+2*side
            shape=shape.transform(translateX=side-xmin)
            shape.draw(Cu2QuPen(pen,max_err=.76,reverse_direction=False))
            metrics[gn]=(advance,side)
        glyphs[gn]=pen.glyph()
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=881,descent=-210,lineGap=23)
    fb.setupNameTable({'familyName':family,'styleName':'Regular','fullName':family,
        'uniqueFontIdentifier':'1.200;VWG4;'+filename,'psName':filename,'version':'Version 1.200',
        'description':'Original type design for VOIDWAKE. Ceramic contours and faceted terminals.'})
    fb.setupOS2(sTypoAscender=881,sTypoDescender=-210,sTypoLineGap=23,usWinAscent=908,
        usWinDescent=216,sxHeight=525 if ui else 514,sCapHeight=700,usWeightClass=400,fsSelection=0x40)
    fb.setupPost()
    fb.setupMaxp()
    addOpenTypeFeaturesFromString(fb.font,kern(ui))
    # Build deterministically and retain complete tables in both formats.
    fb.font['head'].fontRevision=1.2
    fb.font.recalcTimestamp=False
    fb.font['head'].created=fb.font['head'].modified=3881347200
    path=DIR/(filename+'.ttf')
    fb.save(str(path))
    with TTFont(path) as tt:
        assert set(tt.getBestCmap())==set(map(ord,CHARSET))
        for ch in CHARSET:
            if not ch.isspace():
                gl=tt['glyf'][name(ch)]
                assert gl.numberOfContours>0 and gl.xMax>gl.xMin and gl.yMax>gl.yMin, ch
                assert gl.xMin>=0 and gl.xMax<=metrics[name(ch)][0],ch
                assert gl.yMax<=908 and gl.yMin>=-216,(ch,gl.yMin,gl.yMax)
        print(path.name,len(CHARSET),'symbols',path.stat().st_size,'bytes')
        smaller=path.with_suffix('.woff2')
        tt.flavor='woff2'
        tt.recalcTimestamp=False
        tt.save(smaller)
        with TTFont(smaller) as web:
            assert web.getBestCmap()==tt.getBestCmap()
            assert web['hmtx'].metrics==tt['hmtx'].metrics
            for key in tt.getGlyphOrder():
                a=tt['glyf'][key].getCoordinates(tt['glyf'])
                b=web['glyf'][key].getCoordinates(web['glyf'])
                assert a[0]==b[0] and a[1]==b[1],key
        print(smaller.name,smaller.stat().st_size,'bytes')

if __name__=='__main__':
    build()
    build(True)
    # The specimen and audit use exactly the same character list as the fonts.
    import json
    (DIR/'repertoire.js').write_text('const glyphs='+json.dumps(''.join(CHARSET),ensure_ascii=True)+'\n')
