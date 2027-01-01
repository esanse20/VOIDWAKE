"""Compress measured JSONL, recompute summaries, and verify offline evidence."""
import argparse
import gzip
import hashlib
import io
import json
from collections import Counter
from pathlib import Path
import subprocess
import sys
sys.dont_write_bytecode=True
from batch import COMMON,identity,inputs,key,selected,tag,write
from summarize import read,summarize
from extra import reward_comparison,matched_wallet

def neutral(data):
    return json.loads(json.dumps(data,ensure_ascii=False,allow_nan=False))

def compressed(blob):
    stream=io.BytesIO()
    with gzip.GzipFile(filename='',fileobj=stream,mode='wb',mtime=0,compresslevel=7) as f:
        f.write(blob)
    return stream.getvalue()

def filename(directory,build,name):
    return directory/(key(build,name)+'.jsonl.gz')

def offer_stats(directory,fn=reward_comparison):
    return fn(*[read(filename(directory,build,name))
      for build,name in [('base','grid'),('five','grid'),('five','outfit')]])

def warning_times(directory):
    data={}
    for build,job in [('base','grid'),('five','grid'),('five','outfit')]:
        rows=read(filename(directory,build,job))
        failed=[r for r in rows if not r['win']]
        deaths=[r['death']for r in failed]
        assert all(deaths)
        certain=[d for d in deaths if d['matched']]
        fixed=[d for d in certain if d['type']!='bullet']
        def counts(events):
            return {str(t):sum(d['lead']>=t for d in events)for t in (.2,.35,.5,.75,1)}
        single=[d for d in fixed if d['overlap']==1]
        short=[dict(seed=r['seed'],level=r['level'],role=r['role'],policy=r['policy'],
                    room=len(r['rooms']),**r['death']) for r in failed if r['death']['lead']<.35]
        data[key(build,job)]=dict(total=len(deaths),matched=len(certain),timings=counts(certain),
            areas=counts(fixed),loneAreas=counts(single),quickHits=short)
    return data

def comparisons(arsenal=True):
    old=[(name,('base',name),('five',name))for name in COMMON if name not in ('boss','reject')]
    return old+[
        ('services',('five','grid'),('five','outfit')),
        ('outfit',('base','grid'),('five','outfit')),
        ('short-services',('five','sample'),('five','outfitSample')),
    ]+([('armory',('five','weapons'),('five','armory'))] if arsenal else [])

def control_hash():
    modules=Path(__file__).resolve().parent
    return hashlib.sha256(b''.join(p.read_bytes()for p in sorted(modules.glob('*.mjs')))).hexdigest()

def route_hash():
    return hashlib.sha256((Path(__file__).resolve().parent/'branches/mission.mjs').read_bytes()).hexdigest()

def gun_hash():
    module=Path(__file__).resolve().parent/'branches/armory.mjs'
    return hashlib.sha256(module.read_bytes()).hexdigest()

def verify_repeat(directory,source):
    pin=json.loads((source/'five-simulation.json').read_text())
    reference=json.loads((directory/'five-manifest.json').read_text())
    assert pin['controls']==reference['controlsSHA256']
    count=0
    for name,(_,_,n) in selected('five').items():
        if not n:continue
        f=source/'measurements'/(key('five',name)+'.jsonl')
        if not f.exists():continue
        if name=='annex':assert json.loads((source/'five-annex-control.json').read_text())['sha256']==reference['routeControllerSHA256']
        if name=='armory':
            assert json.loads((source/'five-armory-control.json').read_text())['sha256']==reference['gunControllerSHA256']
        original=filename(directory,'five',name)
        actual=f.read_bytes()
        same=actual==gzip.decompress(original.read_bytes())
        assert same,'Различие в журнале '+name
        assert n==len(actual.splitlines())
        count+=n
        print('Побайтно совпало',name,n)
    assert count>0,'В каталоге нет повторных попыток 5.0'
    reject=source/'analysis/five-reject.json'
    if reject.exists():
        assert json.loads(reject.read_text())==json.loads((directory/'five-reject.json').read_text())
        print('Совпали все счётчики отказов')
    print('Проверено повторных попыток',count)

