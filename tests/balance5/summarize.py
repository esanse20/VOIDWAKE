"""Aggregate completed campaign JSONL or the Titan factorial experiment.

Stdlib only. Durations use simulation clocks, never render/performance timers.
All win-only columns have separate sample sizes. The compressed evidence
contains the exact route, outcomes and counts for every measured run.
"""
from collections import Counter, defaultdict
from pathlib import Path
from itertools import combinations
from statistics import mean, median
import argparse
import gzip
import hashlib
import json
import math
import sys

def raw_data(path):
    data=Path(path).read_bytes()
    return gzip.decompress(data) if str(path).endswith('.gz') else data

def read(path):
    rows = [json.loads(row) for row in raw_data(path).splitlines() if row.strip()]
    assert rows and len({r['id'] for r in rows}) == len(rows), 'empty or duplicate trials'
    return rows

def avg(seq):
    rows = list(seq)
    return round(mean(rows), 3) if rows else None

def quantiles(seq):
    data = sorted(seq)
    if not data:
        return {'n':0}
    p = lambda q:data[math.ceil(q * len(data))-1]
    return dict(n=len(data), mean=avg(data), median=round(median(data), 3), p10=p(.1), p90=p(.9), low=min(data), high=max(data))

def group(rows, keys):
    out = defaultdict(list)
    for r in rows:
        key = '/'.join(str(r[k]) for k in keys.split(','))
        out[key].append(r)
    return dict(sorted(out.items()))

def titanStats(rows):
    results = dict(n=len(rows), wins=sum(row['win'] for row in rows))
    for label in ('sec', 'hp', 'hpLost', 'raw', 'shield', 'extra', 'hits', 'q', 'res', 'nodes', 'casts', 'perfect', 'cracks'):
        if label in rows[0]:
            results[label] = avg(r[label] for r in rows)
    results['passedShield']=avg(r['raw']-r['shield']for r in rows)
    results['causes'] = Counter(r['cause'] for r in rows if not r['win'])
    return results

def contrast(pairs):
    """Report effect of disabling one source, averaging all other factors."""
    assert pairs
    changed = dict(pairs=len(pairs),
        lost=sum(a['win'] and not b['win'] for a,b in pairs),
        gained=sum(not a['win'] and b['win'] for a,b in pairs),
        winDeltaPct=avg((int(b['win'])-int(a['win']))*100 for a,b in pairs))
    changed['shieldPenetrationDelta']=avg((b['raw']-b['shield'])-(a['raw']-a['shield'])for a,b in pairs)
    for k in ('hpLost', 'nodes', 'sec', 'hits', 'raw', 'shield'):
        if k in pairs[0][0]:
            changed[k+'Delta'] = avg(b[k]-a[k] for a,b in pairs)
    same = [(a,b) for a,b in pairs if a['win'] and b['win']]
    changed['bothWon'] = len(same)
    changed['pairedHullDeltaWins'] = avg(b['hpLost']-a['hpLost'] for a,b in same)
    changed['pairedPenetrationDeltaWins'] = avg((b['raw']-b['shield'])-(a['raw']-a['shield']) for a,b in same)
    # A seed, not a row, is the smallest independent unit of route generation.
    by_code=defaultdict(list)
    for a,b in pairs:
        assert a['seed']==b['seed'] and a['gun']==b['gun']
        by_code[a['seed']].append(int(b['win'])-int(a['win']))
    changed['perSeedWinDeltaPct']=quantiles(round(100*mean(block),3) for block in by_code.values())
    changed['seedsWorse']=sum(sum(block)<0 for block in by_code.values())
    changed['seedsBetter']=sum(sum(block)>0 for block in by_code.values())
    return changed

