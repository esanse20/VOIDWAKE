'use strict'
;(()=>{
const b=window.BOOK,$=q=>document.querySelector(q),area=$('#pages'),viewer=$('#viewer')
const $all=(q,scope=document)=>[...scope.querySelectorAll(q)]
const tabs={training:'Обучение',station:'Маршруты',jobs:'Задания',suits:'Костюмы',pairs:'Связи',threats:'Угрозы',abyss:'Бездна',help:'Памятка',photos:'Галерея'}
const photo=id=>b.frames.find(f=>f.id===id)
const two=n=>String(n).padStart(2,'0'),hue=i=>'#'+b.sectors[i][2].toString(16).padStart(6,'0')
const tab=()=>Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):'station'
const embedded=window.parent!==window&&new URLSearchParams(location.search).has('embedded')
const local=location.protocol==='file:'
const state={tab:tab(),i:0,strategy:'safe',phase:'after',task:'grid',hard:false,suit:'vanguard',style:'runner',weapon:'blade',pair:'snare',fork:'pulse',enemy:'escort',rules:['shift'],duty:'master',section:'start',unit:0,wing:0,study:0,edition:'7.0',set:'Все',pic:0,group:[]}
const sel=(kind,key,name,on=false,cls='')=>`<button data-k="${kind}" data-v="${key}" class="${cls}" aria-pressed="${!!on}">${name}</button>`
const jump=(id,text=tabs[id])=>sel('tab',id,text+' <span>→</span>',false,'lineButton')
const pick=(a,k,val,prefix='')=>Object.entries(a).map(([id,e])=>sel(k,id,prefix+(e.name||e[0]||id),val===id)).join('')
const tag=(a,c='')=>`<span class="over ${c}">${a}</span>`
const n=(x,label,cls='')=>`<div class="num ${cls}">${tag(label)}<strong>${x}</strong></div>`
const intro=(title,hint,sub='Тёмная материя',extra='')=>`<div class="intro"><div>${tag(sub)}<h1>${title}</h1><p>${hint}</p></div>${extra}</div>`
const callout=(title,body)=>`<div class="call"><b>${title}</b><p>${body}</p></div>`
function shot(id,mode='',label=''){
 const f=photo(id)
 return `<button data-k="pic" data-v="${id}" class="still ${mode}" aria-label="Увеличить кадр «${f.title}»"><img ${mode==='tile'?'loading="lazy"':''} src="plates/${mode==='tile'?'small/':''}${id}.${f.ext||'webp'}" alt="${f.title}"><span class="zoom" aria-hidden="true">⌝</span><span class="legend">${f.edition||"5.0"} · ${label||f.title}</span></button>`
}
function symbol(id){
 const v=b.catalog[id],i=v.icon,j=i-50,formula=j>=0?[j%4*100/3,Math.floor(j/4)*100/3]:[i%5*25,Math.floor(i/5)*100/9]
 if(v.what==='m'&&i>=66)return `<i class="art" style="background-image:url('../assets/matter9.png');background-size:800% 500%;background-position:${(i-66)%8*100/7}% ${Math.floor((i-66)/8)*25}%" aria-hidden="true"></i>`
 return v.what==='m'?`<i class="art ${j>=0?'new':''}" style="background-position:${formula[0]}% ${formula[1]}%" aria-hidden="true"></i>`:`<img class="gear ${v.what}" src="../assets/catalog/${v.what}-${id}.png" alt="">`
}
const keys=(...a)=>a.map(k=>`<kbd>${k}</kbd>`).join(' ')
const stamp=x=>(x>0?'+':x<0?'−':'')+Math.abs(x)+'%'
const time=t=>two(Math.floor(t/60))+' мин '+two(t%60)+' с'
const approachNames={safe:'Защита',bold:'Прорыв',shortcut:'Исследование'}
function monitor(v){
 return `<div class="lcd">${n(b.gridNames[v.grid+2],'Сеть',v.grid<0?'hi':'')}${n(b.sporeNames[v.spores],'Споры',v.spores>=2?'hi':'')}${n(b.shelters[v.shelter+1],'Убежище')}${n(v.cells+' / 5','Ячейки')}${n(v.keys+' / 3','Ключи')}${n(stamp(v.tax),'К ценам',v.tax>0?'hi':'')}</div>`
}
function pathMark(strategy){
 const paths=[['safe','#7de6d1',28],['bold','#ffaf75',69],['shortcut','#c8b3fc',110]]
 const draw=([id,color,y])=>{
  const active=strategy===id
  return `<g stroke="${color}" opacity="${active?1:.54}" fill="none"><path d="M24 69 H51 C85 69 84 ${y} 115 ${y} H151 C182 ${y} 175 69 211 69 H247" stroke-width="${active?2.2:1.3}" stroke-dasharray="${active?'none':'4 5'}"/><circle cx="132" cy="${y}" r="${active?15:10}" fill="#071a23" stroke-width="2"/><path d="M132 ${y-6} l6 6 -6 6 -6 -6Z" fill="${active?color:'#071a23'}"/></g>`
 }
 return `<svg class="branches" viewBox="0 0 270 138" aria-hidden="true"><circle cx="132" cy="69" r="64" stroke="#afd7d9" stroke-opacity=".27" stroke-dasharray="2 5" fill="none"/>${paths.filter(x=>x[0]!==strategy).map(draw).join('')}${draw(paths.find(x=>x[0]===strategy))}<g stroke="#c6efea" fill="#113442" stroke-width="1.8"><circle cx="24" cy="69" r="6"/><path d="M247 60l9 9 -9 9 -9-9Z"/></g></svg>`
}
function station(){
 const {i,strategy,phase}=state,s=b.sectors[i],fork=b.forks[i],policy=b.routes.find(t=>t.policy===strategy),q=policy.track[i],m=policy.metrics
 const nav=b.sectors.map(([title],j)=>sel('sector',j,`<em>${two(j+1)}</em> ${title}`,j===i)).join('')
 const paths=b.routes.map(t=>{
  const r=t.track[i],p=t.policy
  return sel('route',p,`<span>${tag(approachNames[p])}<strong>${r.name}</strong></span><i>${p===strategy?'●':'○'}</i><span class="out">${fork[r.branch][3]}</span>`,p===strategy,'decision '+p)
 }).join('')
 const stages={enter:'У входа',before:'До развилки',after:'После',exit:'У выхода'}
 const row=q.route.map((x,j)=>`<li class="${j===4?'hot':''}"><span>${two(j+1)}${x.risk?' • риск':''}</span>${x.name}</li>`).join('')
 const proof=[...new Set(q.route.slice(5).map(v=>v.reason).filter(Boolean))]
 const meta=`<div class="tagline">${tag('Код экспедиции')}<b>${policy.seed}</b><span>Авангард · Полюс · 0</span></div>`
 return intro('Три пути через Эос','Сравните три пройденных рейса на одном коде. Меняйте сектор и тактику, затем проверьте сеть до и после развилки.','Журнал испытаний &nbsp; / &nbsp; 01',meta)+
 `<div class="sectors choice">${nav}</div>
 <section class="atlas"><div class="plot">
  <div class="orbit" style="--art:url('../assets/art/orbit${i}.webp')">${tag('Сектор '+two(i+1)+' &nbsp; / &nbsp; отсек 05')}<h2>${fork.name}</h2><p>${fork.detail}</p>${pathMark(strategy)}</div>
  <div class="decisions">${paths}</div>
 </div>
 <div class="console"><div class="between"><div>${tag('Пример рейса 8.0')}<h2>${q.name}</h2></div>${tag(approachNames[strategy],'accent')}</div>
  <div class="choice segments">${Object.entries(stages).map(([id,name])=>sel('phase',id,name,id===phase)).join('')}</div>
  ${monitor(q[phase])}
  <p class="fine">Поправка станции к ценам до округления. Дефицит сети даёт +12%, запас даёт −10%. От двух делений спор прибавляется ещё 8%.</p>
  ${callout('Дальше открылись '+q.following.map(x=>'«'+x+'»').join(', '),proof[0]||'После обеих комнат остаётся выход к стражу.')}
 </div></section>
 <div class="trail"><div class="between">${tag('Путь по сектору · '+s[0])}<small>Станция на выходе &nbsp; ${stamp(q.exit.tax)} к ценам</small></div><ol>${row}</ol></div>
 <div class="rundown">${n('40 / 40','Отсеки')}${n(time(m.time),'Время в сценах')}${n(m.kills,'Враги')}${n(m.risk,'Усиления')}${n(m.depot,'Тайные комнаты')}${n(m.data,'Данные')}${n(m.credits,'Остаток, кр.')}</div>
 <p class="fine" data-route-note>${strategy==='shortcut'
  ?`Найдено секретов — ${m.secrets}. Несколько находок могут вести в одну тайную комнату. Пилот прошёл по обходному пути в ${m.shortcuts} секторах.`
  :strategy==='bold'
  ?`Здесь пилот не отправлял телеметрию. Если отправить пакет перед последним стражем, можно вложить избыток кредитов и деталей в резервный архив.`
  :`Пилот направлял кредиты на питание станции и перед боем со стражем старался взять укрытие. Потрачено за рейс — ${m.spent} кр.`}
  Это примеры из 8.0. На итог влияют решения во всех пяти секторах, снаряжение и расходы.</p>
 <div class="links">${jump('jobs','Как решить задачи')}${sel('learn','cache','Как открыть тайник →',false,'lineButton')}${sel('pic','log','Открыть журнал на снимке',false,'lineButton')}</div>`
}
function jobs(){
 const {task,hard}=state,t=b.missions[task]
 const lesson={
  grid:['Развилка под током','Если сеть в минусе, подача в линию может снять наценку. Если цель — обход, сравните с ценностью ячейки.','survey'],
  seal:['Успеть между выбросами','При слабом щите дождитесь остывания. У каждого клапана есть свой цикл. За закрытым шлюзом изменится обстановка.','seal'],
  evac:['От причала к приёмнику','Сначала проложите путь к шлюзу по схеме. Не оставляйте под огнём капсулу, за которой уже идёте.','tow'],
  echoes:['Проверка сигнала','Запомните последовательность на источнике, затем сверяйте знаки с картой. После одной ошибки ещё можно исправиться.','fail']
 }[task]
 return intro('Работа в отсеке','Время, маршрут и состояние станции так же важны, как урон. Посмотрите, как меняется цель при включении протокола.','Задачи смены &nbsp; / &nbsp; 02',sel('difficulty','toggle','Обратная смена &nbsp; '+(hard?'вкл.':'выкл.'),hard,'switch'))+
 `<div class="choice wide">${pick(b.missions,'task',task)}</div>
 <section class="spread">${shot(task,'scene','Показать полностью · '+t.name)}
 <article class="console">${tag(hard?'Бездна · Обратная смена':'Штатное задание')}<h2>${t.order}</h2><p>${t.hint}</p>
 ${hard?callout('Дополнительное условие',t.shift):''}
 <div class="result"><p>${t.reward}</p><p>${t.failure}</p></div>
 <p>${lesson[1]}</p>${sel('pic',lesson[2],lesson[0]+' →',false,'lineButton')}
 </article></section>
 <section class="strip">${tag('После неудачи')}<p>Если пилот выжил, можно продолжить путь без награды за сорванную задачу. Проверьте журнал и подойдите к шлюзу следующего узла.</p>${sel('pic','failure','Пример провала',false,'lineButton')}</section>`
}
const pairsToTry={vanguard:'snare',sniper:'trace',titan:'harbor',ghost:'back',engineer:'lock',conduit:'storm',cryo:'snare',marrow:'cloud',diver:'guard',beacon:'fuse'}
const hints={
 cryo:'Поставьте область холода перед узким проходом. Накопите кристаллы попаданиями, затем запустите «Наст».',
 marrow:'Подойдите на дистанцию удара с запасом почек. «Линька» продлит охоту и позволит вернуть щит в гуще боя.',
 diver:'Копите напор движением. В коридоре поможет рывок. Перед плотным залпом направьте «Продувку» по линии огня.',
 beacon:'Поставьте метки до «Наводки». Против одной цели без «Соло» дождитесь слова «Возврат» у портрета. Переборка перекроет путь импульсу.',
 vanguard:'Играйте короткими сериями у края толпы. Уходите вбок сразу после удара, если на полу появилась угроза.',
 sniper:'Стреляйте на ходу. Поперечный шаг уводит от залпа, длинная палуба позволяет прострелить весь строй «Просветом».',
 titan:'Выберите направление до включения защиты. Используйте её окно для передачи заряда или для отхода от пробитого щита.',
 ghost:'Оставляйте место за спиной врага. Точный рывок ценнее раннего, особенно у стража.',
 engineer:'Поставьте прибор до начала удержания точки. При сопровождении попробуйте мобильную замену турели.',
 conduit:'Поставьте линзу между источником огня и точкой задачи. Во время резонанса особенно важно не подставлять корпус.'
}
function suits(){
 const {suit,style,weapon}=state,r=b.roles.find(v=>v.id===suit),w=b.weapons.find(v=>v.id===weapon),q=b.styles.find(v=>v.id===style)
 const tune=b.changes.find(t=>t.guns.includes(weapon)),spec=b.signature[suit],link=b.circuits.find(x=>x.id===pairsToTry[suit])
 const field=b.doctrine[weapon],position=b.deployment[suit]
 const row=b.roles.map(v=>sel('suit',v.id,symbol(v.id)+v.name,v.id===suit,'person')).join('')
 const paths=b.styles.filter(v=>v.role===suit).map(v=>sel('style',v.id,tag(v.short)+'<b>'+v.name+'</b>',v.id===style,'spec')).join('')
 const portrait='<img class="pilot6" src="../pilots6/plates/6-'+suit+'-cast.webp" alt="'+r.name+' · '+r.skill+'">'
 return intro('Десять костюмов','У каждого костюма два стиля. Перед стартом выберите подходящий в разделе «Стиль и контракт». Базовый вариант остаётся доступен.','Техника пилота &nbsp; / &nbsp; 03')+
 `<div class="choice profiles">${row}</div>
 <div class="spread">
 <article class="console">${tag('Костюм · '+r.name)}<h2>${q.name}</h2><div class="choice special">${paths}</div><p>${q.desc}</p>
 <div class="action"><kbd>Q</kbd><p><b>${r.skill}</b> · ${q.q}</p></div>
 <div class="action"><kbd>R</kbd><p><b>${spec[0]}</b> · ${spec[1]}</p></div>
 ${sel('pic','move-'+style,'Показать приём «'+q.name+'» ↗',false,'lineButton')}
 ${sel('try',link.id,'Посмотреть связь «'+link.name+'» →',false,'lineButton')}</article>
 <div>${embedded?portrait:'<a href="../pilots6/index.html#'+suit+'" title="Атлас пилотов 6.0">'+portrait+'</a>'}<p class="fine">${hints[suit]}</p>${callout('Где держаться',position[0])}${callout('Слабое место',position[1])}</div>
 </div>
 <div class="separate between"><div>${tag('Снабжение · Базовая цена 212 кр. и 2 детали')}<h2>Настройка оружия</h2></div>${tag('Действует в этом рейсе')}</div>
 <div class="choice weapons">${b.weapons.map(x=>sel('weapon',x.id,symbol(x.id)+'<span>'+x.name+'</span>',x.id===weapon)).join('')}</div>
 <div class="split"><article>${tag(b.primaries[w.id])}<h3>${w.name}</h3><p>${w.desc}</p></article><article>${tag('Настройка')}<h3>${tune.name}</h3><p>${tune.desc}</p></article></div>
 <div class="console field7">
 <div class="between"><h2>${field.job}</h2>${tag('Удобная дистанция · '+field.reach+' м')}</div>
 <div class="moves7">${[field.crowd,field.duel,field.cabin].map((x,i)=>callout(['Против группы','В дуэли','У переборки'][i],x)).join('')}</div>
 </div>
 <div class="split">${field.paths.map(p=>`<article>${tag('Пример сборки')}<h3>${p.title}</h3>
 ${p.ids.map(id=>`<span class="piece7">${symbol(id)} ${b.catalog[id].name}</span>`).join(' ')}
 <p>${p.move}</p>${sel('try',p.link,'Открыть связь «'+b.circuits.find(x=>x.id===p.link).name+'» →',false,'lineButton')}</article>`).join('')}</div>`
}
const suitsLabel={h:'Костюм',m:'Модуль',w:'Оружие'}
const component=ids=>`<div class="components">${ids.map(id=>`<div>${symbol(id)}<div>${tag(suitsLabel[b.catalog[id].what])}<b>${b.catalog[id].name}</b></div></div>`).join('<em>или</em>')}</div>`
function pairs(){
 const {pair,fork}=state,c=b.circuits.find(q=>q.id===pair),up=b.variations[fork],darkRows=b.circuits.filter(x=>x.nine),newRows=b.circuits.filter(x=>x.seven),previous=b.circuits.slice(9).filter(x=>!x.seven&&!x.nine)
 const list=rows=>rows.map(v=>sel('pair',v.id,symbol(v.a[0])+'<span>'+v.name+'</span>',pair===v.id,'pair')).join('')
 const image='move-'+pair
 return intro('Связи и развитие','Установите хотя бы один компонент из каждой половины. Запасной предмет начнёт работать, когда вы перенесёте его на костюм.','Цех связей &nbsp; / &nbsp; 04')+
 `<section class="twoRail">
 <div class="directory">${tag('Тёмная материя · 9.0')}<div>${list(darkRows)}</div>${tag('Эхо · 7.0')}<div>${list(newRows)}</div>${tag('Экспедиция · 5.0')}<div>${list(previous)}</div>${tag('Базовые')}<div>${list(b.circuits.slice(0,9))}</div></div>
 <article class="console formula">
 <div class="between"><h2>${c.name}</h2>${tag(c.nine?'С версии 9.0':newRows.includes(c)?'С версии 7.0':'Связь')}</div>
 <p>${c.desc}</p>
 <div class="socket">${component(c.a)}<strong>+</strong>${component(c.b)}</div>
 <details><summary>Как действуют компоненты</summary>${c.a.concat(c.b).map(id=>'<p><b>'+b.catalog[id].name+'</b> · '+b.catalog[id].desc+'</p>').join('')}</details>
 <div class="development"><div>${tag('После '+b.threshold+' срабатываний')}<div class="choice segments">${pick(b.variations,'evolve',fork)}</div><p>${up[1]}</p>
 <p class="fine">В «Сборке» откройте «Связи». У каждой пары свой счётчик. Выбранная ветвь сохраняется до конца рейса.</p></div>${c.nine?'':shot(image,'scene','Показать приём')}</div>
 </article>
 </section>
 <div class="links">${sel('pic','cargo-links','Сравнение наград',false,'lineButton')}${sel('pic','weight','Как устроена выдача',false,'lineButton')}${sel('pic','overflow','Замена в резерве',false,'lineButton')}${sel('pic','cargo-freight','Цех связей',false,'lineButton')}</div>`
}
const gates={echo:'Сначала завершите поиск за мостом. В одном из трёх последних секторов подойдите к седьмой колонке с ключом архива. Проверьте дуэль на карте.',petals:'У Матери туманности во втором секторе. Нужны следы спор или пропуск из карантина. Выбор доступен перед входом.',horizon:'У последнего стража. Сеть должна быть выше нуля. Подойдут и другие решения, например настройка шва на развилке.'}
function vanguard(){
 const {wing,unit}=state,a=b.watches[wing],crew=a[unit],boss=b.captains[wing]
 const ids=crew?[...new Set(crew.roster)].slice(0,2):[boss.id]
 const face=id=>`<article class="contact7">${b.faces[id].icon||`<img src="../fauna6/plates/${id}-attack-6.webp" alt="">`}<div><h3>${b.faces[id].name}</h3><p>${b.faces[id].desc}</p></div></article>`
 const example='watch-'+wing,exampleShown=crew&&photo(example)?.title===crew.name+' · '+b.sectors[wing][0]
 const group=crew?(crew.split?'Две позиции · волна может разделиться':'Ядро группы'):'Обычный страж'
 return `<div class="choice sectors" aria-label="Сектор боя">${b.sectors.map(([title],i)=>sel('wing',i,'<em>'+two(i+1)+'</em> '+title,i===wing)).join('')}</div>
 <div class="choice wide variants7">${a.map((v,i)=>sel('unit',i,v.name,i===unit)).join('')}${sel('unit',a.length,'Страж',unit===a.length)}</div>
 <div class="console field7">
 ${tag(group)}<h2>${crew?crew.call:boss.plan[0]}</h2>
 ${crew?'':`<p>${boss.phases.join(' &nbsp; → &nbsp; ')}</p>`}
 <div class="mates7">${ids.map(face).join('')}</div>
 ${crew?`<h3>Новые угрозы сектора</h3><div class="mates7">${b.contacts[wing].map(face).join('')}</div>`:''}
 ${crew?`<p class="fine">Состав меняют волна, задача и заражение. На открытом месте дозор замечает вас быстрее. За укрытием есть время перехватить разведчика до подхода поддержки.</p>`:callout('Как открыть защиту',boss.plan[1]+'. Избегайте урона до конца приёма. После удачного ответа у вас 1,82 с на удар по уязвимому стражу.')}
 ${exampleShown?sel('pic',example,'Посмотреть этот отряд в бою ↗',false,'lineButton'):''}
 ${crew?'':`<div class="links">${sel('pic','danger-'+wing,'Показать атаку ↗',false,'lineButton')}${sel('pic','answer-'+wing,'Ответный удар ↗',false,'lineButton')}</div>`}
 </div>`
}
function threats(){
 const id=state.enemy,guardian=b.trials[id],v=guardian||b.formations[id]||b.mutations[id]
 const nav=[['Отряды',b.formations],['Мутации',b.mutations],['Испытания',b.trials]].map(([label,rows])=>`<div>${tag(label)}<div class="choice">${pick(rows,'enemy',id)}</div></div>`).join('')
 return intro('Как читать угрозу','Выберите сектор и разберите встречу. Ниже можно узнать, что меняют особые отряды и когда доступны испытания стражей.','Распознавание &nbsp; / &nbsp; 05')+
 vanguard()+`<h2 class="separate">Особые условия</h2><section class="split threats"><div class="vertical">${nav}</div>
 <article class="console"><div class="between"><h2>${v.name}</h2>${tag(guardian?'Испытание':b.formations[id]?'Отряд':'Мутация')}</div><p>${v.hint}</p>
 ${shot((guardian?'trial-':'foe-')+id,'scene',v.short)}
 ${guardian?callout('Как встретить',gates[id]):''}</article></section>
 <p class="fine">Испытания Матери и последнего стража дают за победу по 5 дополнительных данных и одной ячейке. У Часового своя цена и награда. Вход стоит один ключ, победа даёт 6 данных и «Право памяти».</p>`
}
function abyss(){
 const {rules,duty}=state,d=b.duties[duty],bonus=rules.reduce((total,x)=>total+b.protocols[x].cost,0)
 const card=(id,v)=>sel('rule',id,`${tag((rules.includes(id)?'Выбрано':'Включить')+' · +'+v.cost)}<strong>${v.name}</strong><p>${v.desc}</p>`,rules.includes(id),'rule')
 const line=(id,v)=>sel('duty',id,`<span>${v.name}</span><b>+${v.gain}</b>`,duty===id,'duty')
 return intro('Протоколы бездны','Откроются после первой победы. Сложите условия и выберите один контракт. Эти кнопки только показывают расчёт.','План после победы &nbsp; / &nbsp; 06',sel('pic','abyss','План Проводника →',false,'lineButton'))+
 `<div class="spread calc"><div><div class="rules">${Object.entries(b.protocols).map(([id,v])=>card(id,v)).join('')}</div>
 <h2>Контракт на рейс · данные</h2>
 <div class="duties">${Object.entries(b.duties).map(([id,v])=>line(id,v)).join('')}</div></div>
 <article class="console"><div class="between">${tag(rules.length?'Бездна · '+rules.length+' / 4':'Обычный рейс')}${sel('reset','','Сбросить',false,'lineButton')}</div>
 <div class="bonus" aria-live="polite">+${bonus+(d?.gain||0)}</div>${tag('Дополнительные данные')}
 <p>${bonus?('+'+bonus+' за победу по выбранным протоколам.'):'Протоколы выключены.'} ${d?'Ещё +'+d.gain+' за выполнение контракта.':'Цель не назначена.'}</p>
 ${callout(d?.name||'Свободный рейс',d?.desc||'Нажмите на контракт, чтобы включить его. Повторный клик снимает цель.')}
 ${d?'<p>+'+d.credits+' кредитов '+(d.requiresWin?'на следующий обычный старт. Испытание дня выплату не расходует.':'при подтверждении цели в этом рейсе.')+'</p>':''}
 <p class="fine">Данные за выполненный контракт поступят в профиль в конце рейса даже при поражении. Для «За порогом» нужна победа в Бездне.</p>
 ${rules.includes('shift')?sel('shiftTasks','','Посмотреть изменённые задания →',false,'lineButton'):jump('threats','Изучить угрозы')}
 </article></div>`
}
function academy(){
 const {study}=state,{nodes}=b.branches[study]
 const cost=n=>n.cost+(n.previous?cost(nodes.find(v=>v.id===n.previous)):0)
 return `<section class="console field7"><h2>Подготовка пилота</h2>
 <p>После рейса откройте «Открытия», чтобы увидеть начисленные данные. В «Развитии» выберите корневой узел. Все изученные корни действуют вместе. Из остальных узлов можно назначить один режим на весь рейс. В ежедневном испытании подготовка отключена.</p>
 <p class="fine">Стоимость пути указана для нового профиля. Платить повторно за общий корень двух веток не придётся. Между рейсами вложенные данные можно вернуть. Купленные костюмы останутся доступны.</p>
 <div class="choice wide variants7">${b.branches.map(({name},i)=>sel('study',i,name,i===study)).join('')}</div>
 <div class="grid7">${nodes.map(n=>`<div>${tag(n.level?'После «'+nodes.find(v=>v.id===n.previous).title+'»':'Постоянно')}<h3>${n.title} · ${n.cost}</h3><p>${n.desc}</p><small>Весь путь с нуля · ${cost(n)} ед. данных</small></div>`).join('')}</div>
 </section>`
}
const sections={start:'Первый рейс',hull:'Отсеки',cache:'Поиск тайника',sale:'Покупки',training:'Развитие',safe:'Перенос профиля'}
function help(){
 const i=state.section
 const data={
  start:[['Старт без покупок','Новый забег → Авангард → Полюс. Оставьте ступень 0, задайте код ПОЛЮС-19 и выберите «Разбег». Пройдите через «Резервную линию», «Тайник», снова линию и обменник. На пятой остановке проверьте, как «Тихий фильтр» повлияет на станцию.'],
  ['Клавиши по умолчанию',keys('W','A','S','D')+' ходьба. ЛКМ или '+keys('F')+' основная атака. ПКМ или '+keys('C')+' вторичная. '+keys('Пробел')+' рывок. '+keys('Q')+' навык. '+keys('R')+' резонанс. '+keys('X')+' перезарядка совместимого оружия. '+keys('E')+' взаимодействие. '+keys('M')+' схема отсека. '+keys('J')+' сборка. '+keys('Esc')+' пауза. Назначения можно поменять в настройках.'],
  ['Перед вылетом','Пять отдельных уроков в «Практике» не тратят ресурсы основного рейса. Начните с точного рывка. Попробуйте «Силок», а затем посетите учебное крыло с сейфом.']],
  hull:[['Проверьте маршрут','Светлая линия ведёт к следующему проходу в обход оборудования. Сиреневая указывает путь к вашей метке. Нажмите '+keys('M')+' и найдите цель. Подойдите к центру двери. Свободный шлюз откроется автоматически. Если ворота заблокированы, прочитайте условие у прохода.'],
  ['Войдите в соседний отсек','За переборкой бой приостанавливается. Когда вернётесь, встретите оставшихся врагов с прежним запасом здоровья. Выстрелы через гермодвери не проходят.'],
  ['Найдите обход','Для перехода между уровнями ищите пандус или лифт. У лифта нажмите '+keys('E')+'. Если цель требует зачистки, проверьте на схеме отсеки с оставшимися противниками.']],
  cache:[['Частота','После боя ищите реле или записи. Частоту с двумя цифрами можно найти в журнале. Покиньте отсек через шлюз, чтобы сохранить след.'],
  ['В другом отсеке','Найдите сейф и путь к мосту. Если реле далеко, проверьте цену обхода у сейфа. При подходящих условиях повторное нажатие E подтверждает трату. У Инженера есть способ потратить энергию устройства.'],
  ['Следы в боковых проходах','Найдите запись или аптечку и прочтите подсказку. В следующем отсеке ищите пару медных полос или надломленный крест у двери. Встаньте на соответствующий знак в тупике. Шаги продублированы в журнале.'],
  ['Две пластины, одно решение','За записью смены пройдите по двум знакам в отмеченном порядке. На выбор два пульта. Отправляйтесь к обратному лифту. При выходе зачислят добычу, добавят ключ и откроют бесплатный обход на развилках.']],
  sale:[['Не хватает половины пары','На карте откройте «Сборка» → «Связи». Установите один компонент и отметьте нужную схему. У обменника проверьте полку до оформления особого заказа.'],
  ['Покупка с последствиями','Если не хватает места, сравните находку с запасными предметами. Двенадцать мест костюма и шесть резервных доступны в новых рейсах. При заполнении выберите вещь для разборки до оплаты. Отказ не расходует ресурсы.'],
  ['Доставка','С пятого узла в каждом секторе можно заказать один недостающий модуль с карты. Понадобятся 8 деталей и ещё 76 кредитов сверх цены заказа в цехе. Проверьте резерв, если все гнёзда заняты.'],
  ['Когда на ремонт не хватает','При здоровье ниже 33% и нехватке средств на оба ремонта загляните в снабжение. Раз в сектор можно восстановить до 24 здоровья аварийной заплатой.'],
  ['У самого стража','При первом пробитии щита укрытие перехватит три снаряда и вернёт 18 щита. Прорыв даст полный резонанс на старте и ещё двух врагов. Совместить их нельзя.'],
  ['Резервный архив','Перед последним стражем отправьте пакет телеметрии. Оставшиеся детали и кредиты можно передать в архив один раз. За 200 кредитов и деталь получите 1 ед. данных, всего до 6. Прогресс сохранится и в случае поражения.']],
  safe:[['В прежней версии','Откройте настройки, выберите «Экспорт» и сохраните JSON. Оставьте исходный файл у себя. Профили 9.0 и 9.1 хранятся отдельно.'],
  ['В VOIDWAKE 9.1','Сначала экспортируйте текущий профиль 9.1, если уже играли. В настройках выберите «Импорт», укажите старый файл и изучите сводку. Подтверждение заменит текущий профиль целиком.'],
  ['Формат профиля 5','Профили 6.0, 7.0, 8.0 и 9.0 переносятся вместе с текущей экспедицией. Маршруты из 9.0 сохранят планировки и состав снаряжения. Для 5.0 действует перенос истории, данных и открытий. Закончите такой рейс в 5.0.']]
 }
 const example={hull:['pilot-hatch','pilot-deck'],start:['pilot-crew','pilot-gift'],cache:['pads','cache'],sale:['cargo-freight','cargo-archive'],safe:['pilot-payout','pilot-history']}
 return intro('Памятка пилота','Быстрые ответы для старта, поиска, снабжения и переноса сохранения.','Сменный лист &nbsp; / &nbsp; 07')+
 `<div class="choice wide">${Object.entries(sections).map(([v,name])=>sel('help',v,name,i===v)).join('')}</div>
 ${i==='training'?academy():`<div class="help"><article>${data[i].map(([t,p],j)=>`<div><em>${two(j+1)}</em><div><h2>${t}</h2><p>${p}</p></div></div>`).join('')}</article>
 <div>${example[i].map(id=>shot(id,'scene')).join('')}</div></div>${i==='cache'?`<div class="links">${sel('pic','mark-medic','Белый крест у двери ↗',false,'lineButton')}${sel('pic','mark-coil','Медные полосы ↗',false,'lineButton')}</div>`:i==='sale'?sel('learn','training','Развитие пилота →',false,'lineButton'):''}`}`
}
const edition=f=>f.edition||'5.0'
const album=()=>b.frames.filter(f=>edition(f)===state.edition)
const filter=()=>album().filter(f=>state.set==='Все'||f.group===state.set)
function photos(){
 const groups=['Все',...new Set(album().map(f=>f.group))]
 const resources=embedded?'':`<div class="links"><a href="../report.html">Сравнение 8.0 и 9.0 ↗</a><a href="../pilots6/index.html">Пилоты 6.0 ↗</a><a href="../fauna6/index.html">Организмы 6.0 ↗</a><a href="../gallery/index.html">Галерея 4.0 ↗</a>${local?'':'<a href="../studio/">Студия моделей ↗</a>'}</div>`
 return intro('Станция в кадре','Снимки игры в Chrome. Стрелками можно пролистать выбранный раздел. На снимках из архива 5.0 встречаются старые панели и планировки. В учебных сценах использованы подготовленные ситуации с управляемым временем.','Снимки &nbsp; / &nbsp; '+state.edition,resources)+
 `<div class="choice groups">${['7.0','5.0'].map(n=>sel('edition',n,(n==='7.0'?'Эхо · 7.0':'Архив · 5.0')+' &nbsp; / &nbsp; '+b.frames.filter(f=>edition(f)===n).length,n===state.edition)).join('')}</div>
 <div class="choice groups">${groups.map(g=>sel('group',g,g,g===state.set)).join('')}</div>
 <div class="contact">${filter().map(f=>shot(f.id,'tile')).join('')}</div>`
}
let trainingView={}
try{if(!local&&!embedded)trainingView=JSON.parse(localStorage.getItem('voidwake.rift.3d.v9'))||{}}catch{}
addEventListener('message',e=>{
 if(!embedded||e.origin!==location.origin||e.source!==parent||!e.data?.lessonProfile)return
 trainingView={lessons8:{seen:e.data.lessons},settings:e.data.settings,unread:e.data.unread}
 if(trainingView.unread)document.querySelector('[data-v="training"]')?.setAttribute('data-new','')
 if(state.tab==='training')render()
})
function training(){
 const {cards,cardView}=ProtocolLessons
 const visited=(trainingView.lessons8?.seen||[]).filter(k=>Object.hasOwn(cards,k))
 const lesson=visited.includes(state.card)?state.card:visited.at(-1)
 return intro('Обучение',visited.length?'Выберите карточку, чтобы посмотреть её ещё раз.':'Здесь появятся карточки после встречи с объектом. Откройте справочник из меню игры на своём профиле.')+
  (lesson?'<div class="teachGrid"><aside>'+visited.slice().reverse().map(k=>sel('card',k,cards[k][0],lesson===k)).join('')+'</aside><div class="teach">'+cardView(lesson,trainingView.settings)+'</div></div>':'')
}
const renderers={training,station,jobs,suits,pairs,threats,abyss,help,photos}
function render(change=false,key=''){
 const index={training:0,station:state.i,jobs:1,suits:2,pairs:3,threats:state.wing,abyss:4,help:0,photos:2}[state.tab]
 document.documentElement.style.setProperty('--glow',hue(index))
 $('#space').style.backgroundImage='url("../assets/art/orbit'+index+'.webp")'
 document.title=tabs[state.tab]+' · Справочник пилота · VOIDWAKE 9.1'
 $('#nav').innerHTML=Object.entries(tabs).map(([v,label])=>sel('tab',v,label,state.tab===v)).join('')
 area.innerHTML=renderers[state.tab]()
 if(embedded&&trainingView.unread){
  if(state.tab==='training'){
   parent.postMessage('read-lessons',location.origin)
   trainingView.unread=0
  }else document.querySelector('[data-v="training"]')?.setAttribute('data-new','')
 }
 if(change)window.scrollTo(0,0)
 if(key){
  const button=$all('button[data-k]').find(v=>v.dataset.k+'|'+(v.dataset.v||'')===key)
  button?.focus({preventScroll:true})
 }
}
function go(name){
 if(!Object.hasOwn(tabs,name))return
 state.tab=name
 if(!embedded)history.replaceState(null,'','#'+name)
 render(true,'tab|'+name)
}
function show(index){
 const {group}=state
 state.pic=(index+group.length)%group.length
 const f=group[state.pic]
 $('#photoNo').textContent=two(state.pic+1)+' / '+two(group.length)
 $('#photoTag').textContent=(f.edition||'Архив 5.0')+' · '+f.kind
 $('#photo').src='plates/'+f.id+'.'+(f.ext||'webp')
 $('#photo').alt=f.title
 $('#pictureTitle').textContent=f.title
 $('#caption').textContent=f.caption
 if(!viewer.open)viewer.showModal()
}
function close(){if(embedded)parent.postMessage('close-void-guide',location.origin)}
const mappings={sector:'i',route:'strategy',phase:'phase',task:'task',style:'style',weapon:'weapon',pair:'pair',evolve:'fork',enemy:'enemy',help:'section',group:'set'}
const click=(k,v)=>{
 if(Object.hasOwn(mappings,k))state[mappings[k]]=k==='sector'?+v:v
 else switch(k){
 case 'wing':state.wing=+v;state.unit=0;break
 case 'unit':state.unit=+v;break
 case 'study':state.study=+v;break
 case 'edition':state.edition=v;state.set='Все';break
 case 'card':state.card=v;break
 case 'suit':state.suit=v;state.style=b.styles.find(x=>x.role===v).id;state.weapon=b.roles.find(x=>x.id===v).weapon;break
 case 'try':state.pair=v;return go('pairs')
 case 'learn':if(Object.hasOwn(sections,v)){state.section=v;return go('help')}return
 case 'tab':return go(v)
 case 'reset':state.rules=[];state.duty='';break
 case 'difficulty':state.hard=!state.hard;break
 case 'shiftTasks':state.hard=true;return go('jobs')
 case 'rule':state.rules=state.rules.includes(v)?state.rules.filter(x=>x!==v):[...state.rules,v]
  if(!state.rules.length&&state.duty==='abyss')state.duty=''
  break
 case 'duty':state.duty=v===state.duty?'':v
  if(state.duty==='abyss'&&!state.rules.length)state.rules=['outage']
  break
 case 'pic':state.group=state.tab==='photos'?filter():b.frames.filter(x=>photo(v).group===x.group&&edition(x)===edition(photo(v)))
  return show(state.group.findIndex(x=>x.id===v))
 case 'dismiss':return viewer.close()
 case 'prev':return show(state.pic-1)
 case 'next':return show(state.pic+1)
 case 'close':return close()
 case 'top':return window.scrollTo(0,0)
 default:return
 }
 render(false,k+'|'+v)
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-k]')
 if(button)click(button.dataset.k,button.dataset.v)
})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(viewer.open){
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(state.pic+(e.key==='ArrowRight'?1:-1))}
  if(e.key==='Escape'){e.preventDefault();viewer.close()}
 }else if(e.key==='Escape'&&embedded){e.preventDefault();close()}
})
addEventListener('hashchange',()=>{state.tab=tab();render(true)})
$('#exit').innerHTML=embedded?'<button data-k="close" class="exit">В игру &nbsp; ×</button>':local?'<span class="local">Запуск игры · Играть.command</span>':'<a class="exit" href="../">В игру →</a>'
render()
})()