def seal(game,source,directory):
    build=tag(game)
    assert game!=directory and game not in directory.parents or directory==Path(__file__).resolve().parent/'results'
    directory.mkdir(exist_ok=True,parents=True)
    records={}
    node=subprocess.check_output(['node','--version'],text=True).strip()
    meta=dict(node=node,gameFilesSHA256=identity(game),rows=records)
    if build=='five':
        stamp=json.loads((source/'five-simulation.json').read_text())
        assert stamp['game']==meta['gameFilesSHA256'] and stamp['node']==node
        assert stamp['controls']==control_hash()
        routeHash=json.loads((source/'five-annex-control.json').read_text())['sha256']
        assert routeHash==route_hash()
        gunHash=json.loads((source/'five-armory-control.json').read_text())['sha256']
        assert gunHash==gun_hash()
        meta.update(schema=2,inputs=inputs(game),controlsSHA256=stamp['controls'],
                    routeControllerSHA256=routeHash,gunControllerSHA256=gunHash)
        for name,lhs,rhs in comparisons():
            if lhs[0]=='base':assert filename(directory,*lhs).exists(),'Сначала сохраните эталон 4.0'
    # Test the entire source batch before replacing an earlier observation.
    for name,(_,_,n) in selected(build).items():
        stem=key(build,name)
        if n:
            trials=read(source/'measurements'/(stem+'.jsonl'))
            assert len(trials)==n,stem
            coverage(name,trials)
        else:
            assert json.loads((source/'analysis'/(stem+'.json')).read_text())['version']==('5.0' if build=='five' else '4.0')
    for name,(_,_,n) in selected(build).items():
        stem=key(build,name)
        if n:
            source_file=source/'measurements'/(stem+'.jsonl')
            target=filename(directory,build,name)
            target.write_bytes(compressed(source_file.read_bytes()))
            data=summarize(target)
            records[target.name]=n
        else:
            data=json.loads((source/'analysis'/(stem+'.json')).read_text())
        write(directory/(stem+'.json'),data)
    if build=='five':
        write(directory/'paired-offers.json',offer_stats(directory))
        write(directory/'paired-wallet.json',offer_stats(directory,matched_wallet))
        write(directory/'paired-signals.json',warning_times(directory))
        for name,lhs,rhs in comparisons():
            write(directory/('paired-'+name+'.json'),summarize(filename(directory,*lhs),filename(directory,*rhs)))
    write(directory/(build+'-manifest.json'),meta)

def coverage(name,rows):
    """Reject missing cells even if a different trial padded the row count."""
    def assert_cells(*keys):
        c=Counter(tuple(r[k]for k in keys)for r in rows)
        assert all(n==1 for n in c.values()),(name,keys)
    drivers={'supply','breach'}
    campaigns={
        'grid':('ВЫХОД',16,[0,5,10],drivers),
        'economy':('ОБМЕН',8,[0,5,10],{'keep','recycle','shelf','supply'}),
        'levels':('УРОВЕНЬ',3,[1,2,3,4,6,7,8,9],{'supply'}),
        'weapons':('ОРБИТА',3,[0],{'supply'}),
        'sample':('ПРОБА',1,[0,10],drivers),
    }
    campaigns.update(
        outfit=campaigns['grid'],
        armory=campaigns['weapons'],
        outfitSample=campaigns['sample'],
        reuse=('ПЕРЕПЛАВКА',3,[0,10],{'leave','scrap','reclaim'}),
        protocols=('БЕЗДНА',2,[5],{str(i)for i in range(16)}),
        duties=('НАРЯД',3,[5],{'medic','bridge','master','tuner','route','abyss'}),
        builds=('СБОРКА',3,[5,10],{'plain','pulse','guard','first','second','transfer','trial'}))
    codes=lambda label,n:{label+'-'+str(i+1).zfill(3) for i in range(n)}
    seeds={r['seed']for r in rows}
    weapons={r['gun']for r in rows}
    starter=dict(vanguard='blade',sniper='rifle',titan='hammer',ghost='twins',engineer='gravity',conduit='arc')
    if name in campaigns or name in ('foundry','annex'):
        if name=='annex':
            assert {r['level'] for r in rows}=={5}
            assert {r['target']for r in rows}=={'collect','destroy','escape','lasers'}
            assert len(seeds)==8
            for mission in {r['target']for r in rows}:
                assert len({r['seed']for r in rows if r['target']==mission})==2
            assert all(len(r['doors'])<3 or r['doors'][2][1]==r['target'] for r in rows)
        elif name=='foundry':
            assert {r['policy']for r in rows}=={'keep','recycle'}
            for lvl in (0,5):
                assert len({r['seed']for r in rows if r['level']==lvl})==6
        else:
            prefix,n,levels,policies=campaigns[name]
            assert seeds==codes(prefix,n)
            assert set(levels)=={r['level']for r in rows}
            assert policies=={r['policy']for r in rows}
        if name in ('weapons','armory'):
            assert len(weapons)==11
        else:
            assert all(r['gun']==('rifle'if name=='duties' and r['policy']=='tuner'else starter[r['role']])for r in rows)
        if name=='armory':
            for w in weapons:
                seen=[r['tracking']for r in rows if r['gun']==w]
                assert all(sum(t[k] for t in seen)>0 for k in ('primary','secondary'))
            for r in rows:
                t=r['tracking']
                assert t['exact']==r['quick'] and t['resonance']==r['resonance']
                assert 0<=t['hits']<=t['primary']+t['secondary']
                assert t['primary']+t['secondary']>0
                paid=[v for v in r['ledger'] if v[1].startswith('service:')]
                assert len(paid)==len(r['honing'])<=1
                assert not paid or paid[0][1]=='service:tune' and paid[0][4]==-2
        if name=='builds':
            selected_styles={r['config']['specialty']for r in rows if r['policy']in ('first','second')}
            assert len(selected_styles)==12 and '' not in selected_styles
        if name=='protocols':
            sets={tuple(r['config']['protocols']) for r in rows}
            assert len(sets)==16 and any(len(p)==4 for p in sets)
        if name=='duties':
            assert all(r['config']['contract']==r['policy']for r in rows)
        if rows[0]['version']=='5.0' and 'accounts' in rows[0]:
            for r in rows:
                assert r['cargo']<=6
                assert r['credits']==r['initial']['credits']+r['accounts']['earned']-r['accounts']['spent']
                assert r['contour']['fails']==r['misses']
                assert all(r['uses'][k]>=3 for k in r['evolutions'])
        assert_cells('seed','role','gun','level','policy')
    elif name=='boss':
        assert seeds==codes('ПУЛЬС',12) and weapons=={'hammer','rifle'}
        assert {r['mode']for r in rows}=={'QR','Q-','-R','--'}
        assert_cells('seed','role','gun','mode')
    elif name in ('tour','duel'):
        assert seeds==codes('ПУЛЬС',12) and weapons=={'hammer','rifle'}
        assert {r['shop']for r in rows}==({True,False}if name=='tour'else{False})
        assert {r['mask']for r in rows}==set(range(32))
        assert_cells('seed','gun','shop','mask')
    else:
        assert name in ('stress','probe')
        assert seeds==(codes('ВЫХОД',16)if name=='stress'else codes('ПУЛЬС',24))
        assert {r['shop']for r in rows}==({True}if name=='stress'else{False,True})
        assert {r['label']for r in rows}=={'stock','cover2.1','cover1.7','armour10','armour8','hp152','shield38','regen0','regen25','regen50','regen75'}
        assert weapons=={'hammer'}
        assert_cells('seed','gun','shop','label')