def factorial(rows):
    index = {(r['seed'], r['gun'], r['shop'], r['mask']):r for r in rows}
    assert len(rows)==len(index)
    labels = ['cover','armour','hp','shield','regen']
    out = dict(n=len(rows), bitOrder=labels)
    assert len(rows) == 32 * len(group(rows, 'seed,gun,shop'))
    out['cells'] = {mask:titanStats(v) for mask,v in group(rows, 'mask').items()}
    out['weapons'] = {mask:titanStats(v) for mask,v in group(rows, 'gun,mask').items()}
    out['all'] = {mask:titanStats(v) for mask,v in group(rows, 'gun,shop,mask').items()}
    out['main'],out['byWeapon'],out['individual'],out['interactions'] = {},{},{},{}
    for pos,key in enumerate(labels):
        bit = 1<<pos
        pairs = [(r,index[(s,g,t,m^bit)]) for (s,g,t,m),r in index.items() if m&bit]
        out['main'][key] = contrast(pairs)
        out['individual'][key] = contrast([(a,b) for a,b in pairs if a['mask']==31])
        for weapon in sorted({a['gun'] for a,b in pairs}):
            out['byWeapon'][weapon+'/'+key] = contrast([(a,b) for a,b in pairs if a['gun']==weapon])
        for p2,k2 in enumerate(labels[:pos]):
            # Difference of conditional effects. Sign convention is the same as main.
            A = contrast([(a,b) for a,b in pairs if a['mask'] & (1<<p2)])
            B = contrast([(a,b) for a,b in pairs if not a['mask'] & (1<<p2)])
            out['interactions'][key+'/'+k2] = dict(otherOn=A['winDeltaPct'],otherOff=B['winDeltaPct'],
                gap=round(A['winDeltaPct']-B['winDeltaPct'],3),
                hullOn=A['shieldPenetrationDelta'], hullOff=B['shieldPenetrationDelta'],
                hullGap=round(A['shieldPenetrationDelta']-B['shieldPenetrationDelta'],3))
    # Exact balanced effects of *all* interactions on win rate. "Disabled"
    # is +1. For a single switch this agrees with contrast(). Higher orders
    # compare the two sign groups, not the impact of simultaneous removal.
    out['factorContrastsPct']={}
    for mask in range(1,32):
        label='/'.join(name for i,name in enumerate(labels) if mask & (1<<i))
        parity=lambda r:bin(r['mask']&mask).count('1')%2
        plus=[r for r in rows if not parity(r)]
        minus=[r for r in rows if parity(r)]
        assert len(plus)==len(minus)
        answer=round((clean(plus)-clean(minus))*100/len(plus),3)
        out['factorContrastsPct'][label]=answer
        if label in labels:
            assert abs(out['main'][label]['winDeltaPct']-answer)<.002
    return out

def probes(rows):
    cells = group(rows,'label')
    get = lambda r:(r['seed'],r['gun'],r['shop'])
    ref = {get(r):r for r in cells['stock']}
    assert all(len(v)==len(ref) for v in cells.values())
    return dict(n=len(rows), cells={k:titanStats(v) for k,v in cells.items()},
                pairs={k:contrast([(ref[get(r)],r) for r in v]) for k,v in cells.items()},
                sales={k:titanStats(v) for k,v in group(rows,'shop,label').items()})

def clean(rows):
    return sum(row['win'] for row in rows)

def category(rows):
    return dict(n=len(rows), wins=clean(rows))

