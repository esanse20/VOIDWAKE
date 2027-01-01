# -*- coding: utf-8 -*-
"""Recompute the Chrome results in this release from the recorded frame series."""
from pathlib import Path
from statistics import median,mean
from datetime import datetime,timedelta
import json,math,gzip,sys
root=Path(__file__).resolve().parents[1]
folder=root/'tests/results/7.0'
source=folder/'raw'
def rows(tag,n):
 return json.loads((source/(tag+str(n)+'.json')).read_text())
def pct(data,percent):
 return sorted(data)[math.ceil(len(data)*percent/100)-1]
def mb(value):
 return round(value/2**20,2)
def frames(series):
 return dict(fps=round(1000/mean(series),2),ms=round(mean(series),2),p95=round(pct(series,95),2),p99=round(pct(series,99),2),over50=sum(t>50 for t in series),over100=sum(t>100 for t in series),worst=round(max(series),2),n=len(series))
def session(stress):
 long=stress[1:-1]
 pooled=[t*.1 for v in long for t in v['deciMs']]
 sustained=frames(pooled)
 sustained['fps']=round(1000*sum(v['frames'] for v in long)/sum(v['intervalMs'] for v in long),2)
 sustained['over50']=sum(v['over50'] for v in long)
 gpu=[v['gpu'] for v in long if v['gpu']]
 return dict(**sustained,seconds=stress[-1]['elapsed'],rooms=len(long),gpu=round(mean(gpu),2) if gpu else 'н/д',
  cpu=round(mean(v['cpu'] for v in long),2),calls=round(mean(v['calls'] for v in long),1),tri=round(mean(v['tri'] for v in long)),maxFx=max(v['fx'] for v in long),
  units=max(v['units'] for v in long),p95entry=round(pct([v['first'] for v in long],95),2),games=[v['kind'] for v in long],heap=[v['heapMiB'] for v in stress if 'heapMiB' in v],
  geometry=[v['geo'] for v in long],textures=[v['tex'] for v in long],shaders=[v['programs'] for v in long],
  actors=max(v['pool'] for v in long),shots=sum(v['shots'] for v in long))
def extract(n):
 runs=rows('returns',n);cross=rows('cross',n);loading=rows('loads',n);stress=rows('stress',n)
 assert all(len(s)==6 for s in (runs,loading))
 assert stress[-1]['end'] and len(stress)>14 and len(cross)==5
 assert all(not x['lost'] for x in runs+cross+stress[1:-1])
 match=rows('match',n)
 assert len(match)==4 and all(r['visible']=='visible' and not r['lost'] for r in match)
 boot=rows('boot',n)
 assert len(boot)==5 and all(v['version']==str(n)+'.0' for v in boot)
 result={'boot':{k:round(median(v[k] for v in boot),2) for k in ['menu','paint','load']}}
 for r in match:
  calls,tri,enemy,fx,bullets=map(mean,zip(*r['counts']))
  result[r['scene']]=dict(**frames(r['read']),load=round(r['entry'],2),cpu=round(mean(r['cost']),2),calls=round(calls,1),tri=round(tri),units=round(enemy,1),fx=round(fx,1),bullets=round(bullets,1),lights=r['lights'],resources=r['memory'],programs=r['programs'],raster=r['buffer'])
 result['session']=session(stress)
 result['initial']=session(rows('firststress',n))
 reverse=rows('reverse',n)
 assert reverse[-1]['end'] and len(stress)==len(reverse)
 for a,b in zip(stress[1:-1],reverse[1:-1]):
  assert all(a[k]==b[k]for k in ('index','sector','kind','device','viewport','canvas','quality','shadows','antialias','role','weapon'))
  assert not b['lost']
 result['reverse']=session(reverse)
 if n==7:
  previous=rows('midstress',n)
  result['middle']=session(previous)
  assert result['session']['games']==result['middle']['games']
  for a,b in zip(stress[1:-1],previous[1:-1]):
   assert all(a[k]==b[k]for k in ('index','kind','device','viewport','canvas','quality','shadows','antialias','role','weapon'))
 assert result['session']['games']==result['initial']['games']
 fields=['device','viewport','canvas','quality','shadows','antialias']
 states=[{k:r[k]for k in fields}for r in stress[1:-1]]
 result['stressSettings']=states[0]
 assert all(r==states[0]for r in states),states
 costs=[f[-1] for v in cross for f in v['frames']]
 assert len(costs)==100 and runs[-1]['history']==6
 result['cross']=dict(first=round(costs[0],2),median=round(median(costs[1:]),2),p95=round(pct(costs[1:],95),2),
  geos=[v['memory']['geometries'] for v in cross],textures=[v['memory']['textures'] for v in cross],
  programs=[v['programs'] for v in cross],heap=[mb(v['heap']) for v in cross],buffers=[mb(v['buffers']) for v in cross],
  maxStep=round(max(v['maxStep'] for v in cross),2))
 result['end']=dict(start=round(median(v['start'] for v in runs[1:]),1),report=round(median(v['report'] for v in runs),1),
  heap=[mb(v['heap']) for v in runs],textures=[v['memory']['textures'] for v in runs],geometry=[v['memory']['geometries'] for v in runs])
 for kind in ['cold','live']:
  result[kind]={k:round(median(v[k] for v in loading if v['mode']==kind),2) for k in ['mapFirst','mapMax','first','draw','second']}
 return result