def milestones(directory):
    history=directory/'history'
    if not (history/'manifest.json').exists():return
    meta=json.loads((history/'manifest.json').read_text())
    for item in meta.values():
        path=history/item['file']
        if path.name.endswith('.jsonl.gz'):
            raw=gzip.decompress(path.read_bytes())
            rows=read(path)
            if path.name=='pre-caravan.jsonl.gz':
                assert len(rows)==item['n']==6
                assert all(r['role']=='engineer' and r['config']['specialty']=='skiff' for r in rows)
                assert {(r['seed'],r['level']) for r in rows}=={
                    ('СБОРКА-00'+str(i),level) for i in (1,2,3)for level in (5,10)}
                current=filename(directory,'five','builds')
                if current.exists():
                    lines=gzip.decompress(current.read_bytes()).splitlines(keepends=True)
                    assert len(lines)==item['fullN']==252
                    replacement={json.loads(line)['id']:line for line in raw.splitlines(keepends=True)}
                    previous=b''.join(replacement.get(json.loads(line)['id'],line) for line in lines)
                    assert hashlib.sha256(previous).hexdigest()==item['fullSHA256']
            else:
                assert len(rows)==24
                coverage('sample',rows)
            assert item['wins']==sum(r['win']for r in rows)
            for r in rows:
                assert r['credits']==r['initial']['credits']+sum(x[3]for x in r['ledger'])
                assert r['parts']==r['initial']['parts']+sum(x[4]for x in r['ledger'])
            if path.name!='pre-caravan.jsonl.gz':assert all(not any(r['config'].values())for r in rows)
        else:
            raw=path.read_bytes()
            assert json.loads(raw)['hands']==7200
        assert hashlib.sha256(raw).hexdigest()==item['sourceSHA256']