def details(rows):
    wins = [r for r in rows if r['win']]
    deaths = [r['death'] for r in rows if not r['win']]
    cues = [d for d in deaths if d['matched'] and d['lead']>=.35]
    groups = group(rows, 'seed')
    equal = group(rows, 'seed,level')
    def key(r):
        return tuple(tuple(x) for x in r['doors'])
    builds = lambda r: (r['gun'],tuple(r['mods']),r['tech'],r.get('pact'))
    distinct = lambda xs:len(set(xs))
    kinds = Counter(d[0] for r in rows for d in r['doors'])
    picked = Counter(m for r in rows for m in r['mods'])
    offers = Counter()
    jobs = defaultdict(Counter)
    count = Counter()
    names = defaultdict(Counter)
    sectors = defaultdict(list)
    funding = defaultdict(list)
    for r in rows:
        assert len(r['doors'])==len(r['rooms'])==r['cleared']+int(not r['win'])
        assert len(r['sectors'])==r['cleared']//8
        assert r['credits']==r['initial']['credits']+sum(x[3] for x in r['ledger'])
        assert r['parts']==r['initial']['parts']+sum(x[4] for x in r['ledger'])
        assert r['win']==('death' not in r)
        previous=0
        old_credits,old_parts=r['initial']['credits'],r['initial']['parts']
        for i,t,c,p,h in r['sectors']:
            sectors[i].append((round(t-previous,3), c, p, h))
            lines=[q for q in r['ledger'] if 8*(i-1)<q[0]<=8*i]
            gross=sum(max(0,q[3]) for q in lines)
            spent=sum(-min(0,q[3]) for q in lines)
            gained=sum(max(0,q[4]) for q in lines)
            consumed=sum(-min(0,q[4]) for q in lines)
            assert old_credits+gross-spent==c and old_parts+gained-consumed==p
            old_credits,old_parts=c,p
            costs=lambda k:sum(-min(0,q[3])for q in lines if q[1]==k)
            funding[i].append(dict(gross=gross,spent=spent,earnedParts=gained,spentParts=consumed,
                                   paidHeal=costs('service'),paidOrders=costs('order'),paidModules=costs('module')))
            previous=t
        keys = set(r['activations'])|set(r['mounted'])
        for keycode in keys:
            v = names[keycode]
            v['fitted'] += int(keycode in r['mounted'])
            v['rooms'] += r['mounted'].get(keycode,0)
            v['proc'] += r['activations'].get(keycode,0)
            v['active'] += int(r['activations'].get(keycode,0)>0)
            v['activeWins'] += int(r['activations'].get(keycode,0)>0 and r['win'])
        for door,room in zip(r['doors'],r['rooms']):
            categoryname,task,special,red=door
            at,t,fight,end,hurt,hp,credits,parts,swap,reason=room
            count['red'] += red
            count['rooms'] += 1
            count['swapped'] += swap
            if special:
                count[special] += 1
            if not task:
                continue
            v=jobs[task]
            v['attempts']+=1
            v[end]+=1
            if reason:
                v[reason]+=1
            v['seconds']+=fight
            v['received']+=hurt
            v['unhurt']+=int(hurt==0)
        for _,k,item,c,p,hull in r['ledger']:
            if c<0:
                count['spent']-=c
                count['paid:'+k]-=c
            elif c>0:
                count['gross']+=c
                count['earned:'+k]+=c
            if k=='fit' and p<0:
                count['partsToRepair']-=p
            if k=='reroll':
                count['reroll']+=1
        for shop in r['shop']:
            count['shops']+=1
            count['heals']+=shop['heals']
            count['relevant']+=int(shop['possible']>0)
            count['affordable']+=int(shop['available'])
            count['worthwhile']+=int(shop['useful'])
        for p in r['purchases']:
            count['bought:'+p['kind']]+=1
            count['used:'+p['kind']]+=int(p['equipped'])
        count['meltable']+=r['economy']['recycleAvailable']
        count['melted']+=r['economy']['recycled']
        seen = Counter()
        for at,chosen,cards,rerolled in r['decisions']:
            if rerolled:
                offers['rerolledHands']+=1
            for hand in [cards]+([rerolled] if rerolled else []):
                # If rerolled the entire first hand was declined.
                offers['hands']+=1
                for item in hand:
                    offers['shown']+=1
                    offers['thirdOrLater']+=int(seen[item]>=2)
                    if item=='tech':
                        offers['tech']+=1
                        offers['lateTech']+=int(seen[item]>=2)
                        offers['techTaken']+=int(chosen=='tech' and hand==(rerolled or cards))
                    if chosen!=item or hand!=(rerolled or cards):
                        seen[item]+=1
        if r['win']:
            count['wonSpent']+=sum(-min(0,q[3]) for q in r['ledger'])
            count['wonGross']+=sum(max(0,q[3]) for q in r['ledger'])
            count['wonStart']+=r['initial']['credits']
    tasks = {}
    for k,v in jobs.items():
        v['seconds'] = round(v['seconds']/v['attempts'],3)
        v['received'] = round(v['received']/v['attempts'],3)
        tasks[k]=v
    return dict(n=len(rows), wins=len(wins), loss=len(deaths),
        rooms=avg(r['cleared'] for r in rows), sec=quantiles(r['sec'] for r in wins),
        fight=quantiles(r['fight'] for r in wins), credits=quantiles(r['credits'] for r in wins),
        lastShop=quantiles(r['shop'][-1]['rest'] for r in wins if r['shop']),
        afterShop=quantiles(r['credits']-r['shop'][-1]['rest'] for r in wins if r['shop']),
        endingParts=quantiles(r['parts'] for r in wins),
        levels=Counter(r['level'] for r in rows),
        totalOpenings=distinct(key(r) for r in wins),
        pathsPerSeed=avg(distinct(key(r) for r in v) for v in groups.values()),
        startsPerSeed=avg(distinct(key(r)[:8] for r in v if len(r['rooms'])>=8)for v in groups.values()),
        pathsPerSeedWon=avg(distinct(key(r) for r in v if r['win']) for v in groups.values()if clean(v)),
        pathsPerSeedLevelWon=avg(distinct(key(r) for r in v if r['win']) for v in equal.values()if clean(v)),
        pathsPerSeedLevel8=avg(distinct(key(r)[:8] for r in v if len(r['rooms'])>=8)for v in equal.values()),
        completeLayouts=distinct(tuple(r['map']) for r in wins),
        buildsWon=distinct(builds(r) for r in wins),slots=quantiles(len(r['mods']) for r in wins),
        cargo=quantiles(r['cargo'] for r in wins), modulesUsed=len({k for r in rows for k in r['used']}),
        popular=dict(picked.most_common(8)), mix=kinds, stats=count, offers=offers,
        tasks=tasks, activations=names, triggered=avg(len(r['activations']) for r in wins),
        causes=Counter(d['source'] for d in deaths), warning=dict(deaths=len(deaths), signalled=len(cues),
            matched=sum(d['matched']>0 for d in deaths),
            targeted=sum(d['type']!='bullet' for d in cues),
            projectiles=sum(d['type']=='bullet' for d in cues),
            overlaps=sum(d.get('overlap',0)>1 for d in deaths),
            dashReady=sum(d.get('dash')==0 for d in deaths),
            lead=quantiles(d['lead'] for d in deaths), short=Counter(d['source'] for d in deaths if d['lead']<.35)),
        cashflow={i:{key:avg(o[key]for o in ledgers)for key in ledgers[0]}for i,ledgers in funding.items()},
        stage={i:dict(n=len(v), sec=avg(r[0] for r in v),credits=avg(r[1]for r in v),
                           parts=avg(r[2]for r in v), hp=avg(r[3]for r in v))for i,v in sectors.items()})

