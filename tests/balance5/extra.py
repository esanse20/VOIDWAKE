"""Additional 5.0 outcomes. All counters come from completed JSONL rows."""
from collections import Counter
from statistics import mean

def avg(seq):
    values=list(seq)
    return round(mean(values),3) if values else None

def measure(rows):
    wins=[r for r in rows if r['win']]
    services,spending,active,rig,duels,commands,events,links=(Counter() for _ in range(8))
    for r in rows:
        rig.update(r['rig'])
        links.update(r['evolutions'].values())
        for at,kind,product,credit,parts,hull in r['ledger']:
            if kind.startswith('service:') or kind in ('reclaim','scrap'):
                label=kind.split(':')[-1]
                services[label]+=1
                spending[label]-=credit
                if label=='aid':
                    active['healed']+=hull
                if label=='scrap':
                    active['scrapParts']+=parts
                if label=='report':
                    active['transmitted']+=6
        for at,mode,finish,rescue in r['duels']:
            duels[mode]+=1
            if finish=='reward':duels[mode+'Won']+=1
            if rescue:duels['cover']+=1
        for at,item,choice in r['economy']['events']:
            if item.startswith('memo') and int(item[4:])>=27:
                events[item]+=1
                if choice==2:commands['reply']+=1
        for name in set(r['evolutions'].values()):
            commands['active:'+name]+=int(r['rig'].get(name,0)>0)
            commands['selected:'+name]+=1
        for key in r['honing'].values():
            commands['tuned:'+key]+=1
            commands['effect:'+key]+=int(r['rig'].get(key,0)>0)
        style=r['config'].get('specialty')
        if style:
            commands['styleUsed']+=int(r['rig'].get(style,0)>0)
            commands['styleEvents']+=r['rig'].get(style,0)
    active['healed']=round(active['healed'],3)
    return dict(n=len(rows),wins=len(wins),fulfilled=sum(r['fulfilled']for r in rows),
        fulfilledWins=sum(r['fulfilled']for r in wins),progress=avg(r['progress']for r in rows),
        gained=avg(r['gain']for r in wins),bonus=avg(r['dutyGain']for r in wins),
        passed=avg(r['cleared']for r in rows),missionsLost=sum(r['misses']for r in rows),
        t=avg(r['sec']for r in wins),fight=avg(r['fight']for r in wins),
        spent=avg(r['accounts']['spent']for r in wins),earned=avg(r['accounts']['earned']for r in wins),
        credits=avg(r['credits']for r in wins),parts=avg(r['parts']for r in wins),
        cargo=avg(r['cargo']for r in wins),scrapped=sum(r['accounts']['scrapped']for r in rows),
        links=avg(len(r['activations'])for r in wins),evos=links,rig=rig,
        jobs=Counter(d[1] for r in rows for d in r['doors']if d[1]),modes=Counter(r['mode']for r in rows),
        runsWithSignals=sum(r['signalCount']>0 for r in rows),
        shortcuts=sum(r['contour']['crossed']for r in rows),
        services=services,spending=spending,effects=active,duels=duels,commands=commands,events=events)

def pairings(rows,label):
    groups={p:{(r['seed'],r['role'],r['gun'],r['level']):r for r in rows if r['policy']==p}
            for p in {r['policy']for r in rows}}
    if label=='protocols':
        plan=[('0',p)for p in sorted(groups) if p!='0']
    elif label=='builds':
        plan=[('plain',p) for p in ('guard','pulse','transfer','trial')]+[('pulse',p)for p in ('first','second')]
    elif label=='reuse':
        plan=[('leave','scrap'),('leave','reclaim')]
    else:
        return {}
    def changes(pairs):
        alive=[(a,b)for a,b in pairs if a['win'] and b['win']]
        return dict(n=len(pairs),both=len(alive),changed=sum(a['doors']!=b['doors']for a,b in pairs),
          gained=sum(not a['win']and b['win']for a,b in pairs),
          lost=sum(a['win']and not b['win']for a,b in pairs),
          missions=sum(b['misses']-a['misses']for a,b in pairs),
          cleared=avg(b['cleared']-a['cleared']for a,b in pairs),
          credits=avg(b['credits']-a['credits']for a,b in alive),
          seconds=avg(b['sec']-a['sec']for a,b in alive),
          shortcuts=sum(b['contour']['crossed']-a['contour']['crossed']for a,b in pairs),
          parts=avg(b['parts']-a['parts']for a,b in alive))
    result={}
    for previous,current in plan:
        a,b=groups[previous],groups[current]
        assert a.keys()==b.keys()
        pairs=[(a[k],b[k])for k in a]
        key=previous+'-'+current
        result[key]=changes(pairs)
        if label=='reuse':
            affected=[(x,y)for x,y in pairs if any(q[1]==current for q in y['ledger'])]
            result[key+'-traded']=changes(affected)
        if label=='protocols':
            result[key]['rules']=pairs[0][1]['config']['protocols']
    return result