def check(directory,build):
    manifest=json.loads((directory/(build+'-manifest.json')).read_text())
    milestones(directory)
    arsenal=manifest.get('schema',1)>=2
    for name,(_,_,n) in selected(build).items():
        if name=='armory' and not arsenal:
            assert not filename(directory,build,name).exists()
            continue
        stem=key(build,name)
        report=json.loads((directory/(stem+'.json')).read_text())
        if not n:
            if name=='reject':
                assert report['hands']==7200 and report['transitions']['swaps']==7200
                assert len(report['table'])==7
                for rows in report['table'].values():
                    for row in rows.values():assert row['hands']==7200
            else:
                assert name=='census' and len(report['choices'])==12
                assert sum(r['maps']for r in report['census'].values())==165000
            continue
        path=filename(directory,build,name)
        rows=read(path)
        assert len(rows)==n==manifest['rows'][path.name],stem
        coverage(name,rows)
        assert report==neutral(summarize(path)),stem
        if name in ('grid','outfit') and build=='five':
            paid=report['systems']['complete']['services']
            if name=='outfit':assert paid.get('tune',0)>0
            else:assert not paid
        if 'job' in rows[0]:
            assert all(r['job']==name for r in rows)
            assert all(r['version']==('4.0' if build=='base' else '5.0') for r in rows)
            if build=='five' and name!='boss':assert all('accounts' in r for r in rows)
            assert len({r['role']for r in rows})==6
        else:
            assert all(r['kind']==name for r in rows)
        print(stem,n,report['sourceSHA256'][:16],flush=True)
    if build=='five':
        assert json.loads((directory/'paired-offers.json').read_text())==neutral(offer_stats(directory))
        assert json.loads((directory/'paired-wallet.json').read_text())==neutral(offer_stats(directory,matched_wallet))
        if arsenal:assert json.loads((directory/'paired-signals.json').read_text())==neutral(warning_times(directory))
        for name,lhs,rhs in comparisons(arsenal):
            pair=json.loads((directory/('paired-'+name+'.json')).read_text())
            assert pair==neutral(summarize(filename(directory,*lhs),filename(directory,*rhs))),name
        print('Сверены парные серии между версиями и с включением услуг.',flush=True)
    if build=='base':
        # The modified copy with all switches on must match real game fights.
        get=lambda name:read(filename(directory,build,name))
        titan={(r['seed'],r['gun']):r for r in get('boss') if r['role']=='titan' and r['mode']=='QR'}
        stock={(r['seed'],r['shop']):r for r in get('probe') if r['label']=='stock'}
        boss=[r for r in get('duel') if r['mask']==31]
        run=[r for r in get('tour') if r['mask']==31 and r['gun']=='hammer']
        assert len(boss)==len(run)==24
        for r in boss:
            other=titan[r['seed'],r['gun']]
            assert all(r[k]==other[k]for k in ('win','sec','hp','shield','raw','hpLost','res','cause'))
        for r in run:
            other=stock[r['seed'],r['shop']]
            assert all(r[k]==other[k] for k in r if k not in ('id','label','kind'))
        aggressive={r['seed']:r for r in get('grid') if r['level']==10 and r['role']=='titan' and r['policy']=='breach'}
        pressure=[r for r in get('stress') if r['label']=='stock']
        assert len(pressure)==16
        for r in pressure:
            other=aggressive[r['seed']]
            assert all(r[k]==other[k]for k in ('win','sec','hp','kills'))
            assert r['nodes']==other['cleared'] and sorted(r['mods'])==other['mods']
            assert r['orders']==len(other['orders']) and r['res']==other['resonance']
            assert r['route']==''.join(q[-1] for q in other['map'])
        print('Сверка Титана прошла для 24 финалов и 40 полных попыток.',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('--add',nargs=2,type=Path,metavar=('GAME','MEASUREMENTS'))
    parser.add_argument('--build',choices=('base','five','both'))
    parser.add_argument('--repeat',type=Path,help='Сравнить завершённые повторные серии 5.0 с журналами релиза')
    parser.add_argument('--against',type=Path,help='Проверить игровые модули текущей 5.0 против снимка')
    args=parser.parse_args()
    directory=args.directory.resolve()
    if args.add:
        game,source=[p.resolve() for p in args.add]
        seal(game,source,directory)
    if args.against:
        current=args.against.resolve()
        assert tag(current)=='five'
        manifest=json.loads((directory/'five-manifest.json').read_text())
        actual=inputs(current)
        expected=manifest['inputs']
        changed=[name for name in sorted(set(actual)|set(expected)) if actual.get(name)!=expected.get(name)]
        if changed:raise RuntimeError('Изменились входы симуляции: '+', '.join(changed))
        assert identity(current)==manifest['gameFilesSHA256']
        assert control_hash()==manifest['controlsSHA256'],'Изменились управляющие сценарии'
        assert route_hash()==manifest['routeControllerSHA256'],'Изменился сценарий дополнительного маршрута'
        if manifest.get('schema',1)>=2:
            assert gun_hash()==manifest['gunControllerSHA256'],'Изменился сценарий настройки оружия'
        print('Снимок и управляющие сценарии совпадают, модулей игры',len(actual))
    if args.repeat:verify_repeat(directory,args.repeat.resolve())
    target=args.build or (tag(game) if args.add else 'both' if (directory/'five-manifest.json').exists() else 'base')
    for build in (('base','five') if target=='both' else (target,)):
        check(directory,build)