def brief(rows):
    wins = [r for r in rows if r['win']]
    marks = [q for r in rows for q in r['purchases']]
    return dict(n=len(rows),wins=len(wins),cleared=avg(r['cleared']for r in rows),
        sec=avg(r['sec'] for r in wins),fight=avg(r['fight'] for r in wins),
        credits=avg(r['credits'] for r in wins),orders=sum(len(r['orders']) for r in rows),
        spent=avg(sum(-min(0,x[3])for x in r['ledger'])for r in wins),
        uses=sum(q['equipped']for q in marks),
        uniqueBuilds=len({tuple(r['mods']) for r in wins}),
        mounted=avg(len(r['mounted'])for r in rows),
        links=avg(len(r['activations'])for r in rows),
        mods=dict(Counter(m for r in rows for m in r['mods']).most_common(5)),
        failure=sum(r['misses']for r in rows),deaths=Counter(r['death']['source']for r in rows if not r['win']))

def market(rows):
    by = lambda k:{(r['seed'],r['role'],r['level']):r for r in rows if r['policy']==k}
    def effects(ref,treated,level=None):
        a,b = by(ref),by(treated)
        assert a.keys()==b.keys()
        pairs = [(r,b[k])for k,r in a.items()if level is None or k[2]==level]
        orders=treated=='supply'
        uses=lambda r:len(r['orders']) if orders else r['economy']['recycled']
        subset = [(r,t)for r,t in pairs if uses(t)]
        agree = sum(x['doors']==y['doors'] for x,y in subset)
        survivors = [(r,t) for r,t in subset if r['win'] and t['win']]
        return dict(n=len(pairs),taken=len(subset),transactions=sum(uses(t) for r,t in subset),
            routesAgreed=agree,old=clean(x for x,y in pairs),new=clean(y for x,y in pairs),
            lost=sum(x['win'] and not y['win']for x,y in pairs),
            gained=sum(not x['win'] and y['win'] for x,y in pairs),both=len(survivors),
            funds=avg(y['credits']-x['credits']for x,y in survivors),
            links=avg(len(y['activations'])-len(x['activations'])for x,y in survivors),
            seconds=avg(y['sec']-x['sec']for x,y in survivors),
            changed=sum(x['mods']!=y['mods']for x,y in survivors))
    policies={r['policy'] for r in rows}
    return {k:{str(level) if level is not None else 'all':effects(ref,k,level)
               for level in [None]+sorted({r['level']for r in rows})}
            for ref,k in [('shelf','supply'),('keep','recycle')] if {ref,k}<=policies}