def armament(rows):
    # Observations are collected only by the supplementary fitting campaign.
    # Percentages are weighted by attempts, not the number of characters.
    totals=Counter()
    for r in rows:totals.update(r['tracking'])
    t=totals
    ratio=lambda a,b:round(a/b,4) if b else None
    efforts=t['primary']+t['secondary']
    costs=[-v[3]for r in rows for v in r['ledger'] if v[1]=='service:tune']
    choices=Counter(tune for r in rows for tune in r['honing'].values())
    activated=[r['rig'].get(tune,0)for r in rows for tune in r['honing'].values()]
    opportunities=Counter()
    for r in rows:
        for i,v in enumerate(r['rooms']):
            if r['doors'][i][1]=='clear':
                opportunities['n']+=1
                opportunities['seconds']+=v[2]
                opportunities['damage']+=v[4]
    return dict(n=len(rows),wins=sum(r['win']for r in rows),primary=t['primary'],secondary=t['secondary'],
        commands=t,shots=efforts,accuracy=ratio(t['hits'],efforts),secondaryRatio=ratio(t['secondary'],efforts),
        aimedMetres=ratio(t['distCm'],t['aimed']*100),meleeWindMs=ratio(t['windMs'],t['melee']),
        paid=len(costs),spent=sum(costs),choices=choices,active=sum(n>0 for n in activated),effects=sum(activated),
        clear=opportunities['n'],clearSeconds=ratio(opportunities['seconds'],opportunities['n']),
        clearReceived=ratio(opportunities['damage'],opportunities['n']))

def extra(rows,group):
    job=rows[0]['job']
    details=lambda cols:{k:measure(v)for k,v in group(rows,cols).items()}
    output=dict(complete=measure(rows),policies=details('policy'),cells=details('level,policy'),
        pairs=pairings(rows,job))
    if job=='armory':
        output['weapons']={k:armament(g)for k,g in group(rows,'gun').items()}
        output['tracking']=armament(rows)
    if job=='annex':
        tests={}
        for task,variants in group(rows,'target').items():
            chosen=sorted({r['seed']for r in variants})
            outcomes=Counter(r['rooms'][2][3] if len(r['rooms'])>=3 else 'lostEarlier'for r in variants)
            classes={r['role']for r in variants if len(r['rooms'])>=3 and r['rooms'][2][3]=='reward'}
            tests[task]=dict(codes=chosen,outcomes=outcomes,roles=sorted(classes),wins=sum(r['win']for r in variants),
                             seconds=avg(r['rooms'][2][2]for r in variants if len(r['rooms'])>=3))
        output['annex']=tests
    if job=='builds':
        output['builds']=details('role,policy')
    if job=='protocols':
        output['protocols']={}
        for rule in sorted({p for r in rows for p in r['config']['protocols']}):
            on=[r for r in rows if rule in r['config']['protocols']]
            off=[r for r in rows if rule not in r['config']['protocols']]
            assert len(on)==len(off)
            output['protocols'][rule]={'enabled':measure(on),'disabled':measure(off)}
    return output

def repeat_offers(rows):
    """Reward panels only. Reset on take, include every card replaced by X."""
    result=Counter()
    for r in rows:
        declined=Counter()
        for _,pick,first,second in r['decisions']:
            for hand,choice in ([(first,None),(second,pick)] if second else [(first,pick)]):
                result['hands']+=1
                assert not choice or choice in hand
                for item in hand:
                    if item=='care':category='treatment'
                    elif item.startswith('gun-'):category='weapon'
                    elif item.startswith('pact-'):category='contract'
                    elif item in ('tech','energy','tools','funds'):category=item
                    else:category='module'
                    for key in ('all',category,'otherThanCare' if item!='care'else None):
                        if not key:continue
                        result['seen:'+key]+=1
                        if declined[item]>=2:result['repeated:'+key]+=1
                        if declined[item]>=5:result['many:'+key]+=1
                    if item==choice:declined[item]=0
                    else:declined[item]+=1
    return result

def reward_comparison(*sets):
    result={}
    for name,rows in zip(('base','control','services'),sets):
        result[name]={'total':repeat_offers(rows)}
        for p in ('supply','breach'):
            result[name][p]=repeat_offers([r for r in rows if r['policy']==p])
    return result


def wallet(rows):
    wins=[r for r in rows if r['win']]
    money=[r['credits']for r in wins]
    last=[sum(x[3]for x in r['ledger']if x[0]==40 and x[1]=='clear')for r in wins]
    return dict(n=len(rows),won=len(wins),creditMean=avg(money),atLeast1000=sum(n>=1000 for n in money),
                lastReward=avg(last),beforeLast=avg(a-b for a,b in zip(money,last)),
                purchases=sum(len(r['purchases'])for r in rows),
                ordersUsed=sum(any(p['kind']=='order'and p['equipped']for p in r['purchases'])for r in rows),
                orderedRuns=sum(bool(r['orders'])for r in rows),
                usable=sum(p['equipped'] for r in rows for p in r['purchases']))

def matched_wallet(*sets):
    return {name:{p:wallet([r for r in rows if r['policy']==p])for p in ('supply','breach')}
       for name,rows in zip(('base','control','services'),sets)}

