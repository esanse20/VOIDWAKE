"""Audit three Chrome runs, fully controlled by native keyboard and mouse events.
Times in the report are simulation time. Use the wall clock in the envelope
for the duration of a complete run, including choices and a page reload.
"""
from pathlib import Path
import json
import statistics
import sys

folder=Path(__file__).resolve().parent/'results'/'7.0'
def total(rows,k):
 return sum(r.get(k,0)for r in rows)

def flight(key):
 p=folder/'raw'/(key+'.json')
 raw=json.loads(p.read_text())
 r=raw['report']
 rows=raw['states']
 assert raw['seed']==r['seed'] and raw['manual'] and not raw['mixed']
 assert raw['moves']>0 and raw['observations']>0
 assert r['win'] and r['cleared']==40 and r['bosses']==5
 assert [a['at']for a in rows]==list(range(1,41))
 assert [a['sector']for a in rows]==[i//8 for i in range(40)]
 assert all(a['page']=='battle'and not a['lost'] for a in rows)
 assert all(rows[i]['elapsed']>=rows[i-1]['elapsed'] for i in range(1,40))
 bosses=[a for a in rows if a['room']=='boss']
 assert [a['at']for a in bosses]==[8,16,24,32,40]
 receipt=r['receipt7']
 assert receipt['owned']==(25 if key=='graduate7' else 0)
 stats={k:r['stats'][k] for k in ('shots','hits','perfect','quick','resonances','counters')}
 seconds=(raw['ended']-raw['started'])/1000
 assert abs(seconds-rows[-1]['elapsed'])<20
 # A state is the last observed driver sample in the room. Final values
 # taken from the report include any game ticks between mouse samples.
 item=dict(wall=seconds,route=r['time'],seed=r['seed'],pilot=r['role'],style=r['specialty'],
    weapon=r['startGun'],level=r['difficulty'],autoAim=False,mouseEvents=raw['moves'],
    observations=raw['observations'],bossSeconds=[a['t']for a in bosses],stats=stats,
    result=r['ending'],banked=r['gain'],courses=receipt['owned'],deaths=int(not r['win']),
    records=r['records'],secrets=r['secrets'],echoes=len(r['echoes']),
    links=r['stats']['links'],changes=r['contour'].get('track',[]),
    gates=[dict(sector=a['sector']+1,at=a['at'],elapsed=a['elapsed'])for a in bosses])
 if key=='signals7':
  assert raw['signals'] and raw['retina'] and r['ending']==3
  paths=[a for a in rows if (a.get('field')or{}).get('echo')]
  assert [a['sector']for a in paths]==[0,1,2,3,4]
  assert all(a['field']['returned'] and a['field']['bridge'] and a['field']['secrets']>=2 for a in paths)
  # Some bridges need no relay. Verify its use whenever one exists.
  assert all(a['field']['relay'] in (None,True) for a in paths)
  item['bridges']=[dict(at=a['at'],seconds=a['t'],**a['field'])for a in paths]
  item['power']=[dict(at=a['at'],task=a['task'],**a['field'])for a in rows if (a.get('field')or{}).get('powered')]
  item['modes']=sorted(set((a['render']['quality'],a['render']['dpr'])for a in rows if a.get('render')))
  item['retinaRooms']=sum(1 for a in rows if a.get('render'))
  assert item['retinaRooms']==40
 if key=='graduate7':
  assert raw['graduate'] and r['role']=='diver' and r['specialty']=='undertow'
  air=[a['air']for a in rows if a.get('air')]
  assert len(air)>=10
  item['gauge']={k:total(air,k)for k in ('samples','seen','gains','cap','tight','casts','style')}
  assert all(n>0 for n in item['gauge'].values())
  item['gauge']['n']=len(air)
  item['gauge']['sectors']=sorted({a['sector']+1 for a in rows if (a.get('air')or{}).get('tight')})
  item['gauge']['perRoom']=[dict(at=a['at'],task=a.get('task'),tight=a['air']['tight'],highest=a['air']['peak'])for a in rows if a.get('air')]
  spans=[v['width']for a in air for v in a.get('spots',[])]
  assert all(0<d<=6.4 for d in spans)
  item['gauge']['retainedSpots']=dict(median=round(statistics.median(spans),2),n=len(spans))
 return item

if __name__=='__main__':
 keys=['native7','signals7','graduate7']
 data={key:flight(key) for key in keys if '--partial' not in sys.argv or (folder/'raw'/(key+'.json')).exists()}
 for tag,d in data.items():
  print(tag,d['seed'],d['wall'],d['route'],d['stats'],d['banked'])
  if 'bridges'in d:print('Bridges',len(d['bridges']),'Transfers',len(d['power']),'Render',d['modes'])
  if 'gauge'in d:print('Pressure',{k:v for k,v in d['gauge'].items()if k!='perRoom'})
 if '--partial' not in sys.argv:
  assert len(data)==3
  path=folder/'flights.json'
  expected=json.loads(json.dumps(data))
  if '--record'in sys.argv:
   path.write_text(json.dumps(expected,indent=1,ensure_ascii=False)+'\n')
  assert json.loads(path.read_text())==expected
  print('PASS 120 rooms, native input, outcomes, pressure, secrets')

