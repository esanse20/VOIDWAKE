# -*- coding: utf-8 -*-
"""Recompute the Chrome results in this release from the recorded frame series."""
from pathlib import Path
from statistics import median,mean
import json,math
root=Path(__file__).resolve().parents[1]
folder=root/'tests/results/6.0'
source=folder/'raw'
def rows(tag,n):
 return json.loads((source/(tag+str(n)+'.json')).read_text())
def pct(data,percent):
 return sorted(data)[math.ceil(len(data)*percent/100)-1]
def mb(value):
 return round(value/2**20,2)
def frames(series):
 return dict(fps=round(1000/mean(series),2),ms=round(mean(series),2),p95=round(pct(series,95),2),p99=round(pct(series,99),2),over50=sum(t>50 for t in series),over100=sum(t>100 for t in series),worst=round(max(series),2),n=len(series))
def extract(n):
 runs=rows('returns',n);cross=rows('cross',n);loading=rows('loads',n);stress=rows('long',n)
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
 long=stress[1:-1]
 pooled=[t*.1 for v in long for t in v['deciMs']]
 sustained=frames(pooled)
 sustained['fps']=round(1000*sum(v['frames'] for v in long)/sum(v['intervalMs'] for v in long),2)
 sustained['over50']=sum(v['over50'] for v in long)
 gpu=[v['gpu'] for v in long if v['gpu']]
 result['session']=dict(**sustained,seconds=stress[-1]['elapsed'],rooms=len(long),gpu=round(mean(gpu),2) if gpu else 'н/д',
  calls=round(mean(v['calls'] for v in long),1),tri=round(mean(v['tri'] for v in long)),maxFx=max(v['fx'] for v in long),
  games=[v['kind'] for v in long],heap=[v['heapMiB'] for v in stress if 'heapMiB' in v],
  geometry=[v['geo'] for v in long],textures=[v['tex'] for v in long],shaders=[v['programs'] for v in long],
  actors=max(v['pool'] for v in long),shots=sum(v['shots'] for v in long))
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
old,new=extract(5),extract(6)
(folder/'performance.json').write_text(json.dumps({'5.0':old,'6.0':new},ensure_ascii=False,indent=2)+'\n')
def fmt(x):
 if isinstance(x,list):return ' → '.join(map(str,x))
 return str(x)
def pair(section,key):
 return ' | '.join(fmt(v[section][key]) for v in (old,new))
labels=dict(normal='Зал',wave='Волна',effects='Эффекты',boss='Страж')
body="""# Производительность на Mac с чипом Apple M3

macOS 26.5.1, установленный Google Chrome 159.0.8154.113, arm64, питание от адаптера. Отдельные профили Chrome в режиме headless с WebGL 2, заглушённым выводом и нулевым конечным усилением. В основной серии размер окна 1470 × 840 CSS, DPR 2, внутренний буфер 1800 × 1028, профиль «Сбалансированный». Сборки запускались последовательно. Рабочий стол и пользовательские вкладки не закрывались.

## Одинаковые команды и нагрузка

| Сцена | Релиз | FPS | Среднее, мс | P95 | P99 | >50 | >100 | Вызовы | Треугольники | Свет | Враги | Эффекты | JS и отправка, мс |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
"""
for scene,title in labels.items():
 for rel,src in (('5.0',old),('6.0',new)):
  d=src[scene]
  body+='| '+title+' | '+rel+' | '+' | '.join(str(d[k]) for k in ['fps','ms','p95','p99','over50','over100','calls','tri','lights','units','fx','cpu'])+' |\n'
body+="""
Каждая запись — 8,4 с анимации после первых 0,5 с. Драйвер задаёт одинаковые команды и фиксированный шаг симуляции. Герой с клинком в первом секторе, десять целей в четвёртом, десять целей с двумя дополнительными эффектами за такт в третьем и страж пятого сектора. Число противников меняется при гибели. Различия попаданий допустимы. Вызовы и треугольники усреднены по значениям WebGLRenderer.info для отрисованных кадров начиная с 1,5 с. Учитываются видимые источники Three.js, число врагов и активных игровых эффектов. Интервалы измерены по requestAnimationFrame. Стоимость JS включает симуляцию, отправку графики и обновление интерфейса. Это отдельная величина от времени GPU.

## Загрузка, переходы, отчёт и повторный рейс

| Замер | 5.0 | 6.0 |
|---|---:|---:|
"""
for section,key,label in [
 ('boot','paint','Первое содержимое страницы, мс'),
 ('boot','load','Завершение события load, мс'),
 ('boot','menu','Главное меню с готовым шрифтом, мс'),
 ('cold','first','Вход → завершение первой отрисовки без прогрева, мс'),
 ('live','first','То же со штатным прогревом, мс'),
 ('live','mapFirst','Первый кадр карты, мс'),
 ('live','mapMax','Максимальный промежуток на карте, мс'),
 ('live','draw','Обработка первой отрисовки боя, мс'),
 ('cross','first','Первая смена у порога, мс'),
 ('cross','median','Медиана повторных смен, мс'),
 ('cross','p95','P95 повторных смен, мс'),
 ('cross','heap','Куча JS после каждых 20 переходов, МиБ'),
 ('cross','buffers','Внешние буферы после каждых 20 переходов, МиБ'),
 ('cross','geos','Геометрии при повторных сменах'),
 ('cross','textures','Текстуры при повторных сменах'),
 ('cross','programs','Программы при повторных сменах'),
 ('end','report','Поражение → отчёт, мс'),
 ('end','start','Меню → начало следующего рейса, мс'),
 ('end','heap','Куча после каждого из шести результатов, МиБ'),
 ('end','geometry','Геометрии после каждого из шести результатов'),
 ('end','textures','Текстуры после каждого из шести результатов')]:
 body+=f'| {label} | {pair(section,key)} |\n'
