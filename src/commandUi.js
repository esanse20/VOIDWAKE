import {initialStats} from './academy.js'
import {roster,advantages,poses} from '../data/suits.js'
import {skillText,getStyle} from '../data/styles.js'
import {readySign} from './briefing.js'
import {transferCost} from './rescue.js'
import {paintLink} from './coatingUi.js'
import {roles,weapons,by} from '../data/gear.js'
import {bosses} from '../data/beasts.js'
import {sectors,levels,missions,types} from '../data/world.js'
import {signature} from '../data/circuits.js'
import {techniques,feats} from '../data/perks.js'
import {ico,roleIcon} from './icons.js'
import {clean,num,clock,btn,primary,link,head,labCost,quality,section,foot,stat,dot,helmet,artGun} from './components.js'
import {chartCode,keyText,reloadCode} from './controls.js'
export const keysNames={up:'Вперёд',left:'Влево',down:'Назад',right:'Вправо',dash:'Уклонение',fire:'Атака',alt:'Вторичная',skill:'Навык',use:'Действие',res:'Резонанс',journal:'Инвентарь',survey:'Карта палуб',reload:'Перезарядка'}
const code=(a,k)=>clean(keyText(k==='survey'?chartCode(a):k==='reload'?reloadCode(a):a.keys[k]))
export function home({v,muted,conflict}){
 const r=v.run
 const nav=(action,label,glyph,accent=false,hint='')=>btn(action,
 '<i class="navStamp9" aria-hidden="true">'+ico(glyph,25)+'</i><span class="navText9">'+label+'</span><i class="navTrail9" aria-hidden="true"></i>',accent?'primary'+(hint?' beacon':''):'',false,hint)
 const actions=(r?nav('resume','Продолжить <span>'+sectors[r.sector][0]+' · '+num(r.cleared)+' / 40</span>','route',true,'Продолжить · '+sectors[r.sector][0]):'')+
 nav('new','Новый забег','launch9',!r)+nav('hangar','Ангар','hangar')+nav('academy','Развитие','growth9')+
 nav('fieldbook','Справочник','archive')+nav('settings','Настройки','adjust9')
 return `<div class="homeTop"><div class="index"><img src="assets/sigil.svg" alt=""> ЭОС <i></i> Станция 07</div><div class="row">${btn('mute',ico(muted?'mute':'sound'),'square',false,muted?'Включить звук':'Выключить звук')}${btn('full',ico('full'),'square',false,'На весь экран')}</div></div>
 <div class="homeBody ${r?'continued':''}"><h1 class="brand"><img alt="VOIDWAKE" src="assets/wordmark.svg"></h1><div class="sub">Тёмная материя</div>
 <nav aria-label="Главное меню">${actions}</nav></div>
 <div class="homeFoot"><span class="onDisk"><i></i>${r?'Рейс сохранён':'Станция на связи'}</span><span class="inMemory" role="status">${conflict?'Конфликт вкладок':'Только в памяти'} · экспорт в настройках</span>
 <div class="minor8">${link('practice','grid','Практика')}${link('scout','orbit','Разведка')}${link('codex','archive','Кодекс')}${link('history','flightLog','История')}</div><span>VOIDWAKE &nbsp; / &nbsp; 9.1</span></div>`
}
export function hangar({v,c,page}){
 const h=page==='hangar',lab=page==='lab',r=by(roles,c.role),w=by(weapons,c.weapon),has=v.roles.includes(r.id)||lab
 const recruit=page==='new'&&!v.total&&!c.daily&&v.settings.tutorial
 const play={vanguard:'Ближний бой',sniper:'Дальний бой',cryo:'Контроль'}
 const status=lab?'Полигон без сохранения':h?'Ангар':'Подготовка к спуску'
 const list=roster(v,lab),owned=lab?list.length:list.filter(x=>v.roles.includes(x.id)).length
 const {hp,shield,speed}=initialStats(v,c,r,lab),[plus,minus]=advantages[r.id]
 const top=head('Костюм &nbsp; / &nbsp; '+num(list.indexOf(r)+1),status,(!lab&&!h?readySign(v,c):'')+(lab?'':paintLink(v))+dot(ico('data',21)+v.data+' ед. данных'))
 const rail=`<div class="roleRail"><small>${lab?'Все костюмы':'Доступно'} <span>${num(owned)} / ${num(list.length)}</span></small>${list.map((o,i)=>{
   const locked=i>=owned,cost=labCost(o.id)
   const suffix=locked?`<span class="lockCost">${ico('lock',16)} ${cost}</span>`:o===r?ico('arrow',21):''
   const label=recruit&&play[o.id]&&!locked?o.name+'<i class="range7">'+play[o.id]+'</i>':o.name
   return (i===owned?'<small>Закрыто <span>Цена в данных</span></small>':'')+btn('role:'+o.id,helmet(o.id)+label+suffix,o===r?'pick':'')
 }).join('')}</div>`
 const details=`<div class="roleInfo"><small>Освоение <i class="levelDots l${r.level}"></i>${['','Легко','Средне','Сложно'][r.level]}</small><h2>${ico(roleIcon[r.id],39)}${r.name}</h2><p>${r.trait}</p>
 <div class="split"><small><kbd>${code(v.settings,'skill')}</kbd> ${r.skill}</small><p>${skillText(r,page==='new'&&!c.daily?c.specialty:'')}</p></div>
 <div class="split"><small><kbd>${code(v.settings,'res')}</kbd> ${signature[r.id][0]}</small><p>${signature[r.id][1]}</p></div>
 <details class="inspect8"><summary>Характеристики и тактика</summary>
 <div class="trade"><span>+ ${plus}</span><span>− ${minus}</span></div>
 <div class="stats">${stat(ico('plus',17)+'Здоровье',hp,180)}${stat(ico('shield',17)+'Щит',shield,48)}${stat(ico('dash',17)+'Скорость',speed,7.5)}</div>
 </details>
 ${!has?primary('unlock','Открыть за '+labCost(r.id)+' ед. данных',v.data<labCost(r.id)):''}</div>`
 const left=lab?btn('labItems','Модули • '+c.mods.length)+btn('boss','Страж • '+by(bosses,c.boss).name):h?btn('lab','Полигон')+btn('research','Чертежи')+btn('merits','Допуски'):
 `<label class="seed">Код маршрута <input maxlength="36" id="seed" placeholder="Случайный" value="${clean(c.seed)}"></label>${btn('daily',c.daily?'Сегодня ✓':'Испытание дня',c.daily?'pick':'')}${btn('level','Уровень '+c.level,'',!v.wins,v.wins?levels.slice(0,c.level).join(' • ')||'Штатная сложность':'Доступно после победы')}`
 const gear=has?btn('gun',artGun(w.id)+`<span><small>Оружие</small>${w.name}</span>`+ico('arrow',17),'arsenalLink',false,w.name+' · '+w.desc):''
 const actions=foot(left,gear+(h?primary('new','В экспедицию',!has):primary('start',lab?'Начать бой':'Начать спуск',!has)))
 return section(top,rail+details+`<div class="turn">${btn('turn:-1','‹','square',false,'Повернуть влево')}${btn('pose',poses[c.pose||0][1],'showPose',false,'Сменить анимацию модели')}${btn('turn:1','›','square',false, 'Повернуть вправо')}${lab?'':btn('trySuit',recruit?'Проба без риска':('Испытать · '+w.name),'trySuit',false,'Попробовать костюм и оружие без сохранения')}</div>`+actions,'hangarBay bay-'+r.id)
}
export function pause({sim:s,r,v,testing}){
 const {p}=s,roam=r.roam,w=s.weapon,a=v.settings
 const name=r.trySuit?'Примерочная':s.world?.name||(s.kind==='boss'?bosses[s.sector].name:'Потайной архив')
 const action=r.trySuit?'Проверьте оружие и способности на трёх мишенях.':s.complete?'Шлюз открыт':s.kind==='vault'?'Вскройте капсулу':roam?'Изучите открытые палубы':s.peaceful?types[s.kind][0]:s.target?.docked?'Прикройте капсулу у шлюза':missions[s.task]
 const menu=[primary('resumeBattle',roam?'Вернуться':s.peaceful||s.complete?'К исследованию':'Вернуться в бой')]
 if(!roam)menu.push(link('journal','module','Сборка'))
 menu.push(link('fieldbook','archive','Справочник'),link('settings','settings','Настройки'))
 if(r.practice)menu.push(link('retire','back','К урокам'))
 else if(roam)menu.push(link('home','back','Выйти из разведки'))
 else if(testing)menu.push(link('retire','back',r.trySuit?'К выбору костюма':'На полигон'))
 else menu.push(link('leave','back','В главное меню'),btn('abort','Завершить экспедицию','quit'))
 const power=s.target&&!s.target.powered&&!s.complete
 const guide=power?(s.task==='escort'?'У шлюза ускорьте стыковку на 6 с':'Отремонтируйте генератор до +60')+' за '+transferCost(s)+' ед. щита.':w.cell?'Светлая зона при перезарядке даёт +35% к следующему залпу.':'Точное уклонение заряжает резонанс.'
 const aux=roam?s.world?`<div class="briefSkill"><kbd>${code(a,'survey')}</kbd><span>Карта палуб</span></div><p>Тайники в этом секторе · ${s.discovery.secrets+Number(s.found)} / 3</p>`:
 `<div class="briefSkill"><kbd>${code(a,'use')}</kbd><span>${s.complete?'Пройти через шлюз':'Вскрыть капсулу'}</span></div><p>За шлюзом вы вернётесь в тот же сектор.</p>`:
 `<div class="briefWeapon">${artGun(w.id)}<div><strong>${w.name}</strong><p>${w.desc}</p></div></div>
 <div class="briefSkill"><kbd>${code(a,'skill')}</kbd>${r.tech?techniques[r.role][0]:s.role.skill}<b>${p.cd>0?p.cd.toFixed(1)+' с':p.energy<28?'28 эн.':'Готово'}</b></div>
 <div class="briefSkill"><kbd>${code(a,'res')}</kbd>${signature[r.role][0]}<b>${p.res?p.res.toFixed(1)+' с':Math.floor(p.charge)+'%'}</b></div>
 <div class="tipLine"><kbd>${code(a,power?'use':w.cell?'reload':'dash')}</kbd><p>${guide}</p></div>`
 const vital=`<div class="pauseSuit">${helmet(r.role)}<div><small>${getStyle(r.specialty)?.name||s.role.name}</small>
 <span>${ico('plus',18)}${Math.ceil(p.hp)}&nbsp; / &nbsp;${s.max}</span>
 <span>${ico('shield',18)}${Math.ceil(p.shield)}</span></div></div>`
 return `<div class="pauseBay orbit${s.sector}">
 <div class="pauseNav"><small>${r.practice?'Практика':roam?'Свободная разведка':testing?'Полигон':'Экспедиция'} &nbsp; / &nbsp; ${clock(s.t)}</small><h1>Пауза</h1>${vital}
 ${menu.join('')}<p>${roam||testing?'Этот режим не меняет экспедицию.':'При выходе вы вернётесь к началу отсека.'}</p></div>
 <div class="brief"><div class="pausePort"></div><small>${sectors[s.sector][0]} &nbsp; • &nbsp; ${r.trySuit?'Тренировка':testing?'Страж':roam?'Разведка':'Отсек '+num(Math.min(40,r.cleared+1))+' / 40'}</small><h2>${name}</h2><p>${action}</p>${aux}</div></div>`
}
export function settings({v,bind,broken,conflict}){
 const a=v.settings
 const range=(id,label)=>`<label class="range">${label}<input type="range" min="${id==='sensitivity'?.45:0}" max="${id==='sensitivity'?1.75:1}" step=".01" data-set="${id}" value="${a[id]??1}"><output>${Math.round(100*(a[id]??1))}%</output></label>`
 const flag=(id,t)=>{
  const on=['cards','numbers'].includes(id)?a[id]!==false:!!a[id]
  const help={cards:'Анимированные окна при первом знакомстве. Уже найденные карточки остаются в справочнике.',tutorial:'Короткие подсказки управления и первых шагов.',hold:'Стрелять автоматически при наличии цели.',auto:'Помощь при наведении на противника.',numbers:'Показывать величину урона над целью.',reduce:'Остановить фоновое движение и упростить демонстрации.'}
  return btn('flag:'+id,t+'<b>'+(on?'Вкл':'Выкл')+'</b>','setting'+(on?' enabled':'')).replace('<button ','<button role="switch" aria-checked="'+on+'" data-tip="'+clean(help[id]||t)+'" ')
 }
 const modes=(id,t,values)=>btn('flag:'+id,t+'<b>'+values[a[id]]+'</b>','setting enabled')
 const lens=(id,t,steps=['Авто','Выкл','Вкл'])=>btn('flag:'+id,t+'<b>'+steps[a[id]||0]+'</b>','setting enabled')
 const preset=['Контактные тени, минимум частиц','Подвижные тени и мягкий свет','Детальные тени и эффекты','Retina · тени 2048 · отражения'][a.quality]
 const graphics=btn('flag:quality',`<img src="assets/art/mode${Math.min(2,a.quality)}.webp" alt="" draggable="false">
  <span><small>Профиль &nbsp; / &nbsp; ${a.quality+1} из 4</small><strong>${quality[a.quality]}</strong><em>${preset}</em></span>${ico('arrow',21)}`,'graphicsMode')
 return section(head('Костюм &nbsp; / &nbsp; Системы','Настройки'),`<div class="settings">
 <div><small>${ico('sound',21)} Звук</small>${range('master','Общий звук')}${range('music','Музыка')}${range('sfx','Звуки боя')}${range('ambient','Окружение')}
 <small>${ico('target',21)} Камера и графика</small>
 ${range('shake','Тряска')}${range('sensitivity','Обзор по прицелу')}
 <div class="settingPair responseLights">${range('flash','Вспышки')}${range('intensity','Эффекты')}</div>
 ${graphics}
 <div class="settingPair">${lens('scale','Масштаб',{0:'Авто',.75:'75%',1:'100%',1.25:'125%'})}${lens('fpsLimit','Лимит FPS',{0:'Нет',30:30,60:60})}
 ${lens('shadows','Тени')}${lens('reflections','Отражения')}
 ${lens('bloom','Свечение')}${modes('particles','Частицы',['Мин.','Сред.','Все'])}</div>
 <div class="settingPair">${flag('reduce','Меньше движения')}${flag('numbers','Числа урона')}</div></div>
 <div><small>${ico('grid',21)} Управление &nbsp; / &nbsp; ${bind?'Введите клавишу':'Нажмите для замены'}</small>
 <div class="keys">${Object.entries(keysNames).map(([k,t])=>btn('bind:'+k,t+'<kbd>'+(bind===k?'…':code(a,k))+'</kbd>',bind===k?'pick':'')).join('')}${btn('defaults','Исходные клавиши','quiet')}</div>
 <div class="settingPair lessonControls">${flag('cards','Обучение')}${btn('resetLessons','Сбросить обучение')}</div>
 <div class="assist">${flag('tutorial','Подсказки')}${flag('auto','Автоприцел')}${flag('hold','Автоатака')}</div></div></div>`+
 foot(btn('export','Экспорт')+btn('import','Импорт','',conflict)+(broken?btn('recover','Повреждённая копия'):'')+'<input type="file" id="file" accept=".json" hidden><span class="onDisk">Автосохранение в начале отсека</span><span class="inMemory" role="status">'+(conflict?'Другая вкладка · Экспорт → ⌘R':'Только в памяти · сохраните файл')+'</span>',btn('reset','Сброс прогресса','danger',conflict)),'settingsBay')
}
