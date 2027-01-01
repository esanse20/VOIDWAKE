"""Audit published routes for repeated objectives, dry stretches and respite.
The records come from cohort7.mjs. This is not a wall-clock benchmark.
"""
from pathlib import Path
from itertools import groupby
from statistics import median
import gzip, json, math, sys

folder=Path(__file__).resolve().parent/'results/7.0'
with gzip.open(folder/'routes.jsonl.gz','rt',encoding='utf-8') as f:
    rows=[json.loads(line) for line in f if line.strip()]

def runs(journey,key):
    return [(value,list(group)) for value,group in groupby(journey['stops'],key)]

def length(journey,key):
    return max([0]+[len(group)for value,group in runs(journey,key)if value])

def summary(x):
    xs=sorted(x)
    return dict(p50=median(xs),p95=xs[math.ceil(.95*len(xs))-1],maximum=xs[-1])

def by_policy(group):
    chosen=lambda s:s['fight']>0
    forced=lambda s:chosen(s) and not s['calm']
    same=lambda s:(s['kind'],s.get('task',''))
    opportunities=[]
    for r in group:
        assert all(j==s['n']for j,s in enumerate(r['stops']))
        for active,seq in runs(r,chosen):
            if active and len(seq)>3:
                opportunities.append([len(seq),sum(s['calm']for s in seq)])
    assert all(n>0 for _,n in opportunities)
    peak=max((n for n,_ in opportunities),default=0)
    return dict(voyages=len(group),nodes=sum(len(r['stops'])for r in group),
        same=summary(length(r,same)for r in group),
        live=summary(length(r,chosen)for r in group),
        required=summary(length(r,forced)for r in group),
        quiet=summary(length(r,lambda s:not chosen(s))for r in group),
        longer=len(opportunities),alternativesOnPeak=min((n for k,n in opportunities if k==peak),default=None))

def sector(i):
    # Include the partial last sector even when it ends in a loss.
    stops=[s for r in rows for s in r['stops'] if i==s['n']//8]
    def per_depth(d):
        group=[s for s in stops if s['n']%8==d]
        active=[s for s in group if s['fight']>0]
        return dict(n=len(group),live=len(active),rest=sum(s['calm']for s in group),
            activeSec=round(median(s['fight']for s in active),2) if active else None)
    return [per_depth(j)for j in range(8)]

result=dict(all=by_policy(rows),
    strategies={k:by_policy([r for r in rows if r['strategy']==k])for k in sorted({r['strategy']for r in rows})},
    sectors=[sector(i)for i in range(5)])
assert len(rows)==1280 and len(result['strategies'])==4
assert result['all']['same']['maximum']<=2
assert result['all']['required']['maximum']<=3
assert result['all']['quiet']['maximum']<=3
assert sum(s['n']for a in result['sectors'] for s in a)==result['all']['nodes']
dest=folder/'tempo.json'
if '--record' in sys.argv:
    dest.write_text(json.dumps(result,indent=1)+'\n')
assert json.loads(dest.read_text())==result
print('PASS tempo',result['all'])
