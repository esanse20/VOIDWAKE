import {dutyLog8} from './dutyUi8.js'
import {pressure} from '../data/watch.js'
import {vigils} from './vigil.js'
import {btn,head,num,section,clean,foot,link,cash} from './components.js'
import {ico} from './icons.js'
import {trialNow,stationRate,progress} from './contour.js'
import {gridNames,sporeNames,shelters,forks,protocols,duties,hasFlag} from '../data/expedition.js'
import {trials,formations,mutations} from '../data/threats.js'
import {missionProfile} from './missions.js'
import {types,sectors,missions} from '../data/world.js'
import {pitch} from '../data/depots.js'
import {signals} from '../data/transmissions.js'
const delta=q=>q>0?'+'+q:q<0?'−'+(-q):'0'
const price=r=>delta(Math.round(100*(stationRate(r)-1)))+'%'
export function ribbon(r){
 const c=r.contour
 if(!c)return '<div class="vintage">Сохранение прежней версии · экспедиция идёт по исходному маршруту</div>'
 const sparks=Array.from({length:5},(_,i)=>'<i class="'+(c.cells>i?'lit':'')+'"></i>').join('')
 const line='<strong>'+ico('grid',19)+' Контур Эос</strong>'+
  '<span class="'+(c.grid<0?'harm':'')+'">Сеть <b>'+gridNames[2+c.grid]+'</b></span>'+
  '<span class="'+(c.spores>=2?'harm':'')+'">Споры <b>'+sporeNames[c.spores]+'</b></span>'+
  '<span>Убежище <b>'+shelters[1+c.shelter]+'</b></span>'+
  '<span>Резерв <b class="cellSet">'+sparks+'</b> '+c.cells+'</span>'+
  '<span>Ключи <b>'+c.keys+'</b></span>'+
  '<span class="openLog">Путь и решения '+ico('arrow',18)+'</span>'
 return btn('ledger',line,'lineStrip',false,'Состояние Эос, действия и маршрут. Поправка к ценам '+price(r))
}
export function approach(r,n,plan,forecast){
 const c=r.contour
 if(!c)return null
 const job=missionProfile(r,n),fork=n.branch&&forks[r.sector],trial=n.trial&&trials[n.trial]
 const pair=formations[n.formation],mutation=mutations[n.mutation]
 const pay=n.access==='keys'?'−1 ключ':n.access==='cells'?'−2 ячейки':n.access==='pass'?'Пропуск найден':''
 const eligible=n.depth===7&&trialNow(r)
 const mark=trial?.name||n.label||job?.name||types[n.kind][0]
 const title=job?.order||trial?.short||missions[n.task]||types[n.kind][1]
 const extra=job?[job.hint,job.extra].filter(Boolean).join(' '):''
 const team=[pair?.name,mutation?.name].filter(Boolean).join(' и ')
 const alert=[pair?.short,mutation?.short].filter(Boolean).join(' · ')
 const counter=r.edition>=7&&n.kind==='boss'&&!trial?(r.sector===0?'Уклонитесь сквозь луч. При тисках вернитесь к оси.':vigils[r.sector][1]):''
 const detail=n.closed||trial?.hint||job?.hint||counter||alert||forecast
 const reward=job?.reward||(n.kind==='boss'?'Победа откроет следующий сектор':forecast)
 const branch=fork?.[n.branch]
 const warning=(n.branch==='bold'?'Риск · ':n.branch==='safe'?'Защита · ':n.branch==='shortcut'?'Обход · ':'')
 let side=''
 if(eligible){
  const t=trials[eligible.id]
  side=btn('trial',ico('boss'+r.sector,32)+'<span><b>'+(eligible.open?(c.arm?'Вернуть обычный бой':t.name):'Испытание закрыто')+'</b><em>'+(eligible.open?(c.arm?'Особый режим · +5 данных и 1 ячейка':t.short+' · +5 данных'):eligible.need)+'</em></span>','riskSwitch trialKey'+(c.arm?' on':''),!eligible.open,t.hint)
 }else if(n.trial==='echo'){
  side='<div class="offerText rareTrial"><small>Отдельная дуэль · −1 ключ</small>Право памяти · первое точное уклонение оставляет ударную копию. +6 данных.</div>'
 }else if(branch){
  side='<div class="offerText"><small>'+warning+(pay||fork.name)+'</small>'+(n.closed?'Закрыто · '+n.closed:branch[3])+'</div>'
 }else if(job){
  side='<div class="offerText"><small>При успехе</small>'+clean(reward)+'<em>'+clean(job.failure)+'</em></div>'
 }
 const label=mark+(n.trial==='echo'?'': ' &nbsp; / &nbsp; '+plan)+(team?' &nbsp; / &nbsp; '+team:'')
 const titleTip=extra||alert||detail
 const info='<div class="destination" title="'+clean(titleTip)+'"><small>'+label+'</small><strong>'+title+'</strong><p>'+(n.closed?branch[3]:detail)+'</p></div>'
 const pace=r.edition>=7&&n.task&&!job&&!trial&&n.kind!=='boss'?['','Короткие серии','Чередование атак','Плотные серии'][pressure(r,n)]:''
 const note=n.closed?fork.detail:trial?(pay?pay+' · ': '')+trial.short:n.reason?('Изменение · '+n.reason):
  fork?(job?.extra||fork.detail):job?.extra||n.clue||n.access&&pay||pace||
  (n.kind==='shop'?'Контур меняет цены на '+price(r)+'. Льготы и условия сектора учтены в ценниках.':'')
 return {info,side,note,shopRate:price(r)}
}
const effectInfo=r=>{
 const c=r.contour
 return [
 ['Сеть',gridNames[c.grid+2],c.grid<0?'К товарам +12%. В лабораториях слабый ток. Доступна резервная линия.':c.grid?'В обменнике −10%. У открытых антенн слышно эхо.':'Подайте ток в сеть в лаборатории. С запасом магазин снизит цены.'],
 ['Споры',sporeNames[c.spores],c.spores>=2?'К ценам +8%. Чаще встречаются загонщики. В шлюзах появляются утечки.':'От двух делений споры меняют задачи, отряды и цены. Утечки можно перекрыть.'],
 ['Резерв',c.cells+' / 5','Две ячейки открывают обход. Их можно найти в лаборатории, у спасённых и за тайными переходами.'],
 ['Убежище',shelters[1+c.shelter],c.shelter>0?'Спасённая смена оставляет припасы рядом с обменником.':c.shelter<0?'Вместо первой клиники экипаж ждёт спасения. Вторая остаётся у стража.':'Спасение изменит четвёртый узел. При провале первая клиника станет местом эвакуации.'],
 ['Архив',c.keys+' / 3',hasFlag(r,'charted')?'Цепочка завершена. Обходы открыты. В трёх последних секторах оставьте ключ для Часового.':'Сканируйте зал или ищите метку у реле. Проследите за ней в другом отсеке.'],
 ['Смена',signals(r).length+' / 5',c.chain?'Ожидается ответ из другого отсека. Частота '+pitch(c.chain.tone)+'.':'В каждом секторе можно выйти на отдельный служебный мост. Записи открывают новый выбор у ядра.']
 ]
}
export function ledger({r,c}){
 const s=r.contour,tab=c.ledger||'state'
 const top=head('Журнал экспедиции &nbsp; / &nbsp; '+clean(r.seed),'Контур Эос',
  [['state','Станция'],['route','Пройденный путь'],['notes','Решения']].map(([id,name])=>btn('leaf:'+id,name,id===tab?'pick':'')).join(''))
 const note=s.changes.slice().reverse().map(([j,who,what])=>'<div class="logItem"><small>'+num(j+1)+'</small><b>'+clean(who)+'</b><span>'+clean(what)+'</span></div>')
 const path=s.track.slice().reverse().map(q=>{
  const label=q.trial?trials[q.trial].name:q.label
  return '<div class="logItem"><small>'+num(1+q.sector*8+q.depth)+'</small><b>'+clean(label)+'</b><span>'+sectors[q.sector][0]+(q.failed?' · Провал':q.reason?' · '+clean(q.reason):'')+'</span><span>'+q.hp+' зд. &nbsp; '+q.credits+' кр.</span></div>'
 })
 const empty='<div class="logStart">Вы у первого шлюза. Здесь появятся результаты пройденных отсеков.</div>'
 const duty=duties[r.contract]
 const current=duty?duty.name+' · '+Math.min(duty.target,progress(r))+' / '+duty.target:'Свободное задание'
 const conditions=r.protocols.map(id=>protocols[id].name)
 const grid=effectInfo(r).map(([name,value,body])=>'<article><small>'+name+'</small><h2>'+value+'</h2><p>'+body+'</p></article>').join('')
 return section(top,'<div class="scroll ledgerBody">'+(tab==='state'?'<div class="stateGrid">'+grid+'</div><div class="logIntro"><div><small>'+current+'</small><p>'+(duty?.desc||'Условия контракта можно выбрать в ангаре перед следующим стартом.')+'</p>'+dutyLog8(r)+'</div><div><small>'+(conditions.length?'Протоколы бездны':'Контур снабжения')+'</small><p>'+(conditions.length?conditions.join(' · '):'Поправка контура к ценам '+price(r)+'. Считается после правила маршрута.')+'</p></div></div>':(tab==='notes'?note:path).join('')||empty)+'</div>'+foot(cash(r),link('back','back','К маршруту')),'eosLedger')
}