def js(series):
 if not series:return dict(n=0)
 return dict(n=len(series),average=round(mean(series),3),median=round(median(series),3),p95=round(pct(series,95),3),
  p99=round(pct(series,99),3),max=round(max(series),3),over16=sum(cpu>16.67 for cpu in series))
def walkout(sections):
 # The same closed gate on a straight path, entered twice in each
 # direction. Include simulation and HUD separately from the GL trace.
 out=[]
 for row in sections:
  if not row.get('gate'):continue
  walk=row['walk']
  assert len(walk)==row['steps'] and walk[-1][4]==4
  passes=[i for i in range(1,len(walk)) if walk[i][4]!=walk[i-1][4]]
  starts=[i for i in range(1,len(walk)) if walk[i][3]>0 and not walk[i-1][3]]
  assert len(starts)==2 and len(passes)==4
  assert abs(walk[0][2]-(-16.1 if row['i']==2 else -10.1))<.05
  ms=lambda i:walk[i][6]/1000
  delays=lambda a,b:frames([round(walk[j][1]-walk[j-1][1],3) for j in range(a+1,b+1)])
  move=next(i for i,v in enumerate(walk) if v[2]!=walk[0][2])
  activated=[i for i in range(1,len(walk))if walk[i][5]>walk[i-1][5]]
  out.append(dict(sector=row['i']+1,firstFrame=ms(0),dispatch=[ms(i)for i in passes],
   simulation=[walk[i][7]/1000 for i in passes],open=[ms(i)for i in starts],firstStep=move+1,
   crossStep=[i+1 for i in passes],prepare=[dict(frame=i+1,cpu=ms(i)) for i in activated],
   # The first render of the entrance is reported above. Include every
   # subsequent preparation slice, even if it ran before the first move.
   approach=js([ms(i) for i in range(1,passes[0])]),
   fromFirstStep=delays(move-1,passes[0]+2),
   repeated=delays(starts[1]-1,passes[2]+2)))
 return dict(rows=out,first=js([r['dispatch'][0] for r in out]),
  returnTrip=js([j for r in out for j in r['dispatch'][1:]]),
  open=js([r['open'][0] for r in out]),reopen=js([r['open'][1] for r in out]),
  firstFrames=js([r['firstFrame'] for r in out]),maxApproach=max(r['approach']['max']for r in out))
def prepare(n):
 raw=rows('warm',n)
 assert all(r['version']==str(n)+'.0' and r['viewport']==[1470,840,2] and r['quality']==1 and r['silent'] and not r['lost'] for r in raw)
 def phase(name,mode):
  seq=[s for r in raw if r['mode']==mode for s in r['steps'] if s['label']==name]
  assert len(seq)==3
  return dict(timing=frames([d for s in seq for d in s['ms']]),handlers=js([s['handler'] for s in seq]),
   first=js([s['first']for s in seq]),warmed=[s['warmed']for s in seq])
 return {mode:{name:phase(name,mode) for name in ['home','new','map','battle']} for mode in ['fast','live']}
