import {terminalAction,goalAction,symbolFor} from './density.js'
import {doorInfo,present} from './compartments.js'
import {distribution} from './distribution.js'
import {school,debrief} from './drillUi.js'
import {lessonHud} from './practice.js'
import {missionHud} from './missions.js'
import {seal} from './seals.js'
import {forge} from './workshopUi.js'
import {paints} from './coatingUi.js'
import {archiveReader,core} from './archives.js'
import {academy} from './academyUi.js'
import {tuition} from './academy.js'
import {home,hangar,pause,settings,keysNames} from './commandUi.js'
export {keysNames}
import {report,history} from './reports.js'
import {combatUpdate,instruments,rounds} from './combatHud.js'
import {displayPilot} from './pilot6.js'
import {signature,secondary} from '../data/circuits.js'
import {keyText} from './controls.js'
import {flightHint} from './flightHints.js'
import {depart,tripEnd} from './scout.js'
import {hudMap,largeMap,updateMap,guidance} from './navigator.js'
import {transferOffer} from './rescue.js'
import {nearSite,prompt,actionRange} from './discovery.js'
import {modules} from '../data/gear.js'
import {beasts,bosses} from '../data/beasts.js'
import {types,sectors,missions,medals,research} from '../data/world.js'
import {ico,roleIcon} from './icons.js'
import {dist} from './room.js'
import {specimenArt,helmet,artGun,clean,num,clock,btn,head,labCost,section,dot,known,slot} from './components.js'
import {supply,cargoChoice} from './stockUi.js'
import {dossiers} from './briefing.js'
import {ledger} from './flowUi.js'
import {map,reward,event,trade} from './routeUi.js'
import {journal,armory,merits} from './loadoutUi.js'
export {clean}
export const allMobs=[...beasts,...bosses]
function codex(g){
 const {v,c}=g
 const top=head('Архив &nbsp; / &nbsp; Станция 07','Кодекс',btn('tab:0','Жизнь',c.tab===0?'pick':'')+btn('tab:1','Артефакты',c.tab===1?'pick':'')+btn('tab:2','Знаки',c.tab===2?'pick':'')+btn('tab:3','Записи смены',c.tab===3?'pick':''))
 if(c.tab===3)return archiveReader(top,g)
 if(c.tab===1)return section(top,'<div class="scroll slots catalog">'+modules.map(m=>slot(m,known(v,'m'+m.id)?ico('check'):'')).join('')+'</div>')
 if(c.tab===2)return section(top,'<div class="slots catalog emblems">'+medals.map((m,j)=>`<div class="slot ${v.medals.includes(j)?'embossed':''}">${seal(j,v.medals.includes(j))}<div><strong>${m}</strong><p>${['Победите стража без урона','Два спасения за экспедицию','Соберите 15 артефактов','Три точных уклонения за бой','Завершите бой с менее 10% здоровья','Точность 80% в испытании','Победите трёх вожаков','Победите последнего стража','Выиграйте испытание дня','Завершите ступень 10'][j]}</p></div>${ico(v.medals.includes(j)?'check':'lock',21)}</div>`).join('')+'</div>')
 const b=allMobs[c.mob]
 return section(top,`<div class="creatures scroll">${allMobs.map((m,i)=>btn('mob:'+i,(m.boss?ico('boss'+m.sector,29):specimenArt(i))+m.name+(known(v,'f'+m.id)?ico('check',18):''),c.mob===i?'pick':'')).join('')}</div>
 <div class="beast${b.boss?' bossCard':''}"><small>${sectors[b.sector][0]}</small><h2>${b.name}</h2><p>${b.desc}</p>${dot(b.boss?'Страж • 3 фазы':'Вид '+num(c.mob+1))}<p>${known(v,'f'+b.id)?'Контакт подтверждён':'Данные разведки'}</p></div>`)
}
const modals={
 resetLessons:['Сбросить обучение?','Знакомые карточки снова появятся при встрече. Прогресс и настройки сохранятся.',[['clearLessons','Сбросить историю'],['back','Отмена']]],
 refund:['Вернуть данные?','Сменный режим и базовые узлы отключатся. Герои, чертежи, эмали, допуски и история сохранятся.',[['refundAll','Вернуть все данные дерева'],['back','Отмена']]],
 overwrite:['Новая экспедиция','Текущий маршрут заменится. Открытия в ангаре сохранятся.',[['force','Заменить маршрут'],['back','Отмена']]],
 reset:['Сбросить прогресс?','Все открытия и история этой 3D-версии будут удалены. Можно предварительно сохранить файл.',[['export','Сохранить копию'],['wipe','Да, удалить'],['back','Отмена']]],
 replace:['Импортировать файл?','Текущая 3D-экспедиция и настройки будут заменены данными из файла.',[['install','Заменить'],['export','Сохранить текущий профиль'],['back','Отмена']]],
 abort:['Прервать экспедицию?','Вы получите заработанные данные. Вернуться в этот отсек уже не получится.',[['retire','Завершить'],['back','Продолжить']]],
 failed:['Задание сорвано','Шлюз разблокирован. Награда за этот отсек потеряна.',[['next','Вернуться к карте']]]
}
export function html(g){
 const {page,v,c,r}=g
 if(page==='scout')return depart(g)
 if(page==='walkEnd')return tripEnd(g.explored)
 if(page==='pause')return pause(g)
 if(modals[page]){
 const [title,description,choices]=modals[page],preview=g.preview
 let txt=description
 if(page==='refund')txt='На счёт вернётся '+tuition(v)+' ед. данных. '+txt
 if(page==='replace'&&preview){
  const edition=['','2.0','2.1','3.0 / 4.0','5.0','6.0 / 7.0 / 8.0 / 9.0 / 9.1'][preview.source]
  const path=preview.run?'Есть активный рейс. Пройдено '+preview.cleared+' из 40. '+
   (preview.previousPlan?'<strong>Маршрут сохранит планировки '+preview.previousPlan+'.0.</strong> ':''):''
  txt='Файл '+edition+'. Завершено рейсов · '+preview.total+'. Данные · '+preview.data+'. Узлы · '+preview.nodes+'. '+
   (preview.oldRoute?'<strong>Незаконченный рейс останется в исходной версии. В 9.1 он не переносится.</strong> ':path)+
   '<br><br>В текущем профиле завершено рейсов · '+v.total+'. Данные · '+v.data+'. Файл заменит профиль 9.1 вместе с рейсом и настройками. Истории не объединяются.'
 }
 return `<div class="modal"><small>VOIDWAKE &nbsp; / &nbsp; 9.1</small><h2>${title}</h2><p>${page==='failed'&&r?.last?.reason?clean(r.last.reason)+'. ':''}${txt}</p>${choices.map(([a,t],j)=>btn(a,t,!j?'primary':'')).join('')}</div>`
 }
 if(page==='core')return core(g)
 if(page==='labItems'||page==='research'){
 const lab=page==='labItems'
 return section(head('Синтез &nbsp; / &nbsp; '+v.data+' данных',lab?'Модули полигона':'Чертежи',lab?btn('clear','Очистить '+c.mods.length):''),'<div class="scroll slots catalog '+(lab?'labSets':'blueprints')+'">'+modules.filter(m=>lab||research.includes(m.id)).map(m=>slot(m,lab?'':'<em>'+ico(v.unlocked.includes(m.id)?'check':'data',20)+(v.unlocked.includes(m.id)?'Открыто':'4 данных')+'</em>','mod:'+m.id,!lab&&(v.unlocked.includes(m.id)||v.data<4),lab&&c.mods.includes(m.id)?'pick':'')).join('')+'</div>'+(lab?'':'<p class="blueprintNote">Открытые модули можно найти в следующих экспедициях. В испытании дня список находок одинаков для всех.</p>'))
 }
 if(page==='survey')return largeMap(g.sim)
 if(page==='battle')return hud(g)
 return ({home,academy,distribution,practice:school,debrief,supply,cargoChoice,brief:dossiers,new:hangar,lab:hangar,hangar,armory,merits,paints,forge,ledger,map,reward,shop:trade,journal,repair:event,event,settings,codex,history,report,archive:report})[page](g)
}
function hud({sim:s,v}){
 const {role,run:r,weapon:w}=s,k=v.settings.keys
 const button=(id,label,key,ic)=>`<div class="skill" id="${id}"><span class="keyGlyph">${ico(ic,30)}${key==='res'?'<svg class="chargeRing" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24"/><circle id="energyCircle" cx="28" cy="28" r="24" pathLength="100"/></svg>':''}</span><strong${key==='res'?' id="res"':''}>${label}</strong><kbd>${clean(keyText(k[key]||key))}</kbd>${key==='res'?'<div class="gauge"><div id="charge"></div></div>':''}<b></b></div>`
 return `<div class="hud ${r.roam?'scouting':''}" data-sector="${s.sector}" data-role="${role.id}">
 <div class="hudLeft"><div class="pilotMark">${helmet(role.id)}</div><div class="status">${role.name}<strong id="life"></strong></div>
 <div class="gauge hp"><div id="hp"></div></div>
 <div class="vitalStats"><div>${ico('shield',18)}<span id="shieldCount"></span><div class="gauge shield"><div id="shield"></div></div></div>
 <div>${ico('energy',18)}<span id="energyCount"></span><div class="gauge energy"><div id="energy"></div></div></div></div>
 <div id="amount"></div><span id="suitAlert7"></span>${r.roam?'<div class="scoutTag">Разведка &nbsp; • &nbsp; '+(r.depth+1)+' / 5</div>':''}</div>
 <div class="hudRight"><small>${sectors[s.sector][0]}<i>${num(r.depth+1)}</i></small><strong id="task"></strong><p id="count"></p></div>
 ${instruments(s)}<div class="hudBase"><small>${artGun(w.id)}<span>${w.name}</span> <i id="shotStatus7">${w.tag}</i></small>${rounds(s,v)}
 <div id="altLine"><kbd>ПКМ</kbd><span>${secondary[w.id]}</span><b>${s.altCost} эн.</b></div></div>
 <div id="fieldBag" hidden><div><kbd>${clean(keyText(k.journal))}</kbd>Сборка <em id="bagMark"></em></div>
 <div>${ico('credits',21)}<b id="bagCash"></b>${ico('parts',21)}<b id="bagParts"></b>${ico('data',21)}<b id="bagData"></b></div></div>
 <div class="abilities">${button('dash','Рывок','dash','dash')}${button('skill',role.skill,'skill',roleIcon[role.id])}${button('ultimate','Резонанс','res','orbit')}</div>
 ${r.roam?'<div class="roamKeys"><kbd>'+['up','left','down','right'].map(id=>clean(keyText(k[id]))).join('')+'</kbd> Бег &nbsp; <kbd>'+clean(keyText(k.use))+'</kbd> Действие'+(s.world?' &nbsp; <kbd>'+s.mapKey+'</kbd> Карта':'')+'</div>':''}<div id="hint"></div><div id="caption"></div><div id="vaultHint"></div><div id="hurt"></div>${hudMap(s)}<div id="transit"></div><div id="listen"></div></div>`
}
const at=id=>document.getElementById(id)
const put=(id,t)=>{const a=at(id);if(a.innerHTML!==t)a.innerHTML=t}
import {readyText} from './handling.js'
export function refresh(g,stage){
 const {sim:s,v,r}=g,{p,t,task}=s
 const key=k=>clean(keyText(v.settings.keys[k]))
 for(const [id,max,n] of [['hp',s.max,p.hp],['shield',s.shieldMax,p.shield],['energy',s.energyMax,p.energy],['charge',p.res?(s.has('halo')?10:7):100,p.res||p.charge]])at(id).style.transform='scaleX('+Math.min(n/max,1)+')'
 put('life',Math.ceil(p.hp)+' <i>/ '+s.max+'</i>')
 put('shieldCount',String(Math.floor(p.shield)));put('energyCount',String(Math.floor(p.energy)))
 at('energyCircle').style.strokeDashoffset=String(100-Math.min(100,p.res?p.res*100/(s.has('halo')?10:7):p.charge))
 at('shieldCount').parentElement.classList.toggle('drained',p.shield<1)
 at('energyCount').parentElement.classList.toggle('drained',p.energy<s.altCost)
 const boosted=s.rig?.surge7>t&&!s.complete&&!s.peaceful
 const alt=at('altLine')
 alt.classList.toggle('super7',!!boosted)
 const detail=boosted?'Усиление · '+(s.rig.surge7-t).toFixed(1)+' с':secondary[s.weapon.id]
 if(alt.children[1].textContent!==detail)alt.children[1].textContent=detail
 // A dodge can prime a shot and fill a suit at the same time. Keep
 // the class meter readable until the action actually spends it.
 const resource=displayPilot(s),barrier=p.iframes>.5
 const status=p.slow?(barrier?'Замедление · Барьер':'Замедление'):barrier?'Барьер':''
 put('amount',resource||status)
 put('suitAlert7',resource&&status?(p.slow?'<b>Замедление</b>':'')+(barrier?'<i>Барьер</i>':''):'')
 const shot=at('shotStatus7'),tag=p.primed?'Удар ×2':s.weapon.tag
 if(shot.textContent!==tag){
  shot.textContent=tag
  shot.classList.toggle('primed7',!!p.primed)
 }
 const bag=at('fieldBag')
 bag.hidden=!!(r.roam||g.testing||(!s.complete&&!s.peaceful))
 if(!bag.hidden){
  const area=s.kind==='vault'&&g.returnTo?g.returnTo:s
  const d=area.discovery&&!area.discovery.banked?area.discovery:null
  const found=!!area.found&&!r.looted
  const sum=(n,gain)=>String(n)+(gain?'<i>+'+gain+'</i>':'')
  put('bagCash',sum(r.credits,(d?.credits||0)+(found?45:0)))
  put('bagParts',sum(r.parts,d?.parts))
  put('bagData',sum(r.research,(d?.data||0)+Number(found)))
  put('bagMark',found||d?.credits||d?.parts||d?.data?'Бонус при выходе':'Запасы')
 }
 put('res',p.res||p.charge>=100?signature[s.role.id][0]:'Резонанс')
 at('altLine').classList.toggle('empty',p.energy<s.altCost)
 for(const id of ['dash','skill','ultimate']){
  const el=at(id),[label,mode]=readyText(s,id)
  const state='skill '+mode
  if(el.className!==state)el.className=state
  if(el.lastChild.textContent!==label)el.lastChild.textContent=label
 }
 const boss=s.enemies.find(e=>e.boss&&!e.death)
 // Keep the central prompt free if the combat feed is already
 // showing the same event with the details of its effect.
 const feed=combatUpdate(g,stage,boss)
 const notice=s.until>t&&s.notice!==feed?s.notice:''
 const job=r.trySuit?{title:s.role.name+' · проба',count:'Урон '+Math.round(s.dealt),hint:'['+key('skill')+'] '+s.role.skill+' · ['+key('res')+'] Резонанс · [Esc] Меню'}:s.lesson?lessonHud(s,v.settings):s.mission&&!s.complete?missionHud(s,key('use')):null
 const title=r.roam&&s.world?(r.depth<4?'Переход • '+sectors[(r.sector+1)%5][0]:'Вернуться на станцию'):s.complete?s.failed?'Задание сорвано':'Шлюз открыт':s.kind==='vault'?'Потайной архив':s.peaceful?types[s.kind][0]:s.target?.docked?'Стыковка • прикройте капсулу':missions[task]
 put('task',job?.title||title)
 put('count',clock(t)+' &nbsp; / &nbsp; '+(job?.count||(s.complete?'Идите к шлюзу':s.kind==='vault'?'Вскройте капсулу':r.roam?'Секреты '+(Number(s.found)+s.discovery.secrets)+' / 3':s.peaceful?'Подойдите к терминалу':s.target?'Корпус '+Math.ceil(s.target.hp)+' / '+s.target.max+' &nbsp; • &nbsp; '+Math.ceil(s.limit+(s.outside||0)-t)+' с':s.items.length?Math.min(s.steps,3)+' / 3'+(s.limit?' &nbsp; • &nbsp; '+Math.ceil(s.limit+(s.outside||0)-t)+' с':''):s.limit?Math.ceil(s.limit+(s.outside||0)-t)+' с':s.kind==='boss'?'Страж':'Волна '+s.wave+' / '+s.waves)))
 const secret=s.secret&&present(s,s.secret)&&!s.found&&dist(p,s.secret)<2.06
 const dest=secret?s.secret:s.complete?s.door:job?.dest||s.items.filter(x=>!x.used).sort((a,b)=>dist(p,a)-dist(p,b))[0]
 const near=dest&&present(s,dest)&&dist(p,dest)<actionRange(s,secret)
 const lesson=flightHint(s,v.settings)
 const danger=!s.complete&&(s.enemies.some(e=>!e.death&&e.hp>0)||s.warns.length||s.bullets.some(q=>!q.friend))
 const firstTask=job&&!secret&&!near&&s.mission?.task==='grid'&&s.mission.stage==='charge'&&lesson
 const msg=job&&!secret?(!near&&notice||firstTask||job.hint):near&&(!s.target||s.complete||secret)&&dest.kind!=='destroy'?'['+key('use')+'] &nbsp; '+(secret?(s.peaceful||s.complete?'Войти в потайной архив':'Взять тайник'):s.complete?'Пройти через шлюз':s.kind==='vault'?(s.gift.id?'Забрать оружие • '+clean(s.gift.name):'Вскрыть капсулу'):r.roam?'Перейти через шлюз':s.peaceful?terminalAction[s.kind]||'Выбрать снаряжение':goalAction[dest.kind]||'Выполнить задачу'):notice||lesson
 const station=nearSite(s)
 const local=station&&(!near||dest?.kind==='destroy'||dist(station,p)<dist(dest,p))
 const together=local&&station.kind==='beacon'&&lesson&&!r.cleared&&!s.world.complex?.changes&&!s.peaceful
 const gate=!near&&!s.lesson&&!danger&&!notice&&doorInfo(s)
 const opening=!!(lesson&&!s.nearestLock?.requires&&!s.nearestLock?.jammed)
 const offer=!secret&&!station&&s.target&&transferOffer(s)
 const action=local?'['+key('use')+'] &nbsp; '+prompt(s,station):offer?
  (offer.ready?'['+key('use')+'] &nbsp; ':'')+offer.label+(offer.ready?' &nbsp; / &nbsp; Щит −':' &nbsp; / &nbsp; Нужно щита ')+offer.cost:''
 const hintIcon=local||near||gate?ico(secret?'discover':local||near?symbolFor(s,local?station:null):'door',20):''
 const hint=s.lesson&&!s.lift?job.hint:s.lift?'Фазовый переход':notice&&s.pressed?notice:together?lesson+'<span>'+action+'</span>':action||(!opening&&gate)||msg
 put('hint',hint?hintIcon+hint:'')
 at('transit').style.opacity=s.lift?Math.min(1,Math.min(.76-s.lift.time,s.lift.time)*3.9):s.leaving?Math.max(0,1-s.leaving/.26):0
 put('listen',s.readUntil>t&&!s.leaving?clean(s.readout):'')
 updateMap(s)
 const nav=guidance(s)
 if(nav.label&&!s.lesson&&!r.trySuit)put('task',clean(nav.label))
 put('vaultHint',s.world&&s.secret&&!s.found&&present(s,s.secret)&&s.world.tileAt(s.secret.x,s.secret.z)?.visited?'Потайной архив • фиолетовый портал':'')
 put('caption',p.death?'Сигнал потерян':s.kind!=='boss'&&s.kind!=='vault'&&s.complete&&t-(s.ended??=t)<1.32?(s.failed?'Задание сорвано':'Отсек чист'):'')
 at('hurt').style.opacity=v.settings.reduce?0:p.flash*2.35*(v.settings.flash??1)
 at('game').classList.toggle('resonant',p.res>0||p.charge>=100)
}
export {labCost}