body+="""
Старт — медиана пяти загрузок обычного игрового адреса с отключённым кэшем Chrome. Время от начала навигации до двух кадров после готовности меню и шрифта. Запуск процесса Chrome и Python не учитывается. Для этой пары остальные браузерные тесты были завершены. Вход в бой проверен тремя перезагрузками на вариант с отключённым дисковым кэшем. Время считается от команды входа до завершения вызова отрисовки. В серии из ста переходов герой проходит вперёд и назад через один и тот же южный стык на безопасном узле. У 5.0 в этом месте открытый переход. Зафиксирована стоимость отрисовки при пересечении плоскости. Подготовка при приближении и механическое ожидание в неё не входят. Симуляция порога и поражений ускорена. Эти тесты предназначены для оценки переходов, очистки сцены и локального профиля. FPS по ним не вычисляется. Между блоками запрошена сборка мусора через Chrome DevTools Protocol.

## Серия в реальном времени

| Показатель | 5.0 | 6.0 |
|---|---:|---:|
"""
for key,label in [('seconds','Продолжительность, с'),('rooms','Сценарии'),('fps','Средний FPS'),('ms','Средний интервал, мс'),('p95','P95, мс'),('p99','P99, мс'),('over50','Свыше 50 мс'),('over100','Свыше 100 мс, по округлённым данным'),('worst','Худший интервал, мс'),('calls','Средние вызовы'),('tri','Средние треугольники'),('gpu','GPU по доступным запросам, мс'),('maxFx','Пик эффектов'),('heap','Контрольные точки JS, МиБ'),('geometry','Геометрии'),('textures','Текстуры'),('shaders','Программы')]:
 body+=f'| {label} | {pair("session",key)} |\n'
def percent(k,label):
 return round(100*(1-new[k][label]/old[k][label]))
body+=f"""
Сценарии по шесть секунд в одном процессе и контексте. Восемь типов боя чередуются с разными секторами и оружием. Основной цикл идёт в реальном времени. Интервалы запуска новых сцен учитываются внутри выборки каждого сценария после первого кадра. Данные длительного прогона хранятся с точностью 0,1 мс. Переход на другой участок, состав видимых врагов и движение автопилота различаются из-за дверей. Нагрузка этой серии ближе к реальной игре, чем повтор фиксированной сцены. Показания таймера GPU зависят от доступности расширения. Счётчики WebGL отражают количество ресурсов, объём видеопамяти драйвер не сообщает.

## Что удалось изменить

В обычном бою число вызовов снизилось на {percent('normal','calls')}%, количество треугольников — на {percent('normal','tri')}%. При работе эффектов уменьшение составило {percent('effects','calls')}% и {percent('effects','tri')}%. Частота упирается в частоту вызовов браузера около 60 Гц. Наблюдавшиеся при первом обследовании старой игры 23–25 FPS при почти пустой батарее в попарном испытании не воспроизвелись. Это был другой сценарий и другое состояние системы. Их нельзя использовать в качестве базы прироста.

В обоих релизах применены пулы моделей и эффектов. В 6.0 группа предыдущей комнаты снимается с графа сцены. Общий свет обслуживает активную комнату, ближайший зал собирается при открытии шлюза. Скрытые комнаты сохраняют данные и готовые группы до смены узла. Рост кэша при первом посещении новых типов ожидаем. Повторный проход одних и тех же стыков и завершения рейсов важнее простого сравнения первой и последней точки на разных уровнях.

Серию в реальном времени, повторные рейсы и входы записали до возврата небольшой напольной метки 01 и правки текста у шлюза. Четыре попарных боя и сто переходов записали после правок. Погрешность такого сравнения и фоновую активность компьютера стоит учитывать при оценке малых различий. Подготовка первой комнаты и сборка нового окружения остаются дороже обычного кадра. Рост числа треугольников у стража связан с более детальной моделью и залом. Шесть завершений и сто переходов исключают очевидный рост счётчиков на каждом повторе, но не гарантируют отсутствие утечки при многочасовой игре.

Данные и алгоритм расчёта находятся в [tests/results/6.0](tests/results/6.0/performance.json) и [tests/summary6.py](tests/summary6.py).
"""
(root/'PERFORMANCE.md').write_text(body)
print('BOOT, COMBAT, CROSSINGS, RUNS, STRESS',old['normal']['fps'],new['normal']['fps'],new['session']['fps'])