def trace(path):
 if str(path).endswith('.gz'):lines=gzip.decompress(path.read_bytes()).splitlines()
 else:lines=path.read_bytes().splitlines()
 data=[json.loads(line)for line in lines]
 get=lambda name:[s for s in data if s['name']==name]
 start=data[0];end=data[-1]
 sections=get('frames')
 flatten=lambda src,key:[v for e in src for v in e[key]]
 ev=flatten(sections,'events');late=flatten(sections,'slow')
 visits=flatten(sections,'visits')
 def group(tags,src=ev):
  selected=[v for v in src if any(a.startswith(tags) for a in v['tags'])]
  duration=[max(v.get('before',0),v.get('after',0))for v in selected]
  return dict(ms=js([v['cpu']for v in selected]),around=frames(duration) if duration else {},first=selected[0] if selected else None)
 def fr(src):
  a=flatten(src,'intervals')
  return frames([u/1000 for u in a]) if a else {}
 def bright(src,tag):
  return {str(k['i']):[e['cpu']for e in k['events']if tag in e['tags']]for k in src if k.get('gate')}
 durations=flatten(sections,'all')
 n=sum(r['drawn'] for r in sections)
 result=dict(device=start,summary=end if end['name']=='end' else 'partial',drawn=n,
  total=frames([u/1000 for u in durations]),combat=fr(sections),draw=js([u/1000 for u in flatten(sections,'cpu')]),
  peaks={k:max(v['peaks'][k] for v in sections)for k in ['units','rounds','fx','warnings']},counters={k:round(sum(s[k]for s in sections)/n,1) for k in ['calls','triangles']},
  doors=group(('door-','heavy-')),heavy=group('heavy-'),cold=group('target-open'),reopened=group('target-reopen'),prepared=group('prepared'),repeated=group(('revisit-door','revisit-heavy')),
  family=group('enemy-'),fx=group('fx-'),entry=group('entry'),visits=len(visits),repeat=group('repeat'),cross=group('cross'),
  longest=sorted(late,key=lambda v:v['duration'],reverse=True)[:8],
  longTasks=flatten(sections,'tasks'),context=flatten(sections,'losses'),hidden=sum(int(s['hidden'])for s in flatten(sections,'samples')))
 # First sighting in the session, not necessarily a compilation or a hit.
 # Multiple effects may share a frame. Keep that identity in the breakdown.
 result['debut']={tag:dict(ms=row['ms'],room=row['room'],cpu=row['cpu'],scene=row['scene'],
   before=row.get('before'),after=row.get('after'),tags=row['tags'],programs=row['programs'])
   for row in ev for tag in row['tags'] if tag.startswith(('enemy-','fx-'))}
 if any('gate'in s for s in sections):
  result.update(walk=walkout(sections),open=bright(sections,'target-open'),reopen=bright(sections,'target-reopen'),
   gates=fr([s for s in sections if s['gate']]),battles=fr([s for s in sections if not s['gate']]))
 else:
  heap=get('heap')
  result.update(rooms=len(get('room')),reports=get('report'),recover=get('recovery'),
   checkpoints=[x['slot']for x in get('room')],heapLabels=[x['label']for x in heap],
   heaps=[mb(x['heap'])for x in heap],buffers=[mb(x['buffers'])for x in heap],nodes=[x['nodes']for x in heap])
  # A repeat visit may draw extra monsters and effects. Compare room cache
  # size and renderer counters, never assume geometries equal the actor pool.
  rooms=get('room')
  assert len(sections) in (len(rooms),len(rooms)+1)
  starts=sorted({r['count']for r in rooms})
  result['flights']=[]
  result['atNodes']=[]
  for j in starts:
   selected=[(frame,row)for frame,row in zip(sections,rooms) if row['count']==j]
   runs=[f for f,r in selected]
   groups=[r for f,r in selected]
   read=flatten(runs,'events')
   first=lambda key:next(e for e in read if key in e['tags'])
   result['flights'].append(dict(n=j,combat=fr(runs),draws=sum(f['drawn']for f in runs),
    doors=sum(r['doors']for r in groups),
    shots=sum(r['shots']for r in groups),kills=sum(r['kills']for r in groups),
    loops=sum(r['loops']for r in groups),
    entries=group('entry',read)['ms'],crossing=group('cross',read)['ms'],again=group('repeat',read)['ms'],
    peak={key:max(r[key]for r in read) for key in ['geo','tex','programs','cache','bodies','pool']},
    end=runs[-1]['resources'],first=first('entry')['cpu']))
   for section,row in selected:
    first=next(e for e in section['events'] if 'entry'in e['tags'])
    result['atNodes'].append(dict(run=j,at=row['at'],sector=row['sector']+1,type=row['room'],
     entry=first['cpu'],entryGap=first.get('after'),combat=fr([section]),resources=section['resources']))
  result['samples']=len(flatten(sections,'samples'))
  result['windowPauses']=get('focusPause')
  result['windowReturns']=get('focusReturn')
  if result['summary']=='partial' and get('focusPause'):
   closed=get('focusPause')[-1]
   result['cut']=dict(elapsed=sections[-1]['elapsed'],where=sections[-1]['location'],
    hidden=closed['hidden'],lost=closed['lost'],complete=len(rooms),
    lastEvent=closed['events'][-1],reports=len(result['reports']))
  result['peakStorage']=max(result['checkpoints'])if rooms else 0
  result['memoryProbes']=[dict(label=x['label'],before=mb(x['pre']),after=mb(x['heap']),buffers=mb(x['buffers']),nodes=x['nodes'],listeners=x['listeners'],spent=x['gcWaitMs'])for x in heap]
  groups={}
  for row in visits:groups.setdefault((row[1],row[2]),[]).append(row[3:7])
  result.update(returnTrips=[dict(room=r,cell=c,resources=items)for (r,c),items in groups.items() if len(items)>=4])
 return result
