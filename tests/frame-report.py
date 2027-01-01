"""Aggregate completed, raw Chrome logs from the 5.0 distribution (Python >= 3.9).
Run python3 -B tests/frame-report.py --verify from the application directory.
The tool never starts Chrome. Timing series are documented in PERFORMANCE.md.
"""
import json,sys,math,statistics
from pathlib import Path
here=Path(__file__).parent/'results'/'5.0'
source=here/'m3'
read=lambda f:json.loads(f.read_text())
def data(group,v):
 p=source/(group+'-'+str(v)+'.json')
 return read(p)
def quantile(values,fraction):
 return sorted(values)[math.ceil(len(values)*fraction)-1]
def moments(values):
 return {name:round(quantile(values,q),3) for name,q in [('p50',.5),('p95',.95),('p99',.99),('max',1)]}
def summary(label,rows,scale='window'):
 n=ms=long25=long50=0
 dt=[]
 size,clock={'window':('n','wallMs'),'stress':('frames','intervalMs'),'flight':('n','ms')}[scale]
 for row in rows:
  assert row[size]==len(row['deciMs'])
  assert row['over50']<=row['over25']<=row[size]
  n+=row[size]
  ms+=row[clock]
  dt.extend(row['deciMs'])
  long25+=row['over25']
  long50+=row['over50']
 assert n>0 and ms>0
 assert sum(i>251 for i in dt)<=long25<=sum(i>=250 for i in dt)
 assert sum(i>501 for i in dt)<=long50<=sum(i>=500 for i in dt)
 return dict(label=label,frames=n,fps=round(n*1000/ms,2),seconds=round(ms/1000,3),
    long25=long25,long50=long50,**moments([i/10 for i in dt]))
def scenes(group,version):
 rows=data(group,version)
 assert rows[0]['qualityDefault']==1 and rows[0]['visibility']=='visible' and 'Apple M3' in rows[0]['renderer']
 for r in rows[1:]:
  assert r['n']>30 and r['wallMs']>=1000 and r['page']=='battle' and r['shots']>0
  assert abs(r['gameMs']/r['wallMs']-1)<.25
  if 'gaps'in r:assert len(r['gaps'])==r['over25']
  if 'deciMs'in r:assert len(r['deciMs'])==r['n']
 return rows[1:]
def compare(group):
 a,b=scenes(group,4),scenes(group,5)
 assert len(a)==len(b)
 for i,(p,q)in enumerate(zip(a,b)):
  for k in ('key','seed','plan','tiles','sector','match','w','h','dpr','room','role','weapon','rendererQuality','particles','backing'):
   assert p.get(k)==q.get(k),(group,i,k,p.get(k),q.get(k))
  assert p['match']['paired'] and not p['match']['augmented']
  assert all(len(s)==4 and s[3] is not None for s in p['match']['spawns'])
 return a,b
def paired():
 groups={}
 for tag,count in [('desktop',7),('desktop2',7),('retina',4),('retina2',4)]:
  a,b=compare(tag)
  assert len(a)==count
  for x,y in zip(a,b):
   key=(x['w'],x['h'],x['dpr'],x['rendererQuality'])
   groups.setdefault(key,[[],[]])
   groups[key][0].append(x);groups[key][1].append(y)
 table=[]
 for (w,h,dpr,q),sides in groups.items():
  expected=6 if q==1 else 2
  assert all(len(side)==expected for side in sides)
  title=f'{w} × {h}, DPR {dpr}, '+('баланс' if q==1 else 'высокое')
  names={'first':'Карантин','garden':'Сад прилива','forge':'Мегакомплекс'}
  scenes=[]
  for key in dict.fromkeys(r['key'] for r in sides[0]):
   subsets=[[r for r in side if r['key']==key] for side in sides]
   assert all(len(s)==2 for s in subsets)
   label=names[key]
   trials=[summary(str(v)+'.0 · '+label,side)for v,side in zip((4,5),subsets)]
   scenes.append(dict(name=label,key=key,pair=trials))
  aggregate=[summary(str(v)+'.0 · '+title,side)for v,side in zip((4,5),sides)]
  for i,s in enumerate(aggregate):assert s['frames']==sum(r['pair'][i]['frames']for r in scenes)
  table.append(dict(size=[w,h,dpr,q],name=title,pair=aggregate,scenes=scenes))
 return table
