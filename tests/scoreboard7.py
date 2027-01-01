"""Cross-check the balance tables against the included aggregate records."""
from pathlib import Path
import json,statistics,sys
root=Path(__file__).resolve().parents[1]
def data(key):
 return json.loads((root/'tests/results/7.0'/(key+'.json')).read_text())
d=data('routes')
t=data('tempo')
m=data('mixed')
assert len(m)==9 and d['all']['n']==t['all']['voyages']==1280
p=root/'BALANCE.md'
text=p.read_text()
tables=0
def fmt(x):
 return str(x).replace('.',',')
def pct(x):
 return fmt(f'{x:.1f}' if x!=100 else '100')+'%'
def row(*args):
 return '| '+' | '.join(fmt(x)for x in args)+' |'
def block(label,entries):
 global text,tables
 entries=list(entries)
 assert entries
 loc=text.index('| '+label+' |')
 j=text.index('\n',text.index('\n',loc)+1)
 end=text.index('\n\n',j)
 assert not text[j+1:end] or all(s.startswith('| ')for s in text[j+1:end].splitlines())
 text=text[:j+1]+'\n'.join(entries)+text[end:]
 tables+=1
def series(a):
 return ' / '.join(map(fmt,a))
block('Ступень',(row(k,v['firstDoor'],v['first'],series(v['boss'][1:4]),v['reached'][4],v['victory'],series(v['time']))for k,v in d['difficulties'].items()))
names=dict(vanguard='Авангард',sniper='Стрелок',titan='Титан',ghost='Призрак',engineer='Инженер',conduit='Проводник',cryo='Крионик',marrow='Биоморф',diver='Водолаз',beacon='Связист')
assert set(d['classes'])==set(names)
block('Пилот',(row(names[k],v['first'],v['victory'],v['progress'],v['time'][1])for k,v in d['classes'].items()))
strat=dict(cadet='Курсант',tactical='Тактик',rush='Штурмовик',salvage='Сборщик')
assert set(d['policies'])==set(strat)
block('Стратегия',(row(strat[k],v['first'],v['reached'][4],v['victory'],v['time'][1],v['cash'])for k,v in d['policies'].items()))
block('Время с активной угрозой, медиана секунд',(row(title,*(s[index]['activeSec'] for s in t['sectors']))for index,title in [(0,'Начало сектора'),(4,'Развилка, пятый узел'),(7,'Страж')]))
block('Сектор',(row(n,*(s['battles'][k] for k in ['battle','elite','boss']),*(pct(s[k])for k in ['calm','shop','clinic','heal'])) for n,s in zip(('I','II','III','IV','V'),d['economy'])))
def careers():
 assert all(x['progress']['first']==x['progress']['suit'] for x in m)
 for key,title in [('first','Первый узел и первый дополнительный класс'),('half','Хотя бы 13 узлов'),('all','25 узлов, 10 классов, 4 чертежа')]:
  times=[u['progress'][key]['seconds']/60 for u in m]
  rounds=[u['progress'][key]['attempt'] for u in m]
  yield row(title,statistics.median(rounds),round(statistics.median(times),1),fmt(round(min(times),1))+'–'+fmt(round(max(times),1)))
block('Что куплено',careers())
assert tables==6
if '--record' in sys.argv:p.write_text(text)
else:assert p.read_text()==text,'Differences between BALANCE.md and summary files'
print('PASS',tables,'tables, 5 sectors, 4 strategies, 10 roles, 9 careers')