def short(info):
 for k in ['drawn','combat','total','gates','battles','open','reopen','draw','heaps','buffers','rooms','recover']:
  if k in info:print(k,info[k])
 for k in ['entry','heavy','cross','repeat','family','fx']:print(k,info[k]['ms'])
 if 'walk' in info:
  for k in ['first','returnTrip','maxApproach']:print(k,info['walk'][k])
 for d in info['longest'][:4]:
  print('gap',d['ms'],d['duration'],d['page'],d['scene'],d['t'],d['tags'],d['around'],d['distance'])
def cutaway_control():
 d=json.loads((folder/'floor-experiment.json').read_text())
 assert d['verdict']=='rejected' and len(d['measurements'])==len(d['sameMaterialControl'])==10
 assert all(z['changed']>0 and z['restoredDiff']==0 for z in d['sameMaterialControl'])
 def samples(x,mode):
  return [v for k,values in x['all'] if k==mode for v in values]
 results={}
 for k,label in enumerate(['flat','masked']):
  rows=[t for s in d['measurements']for t in samples(s,k)]
  results[label]=dict(n=len(rows),median=round(median(rows),4))
 assert results['flat']['n']==results['masked']['n']
 changes=[median(samples(s,1))-median(samples(s,0))for s in d['measurements']]
 return dict(**results,advantage=round(median(changes),4),faster=sum(x>0 for x in changes),
             framesChanged=sum(q['changed']>0 for q in d['sameMaterialControl']),verdict=d['verdict'])
def readings(a,b):
 def fmt(x,n):
  return f"{x:.{n}f}".replace('.',',')
 def agg(name,func,n=1):
  return [name]+[fmt(func(x),n)for x in [a,b]]
 def elapsed(x):
  seconds=round(x['soak']['summary']['elapsed']/1000)
  return f"{seconds//60} мин {seconds%60:02d} с"
 rows=[
  agg('Первый переход, мс',lambda d:d['gates']['walk']['first']['median']),
  agg('Возврат, мс',lambda d:d['gates']['walk']['returnTrip']['median']),
  agg('Серия 102 с, FPS',lambda d:d['session']['fps'],2),
  ['GPU за кадр, мс']+[fmt(x['session']['gpu'],2)+' / '+fmt(x['reverse']['gpu'],2)for x in [a,b]],
  ['Длительный тест',elapsed(a),elapsed(b)],
  agg('В бою, 99-й перцентиль, мс',lambda d:d['soak']['combat']['p99']),
  agg('В бою > 50 мс',lambda d:d['soak']['combat']['over50'],0),
  agg('За весь тест > 100 мс',lambda d:d['soak']['total']['over100'],0)]
 note='Первые две строки показывают медиану времени работы JavaScript на пороге. Показания GPU даны для двух серий по 102 с с разным порядком запуска. Весь длинный тест включает меню, загрузки и одну принудительную потерю WebGL с восстановлением.'
 (root/'guide/readings7.js').write_text('// Generated by tests/summary7.py from the two sets of frame traces.\nwindow.READINGS='+json.dumps(dict(rows=rows,note=note),ensure_ascii=False,indent=2)+'\n')
