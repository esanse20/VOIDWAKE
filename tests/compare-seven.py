# -*- coding: utf-8 -*-
"""Reconcile the sealed balance batches. Only post-combat cash changes in
the 320 extra shipments. No second counting of the repeated voyages."""
import sys,json,collections,gzip,statistics,subprocess
from pathlib import Path
src=Path(sys.argv[1] if len(sys.argv)>1 else '../logs')
dst=Path(sys.argv[2] if len(sys.argv)>2 else 'tests/results/7.0');dst.mkdir(exist_ok=True,parents=True)
def rows(tag):return [json.loads(l)for l in (src/(tag+'.jsonl')).read_text().splitlines() if l.strip()]
def key(r):return r['seed'],r['strategy'],r['level'],r['role'],r['trained']
def get(tag):return json.loads((src/(tag+'.json')).read_text())
def stats(seq):
 wins=[r for r in seq if r['won']]
 return dict(n=len(seq),win=len(wins),high=sum(r['credits']>430 for r in wins),median=statistics.median(r['credits']for r in wins),sent=sum(r['supply'].get('archive',0)for r in seq))
def walk(seq):
 t=collections.Counter()
 for r in seq:
  for s in r['stops']:t.update(s.get('floor',{}))
 return t
def write(name,obj):(dst/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=1)+'\n')
# Pre-stabilizer evidence belongs to the stage C snapshot. Never replay it
# with the new planner or present it as a 6.0 measurement.
legacy=Path(__file__).parent/'results/7.0/precursor.jsonl.gz'
with gzip.open(legacy,'rt',encoding='utf-8') as stream:
 old_rows=[json.loads(line) for line in stream if line.strip()]
assert len(old_rows)==80 and all(r['level']==10 and r['seed']=='АРКА-05' for r in old_rows)
original=rows('dF01')+rows('dF23')
changed=rows('dRush')
assert len(original)==len(set(map(key,original)))==1280
prior={key(r):r for r in original if r['strategy']=='rush'}
assert len(changed)==len(prior)==len(set(map(key,changed)))==320
salvage=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {modules} from './data/gear.js';console.log(JSON.stringify(Object.fromEntries(modules.map(q=>[q.id,q.rarity+2]))))"]))
retired=0
for r in changed:
 a=prior[key(r)]
 for k in ('cleared','kills','time','won','source','bosses','final','ticks','links','actions','items','opportunities'):
  assert a[k]==r[k],(key(r),k,a[k],r[k])
 units=r['earn']-a['earn']
 gone=[id for id in a['crate'] if id not in r['crate']]
 assert len(gone)<=1 and [id for id in a['crate']if id not in gone]==r['crate']
 assert r['accounts']['scrapped']==a['accounts']['scrapped']+len(gone)
 retired+=len(gone)
 assert units in range(7) and a['parts']-r['parts']+sum(salvage[id]for id in gone)==units and a['credits']-r['credits']==200*units
 assert bool(units)==bool(r['supply'].get('archive'))
latest={key(r):r for r in changed}
array=[latest.get(key(r),r)for r in original]
before=stats(prior.values());after=stats(changed)
comparison={'before':before,'after':after,'scrapped':retired,'floorBefore':walk(old_rows),'floor':walk(array),'floorSame':walk([r for r in array if r['seed']=='АРКА-05' and r['level']==10])}
print(comparison)
write('pressure',comparison)
temp=src/'dMain.jsonl'
def packed(rows):return ''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n'for r in rows).encode()
temp.write_bytes(packed(array))
subprocess.run([sys.executable,'-B','tests/cohort7.py',str(temp),str(dst/'routes.json')],check=True)
write('isolated',get('dMod1'));write('novice',get('dNovice'));write('careers',rows('career7'));write('paired6',rows('dAcademy'));write('mixed',rows('mixedCareers'))
for k,f in [('routes','dMain'),('novice','dFreshP'),('isolated','dMod1')]:
 (dst/(k+'.jsonl.gz')).write_bytes(gzip.compress((src/(f+'.jsonl')).read_bytes(),compresslevel=6,mtime=0))
(dst/'no-uplink.jsonl.gz').write_bytes(gzip.compress(packed(prior.values()),compresslevel=6,mtime=0))