def build_dispersion(rows):
    # Module overlap conditioned on the same starter class and weapon, or on
    # the same route code. No differences in weapon IDs are counted here.
    winners = [r for r in rows if r['win']]
    result = {}
    for key in ('level,policy,role', 'level,policy,seed', 'level,policy,seed,gun',
                'level,policy,role,gun','level,policy,seed,role'):
        diffs = []
        for g in group(winners,key).values():
            for a,b in combinations(g,2):
                x,y = set(a['mods']),set(b['mods'])
                if x or y:diffs.append(round(1-len(x&y)/len(x|y),4))
        result[key]=quantiles(diffs)
    return result

def campaigns(rows):
    same = {r['version'] for r in rows}
    assert len(same)==1 and len({r['job'] for r in rows})==1
    compact = lambda k:{a:brief(v) for a,v in group(rows,k).items()}
    full = lambda k:{a:details(v) for a,v in group(rows,k).items()}
    market_data = market(rows) if rows[0]['job'] in ('economy','foundry') else None
    additional={}
    if rows[0]['version']=='5.0' and 'rig' in rows[0]:
        sys.dont_write_bytecode=True
        from extra import extra
        additional['systems']=extra(rows,group)
    return dict(version=same.pop(), job=rows[0]['job'],market=market_data,dispersion=build_dispersion(rows),
        seeds=sorted({r['seed'] for r in rows}),all=details(rows),
        policies=full('policy'),levels=full('level'),cells=full('level,policy'),
        roles=compact('role'),kits=compact('role,level'),scores=compact('role,level,policy'),
        guns=compact('gun'), classDetail=full('role'), **additional)

def bosses(rows):
    assert all(r['job']=='boss' for r in rows)
    partial = lambda cols:{k:titanStats(v) for k,v in group(rows,cols).items()}
    output = dict(n=len(rows),seeds=sorted({r['seed']for r in rows}),all=partial('role,mode'),
                  weapons=partial('role,gun,mode'))
    changes={}
    for role, rs in group(rows,'role').items():
        lookup={(r['seed'],r['gun'],r['mode']):r for r in rs}
        for switch,modes in [('Q',['-R','--']),('R',['Q-','--'])]:
            pairs=[]
            for (s,g,m),result in lookup.items():
                if m not in modes:
                    continue
                full = 'Q'+m[1] if switch=='Q' else m[0]+'R'
                pairs.append((lookup[(s,g,full)],result))
            changes[role+'/'+switch]=contrast(pairs)
    output['effects']=changes
    return output

