# -*- coding: utf-8 -*-
"""Each trial compared to the same starter in the same room without the item.
Finite samples do not classify a conditional module by its impact on a single bot.
"""
import json,sys,collections,statistics as st
from pathlib import Path
lines=[json.loads(line) for line in Path(sys.argv[1]).read_text().splitlines() if line.strip()]
def key(row):
 return row['role'],row['gun'],row['kind']
base={key(r):r for r in lines if not r['id']}
assert len(base)==33
def mean(xs):return round(st.mean(xs),3)
def stats(rows):
 keys=['t','hp','shield','hurt','fired','hit','energy','z']
 effects={k:[r[k]-base[key(r)][k] for r in rows] for k in keys}
 changes=[r for r in rows if any(r[k]!=base[key(r)][k] for k in keys+['goal','sources'])]
 def triggered(r):
  name=r['id'].strip(':')
  return r['links'].get(name,0) if r['id'].startswith(':') else r.get('events',{}).get(name,0)
 return dict(n=len(rows),same=len(rows)-len(changes),won=sum(r['goal']=='won' for r in rows),failed=sum(r['goal']=='time' for r in rows),
  activated=sum(triggered(r)>0 for r in rows),procs=sum(triggered(r) for r in rows),
  delta={k:mean(d)for k,d in effects.items()},lessHurt=sum(q<-.05 for q in effects['hurt']),moreHurt=sum(q>.05 for q in effects['hurt']),faster=sum(q<-.12 for q in effects['t']),slower=sum(q>.12 for q in effects['t']))
def analyze():
 results={}
 for id in dict.fromkeys(r['id']for r in lines):
  seq=[r for r in lines if r['id']==id]
  assert len(seq)==len(base) and {key(r)for r in seq}==base.keys(),id
  res=results[id]=stats(seq)
  for k in ['gun','kind']:res[k]={value:stats([r for r in seq if r[k]==value]) for value in dict.fromkeys(r[k]for r in seq)}
 return results
if __name__=='__main__':
 results=analyze()
 print('Trials, variants, timeouts',len(lines),len(results),sum(r['failed']for r in results.values()))
 print('14+ identical results out of 33',[(k,v['same'])for k,v in results.items()if v['same']>=14])
 print('Link active / procs',[(k,v['activated'],v['procs'])for k,v in results.items()if k.startswith(':')])
 for tag in ['t','hurt']:
  print('Largest improvements',tag,sorted([(v['delta'][tag],k)for k,v in results.items()if not k.startswith(':')])[:10])
 if len(sys.argv)>2:Path(sys.argv[2]).write_text(json.dumps(results,ensure_ascii=False,indent=1)+'\n')
