# -*- coding: utf-8 -*-
import sys,json,statistics,collections
from pathlib import Path
src=[Path(f) for f in sys.argv[1:] if f.endswith('.jsonl')]
records=[json.loads(line) for p in src for line in p.read_text().splitlines() if line.strip()]
def p(x,y):return round(100*x/max(1,y),1)
def quantile(xs,v=.5):
 xs=sorted(xs)
 return xs[int((len(xs)-1)*v)] if xs else 0
def avg(xs):return round(sum(xs)/max(1,len(xs)),2)
def split(rows,keys):
 out=collections.defaultdict(list)
 for r in rows:out[tuple(r[k]for k in keys)].append(r)
 return out
def totals(rows,key):
 t=collections.Counter()
 for q in rows:t.update(q[key])
 return t
def describe(rows):
 n=len(rows)
 slots=[s for r in rows for s in r['stops']]
 wins=[r for r in rows if r['won']]
 completed=[r['time'] for r in wins]
 passed=sum(r['bosses']>0 for r in rows)
 deaths=[r for r in rows if not r['won']]
 die=[r for r in deaths if r['bosses']==0]
 return dict(n=n,firstDoor=sum(len(r['stops'])>=8 for r in rows),first=passed,boss=[sum(r['bosses']>=b for r in rows) for b in range(1,6)],reached=[sum(len(r['stops'])>=8*b for r in rows) for b in range(1,6)],
  victory=len(wins),victoryRate=p(len(wins),n),progress=avg([r['cleared'] for r in rows]),
  shortest=min(completed,default=0),longest=max(completed,default=0),time=[quantile(completed,q) for q in (.1,.5,.9)],
  fought=avg([s['fight'] for s in slots if s['kind']=='battle']),
  hits=avg([s['taken'] for s in slots if s['task']]),deathGain=quantile([r['earn'] for r in deaths]),
  earlyDie=len(die),earlyGain=quantile([r['earn'] for r in die]),earlyTime=quantile([r['time'] for r in die]),
  winGain=quantile([r['earn'] for r in wins]),cash=quantile([r['credits'] for r in wins]),parts=quantile([r['parts'] for r in wins]))
def section(rows):
 return {' / '.join(map(str,k)):describe(arr) for k,arr in rows.items()}
def economy(rows):
 opts=[s for r in rows for s in r['stops']]
 res=[]
 for sector in range(5):
  seq=[s for s in opts if s['n']//8==sector]
  last=[s for s in seq if s['n']%8==7]
  transit=[s for s in seq if s['n']%8!=7]
  crisis=[s for s in transit if s['hp']<=50]
  n=len(transit)
  freq=lambda k:p(sum(s[k] for s in transit),n)
  fight={k:quantile([s['fight'] for s in seq if s['kind']==k])for k in ('battle','mini','elite','boss')}
  res.append(dict(nodes=n,boss=len(last),battles=fight,heal=freq('heal'),calm=freq('calm'),shop=freq('shop'),clinic=freq('clinic'),
    low=len(crisis),stranded=sum(not s['heal'] for s in crisis),critical=sum(s.get('need',False)for s in seq),
    necessary=sum(s.get('free',False)for s in seq),unserved=sum(s.get('need',False) and not (s.get('afford',False) or s['shop'] or s['clinic'])for s in seq),cash=quantile([s['wallet']for s in last]),parts=quantile([s['parts']for s in last]),
    failed=sum(s['result']=='failed'for s in seq),dead=sum(s['result']=='death'for s in seq)))
 return res
def pairs(rows):
 ok=lost=both=neither=0
 delta=[]
 for key,group in split(rows,['role','level','strategy','seed']).items():
  if len(group)!=2:continue
  left,right=sorted(group,key=lambda q:q['trained'])
  if left['trained']==right['trained']:continue
  if left['won'] and right['won']:both+=1
  elif left['won']:lost+=1
  elif right['won']:ok+=1
  else:neither+=1
  delta.append(right['cleared']-left['cleared'])
 return dict(n=len(delta),both=both,trained=ok,fresh=lost,neither=neither,progressDelta=avg(delta))
def report(rows):
 death=collections.Counter(x['source'] for x in rows if not x['won'])
 candidates,choices=collections.Counter(),collections.Counter()
 for r in rows:
  for at,c,a,b in r['drops']:
   candidates.update(a);candidates.update(b or [])
   choices[c]+=1
 key=lambda *k:section(split(rows,k))
 return dict(all=describe(rows),profiles=key('trained'),paired=pairs(rows),difficulties=key('level'),policies=key('strategy'),classes=key('role'),
  groups=key('level','strategy','trained'),starts=key('role','level'),arms=key('weapon'),economy=economy(rows),spent=totals(rows,'accounts'),
  sources=dict(death.most_common()),injury=dict(collections.Counter(x['impact'] for x in rows if not x['won'])),supply=totals(rows,'supply'),
  offers=candidates,choices=choices,uses=totals(rows,'actions'),modules=totals(rows,'items'),links=totals(rows,'links'),equipped=totals(rows,'opportunities'),
  guns=totals(rows,'guns'))
if __name__=='__main__':
 assert records
 out=report(records)
 for a in sys.argv:
  if a.endswith('.json'):Path(a).write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
 print('ALL',out['all'])
 print('PAIRS',out['paired'])
 for key in ['difficulties','policies','profiles','classes']:
  print(key,[(label,a['n'],a['first'],a['victory'],a['progress'])for label,a in out[key].items()])
 for i,row in enumerate(out['economy']):print('SECTOR',i+1,row)
 print('CAUSES',list(out['sources'].items())[:12])
 print('LINKS',[(id,out['links'].get(id,0),q)for id,q in out['equipped'].items()])