def paired(rows,other):
    getkey=lambda r:(r['seed'],r['role'],r['gun'],r['level'],r['policy'])
    a,b=[{getkey(x):x for x in seq}for seq in (rows,other)]
    assert a.keys()==b.keys()
    def compare(rs):
        both = [(r,b[getkey(r)])for r in rs if r['win'] and b[getkey(r)]['win']]
        return dict(n=len(rs),old=clean(rs),new=clean(b[getkey(r)]for r in rs),
            lost=sum(r['win'] and not b[getkey(r)]['win']for r in rs),
            gained=sum(not r['win'] and b[getkey(r)]['win']for r in rs),
            both=len(both), pairedSec=avg(y['sec']-x['sec']for x,y in both),
            pairedCredits=avg(y['credits']-x['credits']for x,y in both),
            pairedFight=avg(y['fight']-x['fight']for x,y in both),
            pairedGross=avg(sum(max(0,q[3])for q in y['ledger'])-sum(max(0,q[3])for q in x['ledger'])for x,y in both),
            pairedSpent=avg(sum(min(0,q[3])for q in x['ledger'])-sum(min(0,q[3])for q in y['ledger'])for x,y in both),
            pairedLinks=avg(len(y['activations'])-len(x['activations'])for x,y in both),
            failedChange=sum(b[getkey(r)]['misses']-r['misses']for r in rs),
            changedBuilds=sum(x['mods']!=y['mods']for x,y in both),
            changedRoutes=sum(x['doors']!=y['doors']for x,y in both))
    x={k:{g:compare(seq)for g,seq in group(rows,k).items()}for k in ('role','level','level,policy','role,level','role,level,policy')}
    x['overall']=compare(rows)
    if rows[0]['job']=='weapons' and other[0]['job']=='armory':
        x['gun']={k:compare(g)for k,g in group(rows,'gun').items()}
        prefixCount=0
        for key,r in a.items():
            current=b[key]
            cash=[v[0]for v in current['ledger'] if v[1]=='service:tune']
            limit=cash[0]-1 if cash else len(r['rooms'])
            if not cash:assert current['rooms']==r['rooms']
            for field in ('rooms','map','doors'):
                assert r[field][:limit]==current[field][:limit],(key,field)
            prefixCount+=limit
        x['identicalPriorRooms']=prefixCount
    return x

def summarize(trials, compare=None):
    rows=read(trials)
    if compare:
        data=paired(rows,read(compare))
    elif rows[0].get('job')=='boss':
        data=bosses(rows)
    elif 'mask' in rows[0]:
        data=probes(rows) if rows[0]['kind'] in ('probe','stress') else factorial(rows)
    else:
        data=campaigns(rows)
    data['sourceSHA256']=hashlib.sha256(raw_data(trials)).hexdigest()
    if compare:
        data['comparisonSHA256']=hashlib.sha256(raw_data(compare)).hexdigest()
    return data

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('trials')
    parser.add_argument('--compare')
    parser.add_argument('--brief',action='store_true',help='Короткая сводка для повторного измерения')
    options=parser.parse_args()
    data=summarize(options.trials,options.compare)
    if options.brief:
        if options.compare:
            data={k:data[k]for k in ('overall','level,policy')}
        elif 'scores' in data:
            data={k:{'attempts':v['n'],'wins':v['wins'],'sec':v['sec'].get('mean'),
                     'fight':v['fight'].get('mean'),'credits':v['credits'].get('mean'),
                     'signalled':v['warning']['signalled'],'deaths':v['warning']['deaths']}
                  for k,v in data['cells'].items()}
        else:
            data={k:v for k,v in data.items() if k in ('n','main','individual','pairs','effects')}
    json.dump(data,sys.stdout,ensure_ascii=False,allow_nan=False,sort_keys=True,
              separators=(',',':'),indent=2 if options.brief else None)
    print()
if __name__=='__main__':
    main()
