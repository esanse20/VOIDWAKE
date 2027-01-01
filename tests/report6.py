# -*- coding: utf-8 -*-
"""Rebuild report.html offline from the verified release evidence."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
folder='tests/results/6.0/'
data=json.loads((root/folder/'performance.json').read_text())
deck=folder+'plates/'
scenes={'normal':'Основной зал','wave':'Волна','effects':'Перегрузка эффектами','boss':'Страж'}
html="""<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>VOIDWAKE 6.0 · Герметичный контур</title>
<link rel="icon" href="assets/sigil.svg"><link rel="stylesheet" href="guide/fonts.css">
<style>
*{box-sizing:border-box}body{margin:0;color:#ebf7fa;background:#071219;font:17px/1.53 Pilot,sans-serif;--mint:#83ffe1;--edge:#27454e;--gold:#ffbf78}
main,header,footer{margin:auto;width:min(1160px,93vw)}
header,footer,.row{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
header{padding:21px 0;border-bottom:1px solid var(--edge)}header img{width:37px}header b{font:23px Glyph,sans-serif;letter-spacing:2px;margin-right:auto}
a{color:var(--mint);text-underline-offset:4px}a:hover{color:white}header a,footer a{text-decoration:none}
section{margin:36px 0 59px}h1{font:clamp(34px,6.1vw,76px)/1.07 Glyph,Pilot,sans-serif;margin:12px 0 18px;font-weight:400}
h2{font:clamp(24px,4vw,36px)/1.22 Pilot,sans-serif;margin-bottom:12px}
p{margin:8px 0 18px;max-width:860px;color:#b1c8cc}small{color:var(--gold);letter-spacing:2px;text-transform:uppercase}
button,.go{font:inherit;background:#0e232c;color:var(--mint);cursor:pointer;padding:9px 16px;border:1px solid var(--edge);text-decoration:none}
button:hover,.go:hover{border-color:var(--mint)}button[aria-pressed=true],.go{background:var(--mint);color:#08241f}.go:hover{background:#e2fff7;color:#09171e}
.split{position:relative;overflow:hidden;margin-top:16px;aspect-ratio:1800/1028;background:#102832;--at:50%;border:1px solid var(--edge)}
.split img{display:block;width:100%;height:100%;position:absolute;object-fit:cover}.split #after{clip-path:inset(0 0 0 var(--at))}
.split label{top:12px;background:#02151ee8;border:1px solid var(--edge);padding:4px 12px;position:absolute;pointer-events:none}
.split:after{content:'';position:absolute;top:0;bottom:0;left:var(--at);width:2px;background:#d0fff2;pointer-events:none}
#compare{width:100%;accent-color:var(--mint);cursor:ew-resize;margin:13px 0 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:16px;margin:20px 0}
.grid a{border:1px solid var(--edge);color:inherit;text-decoration:none;background:#0d2029}
.grid a:hover{border-color:var(--mint)}.grid img{width:100%;display:block;aspect-ratio:12/7;object-fit:contain;background:#050e14}
.grid span{display:flex;padding:13px;gap:12px;align-items:center}.grid span:after{content:'↗';margin-left:auto;color:var(--mint)}
.fact{font-size:clamp(21px,3vw,32px);line-height:1.13;color:var(--mint);margin-top:20px}
.table{overflow:auto}table{width:100%;min-width:680px;text-align:right;border-collapse:collapse;white-space:nowrap}th,td{font-variant-numeric:tabular-nums;padding:11px 15px;border-bottom:1px solid var(--edge)}th:first-child,td:first-child{text-align:left}th{color:#95b9c3;font-weight:400}tr:nth-child(even){background:#112831;color:var(--mint)}
footer{padding:24px 0;border-top:1px solid var(--edge)}@media(max-width:620px){body{font-size:15px}header b{font-size:16px}button{padding:7px 10px}.row{gap:7px}.split label{font-size:12px;top:5px}}
</style></head>
<body><header><img src="assets/sigil.svg" alt=""><b>VOIDWAKE 6.0</b><a href="#decks">Отсеки</a><a href="#crew">Экипаж</a><a href="#fps">Замеры</a><a class="go" href="http://127.0.0.1:8780/">Играть на Mac</a></header>
<main><section><small>Станция Эос &nbsp; / &nbsp; Сравнение релизов</small><h1>Герметичный контур</h1>
<p>Пройдите через шлюз, выберите ответвление и вернитесь к оставленной добыче. При переходе между комнатами уцелевшие враги остаются на своих местах. Для запуска откройте «Играть.command» из папки 6.0.</p>
<div class="row" id="choices">"""
for key,title in scenes.items():html+=f'<button data-scene="{key}" aria-pressed="{str(key=="normal").lower()}">{title}</button>'
html+=f"""</div><div class="split" id="split"><img id="before" alt="Исходный релиз" src="{deck}normal5.png"><img id="after" alt="Закрытая станция" src="{deck}normal6.png">
<label style="left:14px">5.0</label><label style="right:14px">6.0</label></div>
<input id="compare" aria-label="Граница сравнения" type="range" min="0" max="100" value="50">
<p>Передвиньте разделитель. Оба кадра получены в Chrome с одинаковыми командами. Масштаб камеры и положение бойцов зависят от версии. <a id="openOld" href="{deck}normal5.png">Открыть 5.0</a> · <a id="openNew" href="{deck}normal6.png">Открыть 6.0</a></p></section>
<section id="decks"><small>01 &nbsp; / &nbsp; Пять секторов</small><h2>За дверью</h2>
<p>Указатели на полу показывают направление. Основные шлюзы реагируют на приближение, аварийная блокировка сообщает условие открытия. Снимки отдельных помещений сделаны с помощью тестового перемещения камеры и героя.</p>"""
def grid(items):
 content='<div class="grid">'
 for path,name in items:
  file=path if path.endswith('.png')else deck+path+'.png'
  assert (root/file).is_file(),file
  content+=f'<a href="{file}"><img loading="lazy" src="{file}" alt="{name}"><span>{name}</span></a>'
 return content+'</div>'
html+=grid([('entry-0','Входной рукав'),('core-1','Криохранилище'),('spine-2','Переход в биосфере'),('port-3','Снабжение в доке'),('core-4','Эхо реактора'),('out-1','Выходной шлюз'),('door-0','Двустворчатая дверь'),('door-1','Секционная створка'),('door-5','Ворота перед стражем')])
html+='</section><section id="crew"><small>02 &nbsp; / &nbsp; Ангар</small><h2>Десять костюмов, двадцать специализаций</h2><p>Крионик доступен сразу. В ангаре можно испытать и закрытые костюмы. Модель и анимацию каждого героя и противника можно сравнить с предыдущей версией.</p>'
html+=grid([('pilots6/screens/cryo.png','Крионик'),('pilots6/screens/trial-diver.png','Водолаз на полигоне'),('pilots6/screens/trial-beacon.png','Связист на полигоне')])
html+='<div class="row"><a href="pilots6/index.html">Сравнить костюмы</a><a href="fauna6/index.html">Сравнить 16 видов и 5 стражей</a><a href="http://127.0.0.1:8780/studio/">Студия моделей</a></div></section>'
html+='<section><small>03 &nbsp; / &nbsp; Между рейсами</small><h2>Подготовка следующей смены</h2><p>Вложите данные в дерево из 25 узлов. Базовые усиления сочетаются с одним сменным режимом. Распределение можно отменить с возвратом стоимости. Для переноса используйте экспорт из прежней игры и импорт в новой. Незавершённый рейс старой версии продолжайте там же.</p>'
html+=grid([('academy-fresh','Стартовый профиль'),('academy-half','Ветки развития'),('profile-awards','Начисление данных'),('academy','Проверка всех узлов'),('graphics','Ручная настройка графики'),('menu','Главное меню')])
html+='</section><section id="fps"><small>04 &nbsp; / &nbsp; Google Chrome · Apple M3</small><h2>Бой на экране Retina</h2><p>Профиль «Сбалансированный», окно 1470 × 840 CSS, буфер 1800 × 1028. Для каждой сцены собраны интервалы кадров за 8,4 с после прогрева. Счётчики геометрии и вызовов усреднены.</p><div class="table"><table><thead><tr><th>Сцена</th><th>Релиз</th><th>FPS</th><th>P95, мс</th><th>P99, мс</th><th>&gt;50 мс</th><th>Вызовы</th><th>Треугольники</th></tr></thead><tbody>'
for key,title in scenes.items():
 for v in ['5.0','6.0']:
  row=data[v][key]
  html+=f'<tr><td>{title}</td><td>{v}</td>'+''.join(f'<td>{row[x]}</td>'for x in ['fps','p95','p99','over50','calls','tri'])+'</tr>'
html+='</tbody></table></div><p class="fact">6 кампаний в Chrome · 240 узлов · 30 стражей</p><p>Маршрут и покупка улучшений проверены кликами в браузере. В бою автоматический пилот подаёт команды с ускоренным шагом. Ценность ответвлений и желание сыграть ещё раз стоит проверить с живыми игроками. В тестах звук отключён.</p></section>'
html+='</main><footer><a href="guide/index.html">Справочник</a><a href="QA.md">Испытания и ограничения</a><a href="PERFORMANCE.md">Производительность</a><a href="DEVELOPMENT6.md">Развитие</a><a href="archive5.html">Архив 5.0</a></footer>'
html+="""<script>
const el=id=>document.getElementById(id)
el('compare').oninput=e=>el('split').style.setProperty('--at',e.target.value+'%')
document.querySelectorAll('[data-scene]').forEach(button=>{
 button.onclick=()=>{
  const base='tests/results/6.0/plates/'+button.dataset.scene
  el('openOld').href=el('before').src=base+'5.png'
  el('openNew').href=el('after').src=base+'6.png'
  document.querySelectorAll('[data-scene]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)))
 }
})
</script></body></html>"""
(root/'report.html').write_text(html)
print('REPORT',len(html))