def conditions(old,new):
 # Match the field runs independently of the shorter mains-powered probes.
 samples=json.loads((folder/'power.json').read_text())['final']
 parse=lambda s:datetime.fromisoformat(s.replace('Z','+00:00'))
 states=set()
 previous=None
 for tag,version,key in [('stressPolish7',new,'session'),('longFinal',new,'soak'),
                         ('stressMatched6',old,'session'),('longMatched6',old,'soak'),
                         ('reverse6',old,'reverse'),('reverse7',new,'reverse')]:
  data=[r for r in samples if r['sample']==tag]
  assert len(data)>=2,tag
  states.update((d['adapter'],d['charging'],d['profile'],d['discharging'],d['lowPower'])for d in data)
  times=[parse(d['utc']) for d in data]
  assert times==sorted(times) and (previous is None or times[0]>=previous),tag
  previous=times[-1]
  section=version[key]
  if key=='soak':
   begin=parse(section['device']['date'])
   assert times[0]<=begin and times[-1]>=begin+timedelta(milliseconds=section['summary']['elapsed']),tag
  else:
   assert (times[-1]-times[0]).total_seconds()>=section['seconds']-1,tag
   assert section['rooms']==17 and section['gpu']!='н/д'
 assert states=={(False,False,'Battery Power',True,False)},states
def release(v):
 result=extract(v)
 result['menu']=prepare(v)
 for key in ['gates','soak']+(['early']if v==7 else []):
  info=trace(source/(key+str(v)+'.jsonl.gz'))
  start=info['device'];end=info['summary']
  assert start['version']==str(v)+'.0' and not info['hidden']
  assert start['viewport']==[1470,840,2] and start['quality']==1 and start['particles']==2
  assert end['externalResources']==0
  if key=='soak':
   assert len(info['windowPauses'])==len(info['windowReturns'])
   assert info['rooms']>=80 and end['elapsed']>=1800000 and end['win']>=2 and len(info['recover'])==1
   assert [e['event']for e in info['context']]==['webglcontextlost','webglcontextrestored']
   assert all(x>0 for x in info['checkpoints']) and all(r['slots']['ok'] for r in info['reports'])
   assert all(r['paused'] and r['recovered'] for r in info['recover'])
   if v==7:
    earlier=trace(source/'soak-intermediate7.jsonl.gz')
    assert all(earlier['device'][k]==start[k] for k in ('gpu','userAgent','buffer','quality','shadows','viewport','particles'))
    # Keep the *interrupted* build separate, including its reason for
    # stopping. A partial data set can never satisfy the release gates.
    assert earlier['summary']=='partial' and earlier['cut']['hidden'] and not earlier['cut']['lost']
    assert earlier['cut']['lastEvent']['name']=='visibilitychange'
    assert earlier['recover'][0]['recovered'] and len(earlier['reports'])==2
    result['intermediate']={k:earlier[k]for k in ('summary','cut','rooms','drawn','combat','total','recover','memoryProbes','longest')}
  else:
   assert info['cold']['ms']['n']>=5 and all(len(a)==1 for a in info['open'].values())
  result[key]=info
 return result
if __name__=='__main__':
 if len(sys.argv)>1:
  for arg in sys.argv[1:]:
   print(arg);short(trace(Path(arg)))
 else:
  old,new=map(release,(6,7))
  for section in ['gates','soak']:
   for field in ['gpu','userAgent','buffer','quality','shadows','viewport','particles']:
    assert old[section]['device'][field]==new[section]['device'][field],field
  assert old['stressSettings']==new['stressSettings']
  assert old['session']['games']==new['session']['games']
  for a,b in zip(rows('stress',6)[1:-1],rows('stress',7)[1:-1]):
   assert all(a[k]==b[k] for k in ('index','sector','kind','device','viewport','canvas','quality','shadows','antialias','role','weapon'))
  def order(x):
   return [(r['seed'],r['role']) for r in x['soak']['reports']]
  assert order(old)==order(new),[order(old),order(new)]
  for version in [old,new]:
   assert all(f['loops']==8 for f in version['soak']['flights'])
  conditions(old,new)
  new['floorControl']=cutaway_control()
  readings(old,new)
  dest=folder/'performance.json'
  dest.write_text(json.dumps({'6.0':old,'7.0':new},ensure_ascii=False,indent=2)+'\n')
  print(dest)
