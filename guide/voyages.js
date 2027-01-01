// Companion to the quantitative comparison. Every displayed stop belongs to
// one of the recorded campaigns, including unsuccessful objective outcomes.
;(()=>{
 'use strict'
 const {fleet,sectors,last,relief}=window.RESULTS
 const el=id=>document.getElementById(id)
 const num=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
 // All strings come from the packaged, local result set and the data tables.
 const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])
 const advice={
  vanguard:'«Фронт» возвращает щит в плотной группе. Если враги разошлись, повторный взмах резонанса может пройти мимо. Разбег позволяет оставить метки и отступить.',
  sniper:'«Просвет» хорошо работает по вытянутому строю. Угол между палубами может перекрыть повторный луч. Перемещайтесь поперёк линии огня.',
  engineer:'Дрон следует за манёвром, а резонанс ускоряет устройства. На маршруте с длинными переходами неподвижная турель часто теряет цель.',
  titan:'«Цитадель» помогает пережить плотный залп. Под защитой успейте перехватить атакующих. Щит костюма не закрывает генератор.',
  ghost:'Резонанс даёт рывки почти без паузы. Запас корпуса мал. Перед залпом в упор оставьте выход за спину противника.',
  conduit:'«Затмение» ловит пули. В резонансе входящий урон растёт на 16%. Перед включением найдите укрытие или подготовьте воронку.'
 }
 const symbols={safe:'◆',bold:'◆',shortcut:'↑',trial:'✦',failed:'!',boss:'•'}
 const names={safe:'Безопасная ветвь',bold:'Рискованная ветвь',shortcut:'Обход',trial:'Особый бой',failed:'Задание провалено',boss:'Страж'}
 const tabs=el('crewTabs'),grid=el('routeGrid'),brief=el('crewBrief')
 let captain,position=0
 function inspect(index,focus=false){
  position=index
  const stop=captain.steps[index]
  for(const b of grid.querySelectorAll('button')){
   const active=+b.dataset.stop===index
   b.tabIndex=active?0:-1
   b.setAttribute('aria-pressed',String(active))
   if(active&&focus)b.focus()
  }
  const lines=stop.log.map(([place,note])=>`<li>${place===stop.name?'':'<b>'+esc(place)+'</b> '}${esc(note)}</li>`)
  const connections=stop.links.map(([id,n])=>esc(id)+' × '+num(n))
  const extra=[stop.perfect&&'точных рывков '+stop.perfect,stop.quick&&'точных перезарядок '+stop.quick].filter(Boolean)
  const kind=names[stop.mark]||'Отсек пройден'
  el('routeStop').innerHTML=`<span class="over">${esc(sectors[Math.floor(index/8)])} · ${index+1} / 40</span>
   <h3>${esc(stop.name)}</h3>
   <div class="stopStatus ${stop.mark}">${kind}</div>
   ${stop.aim?'<p>'+esc(stop.aim)+'</p>':''}${stop.reason?'<p>'+esc(stop.reason)+'</p>':''}
   <div class="stopCells"><div><small>В отсеке</small><b>${num(stop.sec)} с</b></div><div><small>Корпус</small><b>${num(stop.hp)}</b></div><div><small>Кредиты</small><b>${num(stop.credits)}</b></div></div>
   ${lines.length?'<ul>'+lines.join('')+'</ul>':''}
   ${connections.length?'<p class="linksUsed">'+connections.join(' · ')+'</p>':''}
   ${extra.length?'<p class="fine">'+extra.join(' · ')+'</p>':''}`
 }
 function pilot(i){
  captain=fleet[i]
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(+b.dataset.pilot===i))
  const {name,role,seed,style,desc,duty,objective,level,progress,target,rules,steps,links,mods,weapon,tune,found}=captain
  const mode=rules.length?rules.map(esc).join(' · '):'Обычный рейс'
  brief.innerHTML=`<div><span class="over">${esc(seed)} · Ступень ${level}</span>
    <h3>${esc(name)} · ${esc(style)}</h3><p>${esc(desc)}</p><p class="fine">${advice[role]}</p></div>
   <div><span class="over">Контракт выполнен</span><h3>${esc(duty)} <em>${progress} / ${target}</em></h3>
    <p>${esc(objective)}</p><p class="fine">${mode}${found?' · Тайники '+found:''}</p></div>`
  grid.innerHTML=steps.map(({name,mark},j)=>{
   const label=[j+1,name,names[mark]].filter(Boolean).join(' · ')
   return `<button type="button" class="step ${mark}" data-stop="${j}" aria-label="${esc(label)}" title="${esc(label)}" tabindex="-1"><span>${j+1}</span><i aria-hidden="true">${symbols[mark]||''}</i></button>`
  }).join('')
  el('equipment').innerHTML=`<div><h3>${esc(weapon)}${tune?' · '+esc(tune):''}</h3>
   <p>${mods.map(esc).join(' · ')}</p></div>
   <div>${links.map(([name,times,path])=>`<p><b>${esc(name)} × ${times}</b>${path?' → '+esc(path):''}</p>`).join('')}</div>`
  const highlights={sniper:0,engineer:22,titan:12,ghost:28,conduit:39,vanguard:4}
  inspect(highlights[role])
 }
 tabs.innerHTML=fleet.map(({name,role},i)=>`<button type="button" data-pilot="${i}"><img width="40" height="40" src="assets/catalog/h-${role}.png" alt="">${esc(name)}</button>`).join('')
 tabs.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b)pilot(+b.dataset.pilot)
 })
 grid.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b)inspect(+b.dataset.stop)
 })
 grid.addEventListener('keydown',e=>{
  const move={ArrowRight:1,ArrowLeft:-1,ArrowUp:-8,ArrowDown:8,Home:-position,End:39-position}
  if(!Object.hasOwn(move,e.key))return
  e.preventDefault()
  inspect(Math.max(0,Math.min(39,position+move[e.key])),true)
 })
 pilot(fleet.findIndex(r=>r.role==='engineer'))
 if(last){
  el('thirdTrip').innerHTML=`<article><span class="over">ЛАБ-3 · ${esc(last.pilot)} · Retina</span><h3>Высокое качество до ядра</h3>
    <p>С прицеливанием мышью. Через 40 отсеков и пять стражей за ${Math.floor(last.sec/60)} мин ${last.sec%60} с. Попаданий ${num(last.hits)} на ${num(last.shots)} атак, точных перезарядок ${num(last.quick)}. Изменение размера отрисовки внутри комнаты зафиксировано в ${num(last.buffers)} из 40 отсеков.</p></article>`
 }
 if(relief?.length){
  el('relief').innerHTML=`<h3>Четыре рейса с протоколами</h3>
   <p>Перед каждым стартом загружена копия профиля после шести побед выше. В первом секторе, финальном бою и во всех меню бот использовал клавиатуру и мышь. Отсеки с 9-го по 39-й он прошёл ускоренно через симуляцию. Выберите костюм, чтобы сверить цель и срабатывания стиля.</p>
   <div id="lineup" role="group" aria-label="Смешанные прогоны с протоколами">${relief.map(t=>`<button data-relief="${esc(t.id)}">${esc(t.name)}</button>`).join('')}</div>
   <div id="tagline" aria-live="polite"></div>`
  function select(id){
   const t=relief.find(x=>x.id===id)
   for(const b of el('lineup').children)b.setAttribute('aria-pressed',String(b.dataset.relief===id))
   const text=t.trials.length?t.trials.join(' · '):'Все стражи в обычном режиме'
   const metric=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`
   el('tagline').innerHTML=`<div><span class="over">${esc(t.seed)} · Ступень ${t.level}</span>
    <h3>${esc(t.name)} · ${esc(t.style)}</h3>
    <p>${esc(t.weapon)} · ${esc(t.rule)}</p>
    <p>Контракт «${esc(t.duty)}» ${t.won?'выполнен':'не выполнен'} (${t.progress} / ${t.target}).</p>
    <p class="fine">${esc(text)}</p></div><dl>
     ${metric('Время теста',Math.floor(t.seconds/60)+' мин '+t.seconds%60+' с')}
     ${metric('Активаций стиля',num(t.count))}
     ${metric('Целей упущено',t.fails)}
     ${metric('Тайных комнат',t.found+' / 5')}
     ${metric('Опросов при вводе',num(t.decisions))}</dl>`
  }
  el('lineup').addEventListener('click',e=>{if(e.target.dataset.relief)select(e.target.dataset.relief)})
  select('engineer')
 }
})()
