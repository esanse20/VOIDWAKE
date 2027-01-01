// The report is self-contained so local file URLs need no fetch or server.
;(() => {
 'use strict'
 const {sets,roles,measures,checks}=window.RESULTS
 const el=id=>document.getElementById(id)
 if(location.protocol==='http:')el('game').href='/'
 const keys=['base','current','outfit']
 const num=(n,dec=1)=>n.toLocaleString('ru-RU',{maximumFractionDigits:dec})
 const pairs=rows=>'<dl>'+rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
 const counters=rows=>rows.map(([label,mark,sub])=>`<div class="num"><span class="over">${label}</span><strong>${mark}</strong>${sub}</div>`).join('')
 el('overview').innerHTML=sets.map((s,i)=>`<article class="${keys[i]}"><h3>${s.label}</h3>${pairs([
  ['Победы',`<b>${s.wins}</b> / ${s.total}`],
  ['Пути к победе',`<b>${s.routes}</b>`],
  ['Сборки',`<b>${s.builds}</b>`],
  ['Остаток при снабжении',num(s.credits[0])],
  ['Остаток при прорыве',num(s.credits[1])]
 ])}</article>`).join('')
 let level=10,tactic='supply'
 function show(){
  for(const b of document.querySelectorAll('.strip button')){
   b.setAttribute('aria-pressed',String(b.dataset.tactic===tactic||Number(b.dataset.level)===level))
  }
  el('comparison').innerHTML=roles.map(([id,role])=>{
   const row=sets.map(({scores,label},i)=>{
    const v=scores[[id,level,tactic].join('/')]
    const bill=v.wins?`${num(v.sec/60)} мин · ${num(v.spent,0)} потрачено · ${num(v.credits,0)} осталось`:`${num(v.cleared)} из 40 отсеков в среднем`
    return `<div class="${keys[i]} outcome"><div class="scoreline">${label}<b>${v.wins} / 16</b></div>
     <div class="scale" aria-hidden="true"><i style="--value:${100*v.wins/16}%"></i></div><small>${bill}</small></div>`
   }).join('')
   return `<article class="match"><div class="helmet"><img alt="" src="assets/catalog/h-${id}.png"><h3>${role}</h3></div>${row}</article>`
  }).join('')
 }
 for(const b of document.querySelectorAll('.strip button')){
  b.addEventListener('click',()=>{
   if(b.dataset.level!==undefined)level=Number(b.dataset.level)
   if(b.dataset.tactic)tactic=b.dataset.tactic
   show()
  })
 }
 show()
 const takes=[
  ['base-start','36,82 с · 12 здоровья','Смотритель готовит веер из девяти снарядов. Вверху уже видна подсказка «Залп в упор». Рывок готов.'],
  ['base-last','37,55 с · 12 здоровья','Между снарядами рядом со стражем недостаточно места. В этом повторе до начала рывка остаётся два шага симуляции.'],
  ['base-release','37,65 с · 0 здоровья','Без рывка снаряд задевает Призрака в момент запуска. В правой части кадра видны источник и урон.'],
  ['counter-release','37,65 с · 12 здоровья','Единственное изменение ввода — направленный рывок на шаге 2417. Седьмое точное уклонение сохранило здоровье, пока Смотритель выпускает веер.'],
  ['counter-after','37,87 с · 12 здоровья','Призрак за спиной стража. Теперь видны кольца следующей атаки. Герой пережил залп, но до победы ещё нужно дожить.']
 ]
 function focusMoment(index){
  const [name,time,description]=takes[index]
  const src='tests/results/5.0/figures/'+name+'.png'
  el('shot').src=el('large').href=src
  el('shot').alt=description
  el('description').textContent=description
  el('moment').textContent=time
  for(const b of document.querySelectorAll('#samples button'))b.setAttribute('aria-pressed',String(Number(b.dataset.take)===index))
 }
 for(const b of document.querySelectorAll('#samples button')){
  b.addEventListener('click',()=>focusMoment(Number(b.dataset.take)))
  b.addEventListener('keydown',e=>{
   const dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
   if(dx){
    e.preventDefault()
    const next=(Number(b.dataset.take)+dx+takes.length)%takes.length
    focusMoment(next)
    el('samples').children[next].focus()
   }
  })
 }
 focusMoment(0)
 if(checks){
  el('counts').innerHTML=counters([
   ['Логика',num(checks.node),'тестов Node'],
   ['Google Chrome',num(checks.browser),'сценариев'],
   ['Генерация',num(checks.maps),'карт секторов'],
   ['Задания',num(checks.missionRooms),'помещений'],
   ['Тактика',num(checks.duels),'боёв с угрозами'],
   ['Кампании',num(checks.campaigns),'костюмов подряд']
  ])
 }
 if(measures){
  const scene=s=>`<article><span class="over">${s.label}</span><h3>${num(s.fps,2)} FPS</h3>${pairs([
   ['p95 / p99',num(s.p95,2)+' / '+num(s.p99,2)+' мс'],
   ['Пик',num(s.max,2)+' мс'],
   ['Дольше 25 мс',num(s.long25)+' из '+num(s.frames)],
   ['Дольше 50 мс',num(s.long50)]
  ])}</article>`
  const profiles=measures.matrix
  const screenName=([w,h,d,q])=>w+' × '+h+(d===2?' Retina':'')+(q===1?' · баланс':' · высокое')
  const mode=profiles.map(({size},i)=>`<button data-config="${i}">${screenName(size)}</button>`).join('')
  el('perf').innerHTML=`<span class="over">Сравнение в бою</span>
   <h2>Скорость на MacBook Air M3</h2><p>${measures.caption}</p>
   <div id="monitor" role="group" aria-label="Размер окна и качество">${mode}</div>
   <div id="location" role="group" aria-label="Сцена"></div>
   <div id="reading" class="split" aria-live="polite"></div>
   <p class="fine">p95 и p99 показывают время, в которое укладывается 95% и 99% межкадровых интервалов. Длинные кадры включены в расчёт. Время подготовки комнаты измерено отдельно.</p>
   <h3>Длительная нагрузка и рейс с прицеливанием мышью</h3>
   <div class="split">${measures.extended.map(scene).join('')}</div>
   <p>${measures.notes}</p>
   <div id="chartArea">
    <h3>Как менялась частота кадров</h3>
    <p class="fine">Первый тест начался на батарее при 22%. Около шестой минуты заряд достиг 20%. Начиная с 29-й сцены в нескольких отсеках подряд межкадровый интервал держался около 33 мс. Все отсчёты вошли в итог.</p>
    <div id="scope" role="group" aria-label="Серия измерений"></div>
    <div class="scopeFrame"><div class="ruler" aria-hidden="true"><span>60</span><span>30</span><span>0</span></div>
     <div id="scenesChart" aria-hidden="true"></div>
    </div>
    <div class="chartEnds"><span>Старт</span><span id="chartEnd"></span></div>
    <label for="readTime">Выберите сцену или переместите ползунок</label>
    <input id="readTime" type="range" min="1" step="1" value="1">
    <div id="readTimeData" aria-live="polite"></div>
    <p class="fine" id="cadenceNote"></p>
   </div>`
  let config=profiles.findIndex(q=>q.size[2]===2&&q.size[3]===1)
  function readScene(key){
   const profile=profiles[config]
   const option=profile.scenes.find(s=>s.key===key)
   el('reading').innerHTML=(option||profile).pair.map(scene).join('')
   for(const b of el('location').children)b.setAttribute('aria-pressed',String(b.dataset.scene===key))
  }
  function changeScreen(i){
   config=i
   for(const b of el('monitor').children)b.setAttribute('aria-pressed',String(+b.dataset.config===config))
   const list=profiles[i].scenes
   el('location').innerHTML=(list.length>1?'<button data-scene="all">Три зала</button>':'')+
    list.map(s=>`<button data-scene="${s.key}">${s.name}</button>`).join('')
   readScene(list.length>1?'all':list[0].key)
  }
  el('monitor').addEventListener('click',e=>{if(e.target.dataset.config)changeScreen(+e.target.dataset.config)})
  el('location').addEventListener('click',e=>{if(e.target.dataset.scene)readScene(e.target.dataset.scene)})
  changeScreen(config)
  const series=[['На батарее',measures.long]]
  if(measures.cruise)series.push(['Повторный тест',measures.cruise])
  series.push(['4.0 · 16 сцен',measures.short[0]],['5.0 · 16 сцен',measures.short[1]])
  el('scope').innerHTML=series.map(([name],i)=>`<button data-load="${i}">${name}</button>`).join('')
  let selected
  const chart=el('scenesChart'),range=el('readTime')
  const duration=s=>Math.floor(s/60)+' мин '+s%60+' с'
  function inspectRoom(n){
   const {timeline}=selected,t=timeline[n-1]
   if(!t)return
   range.value=n
   range.setAttribute('aria-valuetext','Сцена '+n+', '+num(t.fps,2)+' FPS')
   for(const [j,q]of Array.from(chart.children).entries())q.classList.toggle('chosen',j+1===n)
   el('readTimeData').innerHTML=`<h4>Сцена ${n} из ${timeline.length} · ${duration(t.end)}</h4><div>
    ${pairs([['Частота',num(t.fps,2)+' FPS'],['p99',num(t.p99,2)+' мс'],['Пик',num(t.peak,2)+' мс']])}
    ${pairs([['Первый вызов',num(t.first,2)+' мс'],['Дольше 25 мс',num(t.slow)],['Память JS',t.mem==null?'нет замера':num(t.mem,2)+' МиБ']])}
    </div>`
  }
  function showTrace(i){
   selected=series[i][1]
   range.max=selected.timeline.length
   for(const b of el('scope').children)b.setAttribute('aria-pressed',String(+b.dataset.load===i))
   chart.innerHTML=selected.timeline.map(t=>`<i class="${t.fps<45?'half':''}" style="height:${Math.min(100,t.fps/60*100)}%"></i>`).join('')
   el('chartEnd').textContent=duration(selected.elapsed)
   const ctrl=measures.control[i]
   const note=ctrl?'В дополнительной проверке на пустой странице '+ctrl.values.map(c=>c.version+'.0 · '+num(c.blank,2)+' FPS').join(', ')+'. В Саду '+ctrl.values.map(c=>c.version+'.0 · '+num(c.battle.fps,2)+' FPS').join(', ')+'. ':''
   el('cadenceNote').textContent=note+'Здесь один столбец соответствует одной сцене. Первый вызов включает создание зала. Память JavaScript измерена после сборки мусора в первой и каждой восьмой сцене.'
   inspectRoom(i===0?29:1)
  }
  el('scope').addEventListener('click',e=>{if(e.target.dataset.load)showTrace(+e.target.dataset.load)})
  range.addEventListener('input',()=>inspectRoom(+range.value))
  chart.addEventListener('click',e=>{
   const r=chart.getBoundingClientRect()
   inspectRoom(Math.min(+range.max,1+Math.floor((e.clientX-r.left)/r.width*range.max)))
  })
  showTrace(0)
 }
})()