def cadence_sections(rows):
 # Group full scenes by the median rAF interval. Keep transitions in
 # both the row totals and the aggregate, without dropping any frames.
 groups=[]
 for q in rows:
  median=quantile(q['deciMs'],.5)
  band='16' if 155<=median<=180 else '33' if 320<=median<=349 else 'other'
  if not groups or groups[-1][0]!=band:groups.append((band,[]))
  groups[-1][1].append(q)
 return [dict(first=a[0]['index']+1,last=a[-1]['index']+1,until=a[-1]['elapsed'],band=b,
              reading=summary(str(a[0]['index']+1)+'–'+str(a[-1]['index']+1),a,'stress'))
         for b,a in groups]
def stability(group,v):
 arr=data(group,v)
 start=arr[0];runs=arr[1:-1]
 assert arr[-1]['end'] and arr[-1]['elapsed']>=start['seconds']
 assert all(not q['lost']and q['frames']>=10 and q['time']>.1 for q in runs)
 heap=[r['heapMiB']for r in arr if 'heapMiB'in r]
 last=arr[-1]
 segments=cadence_sections(runs)
 assert sum(s['reading']['frames']for s in segments)==sum(q['frames']for q in runs)
 timeline=[dict(room=q['index']+1,end=q['elapsed'],fps=q['fps'],p99=q['p99'],peak=q['worst'],first=q['first'],slow=q['over25'],cpu=q['cpu'],gpu=q['gpu'],mem=q.get('heapMiB')) for q in runs]
 assert all(q['room']==i+1 for i,q in enumerate(timeline))
 return dict(segments=segments,timeline=timeline,cuts=len(runs),elapsed=last['elapsed'],endMiB=last['heapMiB'],firstMiB=start['heapMiB'],maxMiB=max(heap),
             afterWarmMiB=heap[min(4,len(heap)-1)],nodes=last['nodes'],listeners=last['listeners'],
             maxObjects={k:max(q[k]for q in runs)for k in ('geo','tex','programs','pool','fxPool','active')},
             entered=moments([r['first']for r in runs]),window=summary(str(v)+'.0 · '+str(start['seconds']//60)+' мин в одной вкладке',runs,'stress'))
def flight():
 trip=read(here/'retina-run.json')
 assert trip['result']['win'] and trip['result']['bosses']==5 and len(trip['rooms'])==40
 frames=[r['render']for r in trip['rooms']]
 assert all(r['quality']==2 and r['dpr']==2 for r in frames)
 return summary('5.0 · Весь рейс Retina, высокое',frames,'flight')
def transitions():
 d={}
 four=data('rooms',4);five=data('rooms',5)
 assert len(four)==len(five)==49
 for p,q in zip(four[1:],five[1:]):
  for key in ('index','kind','sector','plan','tiles'):assert p.get(key)==q.get(key),(key,p,q)
 for v,rows in [(4,four),(5,five)]:
  orders=data('landing',v)
  arrive=data('arrival',v)
  gl=data('breakdown',v)
  expected='voidwake.rift.3d'+('.v5'if v==5 else '')
  assert len(orders)==5 and all(q['sync'] and q['mode']=='live'and q['key']==expected for q in orders)
  assert len(arrive)==4 and all(q['sim']>=5.2 and q['quality']==1 for q in arrive)
  assert gl[-1]['version']==str(v)+'.0'and len(gl)==6
  sim=gl[-1]['simulation']
  assert len(sim)==(32 if v==4 else 48)
  def per_tick(group):
   return round(sum(r['ms']for r in group)/sum(r['ticks']for r in group)*1000,3)
  result=dict(
   direct={k:moments([q[k]for q in rows[1:]])for k in ('state','dispose','build','submit','first','warm','next','after')},
   landing={k:moments([q[k]for q in orders])for k in ('enter','first','draw','second','warm','mapFirst','mapMax')},
   arrival={k:moments([q[k]for q in arrive if q[k] is not None])for k in ('first','firstCost','enemy','mobCost','firstHit')},
   load={k:moments([q['cold'][k]for q in gl[:-1]if q['cold'][k]is not None])for k in ('requests','scripts','dom','load','fcp','lastScript','kib','fetchEnd')},
   compile={k:moments([round(sum(p.get(k,{}).get('sum',0)for p in q['gl']['byStage'].values()),3)for q in gl[:-1]])for k in ('compileShader','linkProgram','texImage2D','texSubImage2D','bufferData')},
   rooms={k:moments([q['room'][k]for q in gl[:-1]])for k in ('enter','first','submit','npc','drawNpc','medianWarmDraw')},
   tickUs=per_tick([r for r in sim if r['j']<8]))
  ready=[q['gl']['ready']for q in gl[:-1]if q['gl']['ready']]
  if ready:result['observedReadyMs']={k:moments([q[k]for q in ready])for k in ('p50','p95','max')}
  if v==5:result['addedTickUs']=per_tick([r for r in sim if r['j']>=8])
  d[str(v)]=result
 return d

def complete():
 matrix=paired()
 pair=next(q['pair']for q in matrix if q['size']==[1470,840,2,1])
 stress=[stability('stress',v)for v in [4,5]]
 long=stability('long',5)
 assert long['elapsed']>=1200
 regular=summary('5.0 · Обычная карта',scenes('natural',5))
 novel=scenes('augmented',5)
 assert all(r['match']['specialty']and len(r['match']['mods'])==12 for r in novel)
 amps=[summary('5.0 · Стили и модули, профиль '+str(q),[r for r in novel if r['rendererQuality']==q]) for q in [1,2]]
 replay=scenes('replay',5)
 target=next(s for s in novel if s['key']=='garden'and s['rendererQuality']==1)
 assert len(replay)==4
 for r in replay:
  for k in ('key','seed','w','h','dpr','role','weapon','rendererQuality','match','plan','tiles','backing','particles'):
   assert r[k]==target[k],(k,r[k],target[k])
  assert r['gameMs']>=14000
 repeat=summary('5.0 · Четыре повтора в Саду',replay)
 load=transitions()
 for group in ('costs','costsRepeat'):
  for rows in compare(group):assert all(s['jsMs']['n']>0 and s['gpuMs']['n']>0 for s in rows)
 for v in [4,5]:
  assert [r['page'] for r in data('idle',v)]==['menu','blank','menu-repeat']
 control=[]
 for tag,courtyard in [('control','controlGarden'),('connected','gardenAC')]:
  if not (source/(tag+'-4.json')).is_file():
   assert tag=='connected'
   continue
  pairtest=compare(courtyard)
  samples=[]
  for version,rs in zip([4,5],pairtest):
   rows=data(tag,version)
   assert [r['page'] for r in rows]==['menu','blank','menu-repeat']
   assert all(r['visibility']=='visible'for r in rows)
   assert rows[1]['blank']and rows[1]['elements']==0
   samples.append(dict(version=version,menus=[rows[0]['fps'],rows[2]['fps']],blank=rows[1]['fps'],battle=summary('Сад',rs)))
  control.append(dict(group=tag,values=samples))
 extra=stability('cruise',5) if (source/'cruise-5.json').is_file() else None
 text=(f"Один контекст WebGL выдержал {long['cuts']} смен сцен. "
       f"В конце после принудительной сборки мусора в куче JavaScript осталось {long['endMiB']:.1f} МиБ. "
       "Переходы между сценами, подготовка материалов и задержки при первом входе разобраны отдельно.")
 text=text.replace(f"{long['endMiB']:.1f}",f"{long['endMiB']:.1f}".replace('.',','))
 return dict(caption='Google Chrome на MacBook Air M3. У каждой версии по два прохода в одинаковых условиях. При сбалансированном качестве проверены три зала, при высоком — Сад прилива. Начало замера через 350 мс после появления первой волны.',pair=pair,extended=[long['window'],flight()],notes=text,
             matrix=matrix,natural=regular,augmented=amps,repeat=repeat,short=stress,long=long,loading=load,control=control,cruise=extra)
if __name__=='__main__':
 path=here/'performance.json'
 values=complete()
 if '--verify'in sys.argv:
  assert read(path)==values
  print('Совпали журналы, составы волн, метрики, память и итоговые строки.')
 elif '--write'in sys.argv:
  path.write_text(json.dumps(values,ensure_ascii=False,indent=1)+'\n')
 else:print(json.dumps(values,ensure_ascii=False,indent=1))
