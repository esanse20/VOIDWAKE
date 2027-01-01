import {roles,weapons,by} from '../data/gear.js'
import {duties,protocols,permit} from '../data/expedition.js'
import {styles,getStyle,matching,fits,variations,threshold,reactionReady,tuneFor} from '../data/styles.js'
import {circuits,linked} from '../data/circuits.js'
import {anomalies} from '../data/perks.js'
import {sectors} from '../data/world.js'
import {trials} from '../data/threats.js'
import {btn,head,primary,section,foot,num,helmet,artGun,clean} from './components.js'
import {ico} from './icons.js'
import {dutyTile8,dutySide8} from './dutyUi8.js'
// Day runs have a fixed starting kit. Toggling back is a preview, but
// editing an element starts from what was just visible on the screen.
export function toggleDay(c,date){
 if(c.daily){
  Object.assign(c,c.dayReturn||{seed:''})
  c.daily=false
  delete c.dayReturn
  return
 }
 const {role,weapon,level,seed,specialty,contract,protocols}=c
 c.dayReturn={role,weapon,level,seed,specialty,contract,protocols:[...protocols||[]]}
 Object.assign(c,{daily:true,role:'vanguard',weapon:'blade',level:0,seed:date,specialty:'',contract:'',protocols:[]})
}
export function leaveDay(c){
 c.daily=false
 delete c.dayReturn
}
export function preferences(v,c){
 if(c.daily)return {}
 const rules=permit(v,c.protocols||[])
 const contract=Object.hasOwn(duties,c.contract)&&(!duties[c.contract].requiresWin||v.wins&&rules.length)?c.contract:''
 return {specialty:fits(c.role,c.specialty)?c.specialty:'',contract,protocols:rules}
}
export function readySign(v,c){
 const {specialty,contract,protocols:opts}=preferences(v,c)
 const style=getStyle(specialty),n=(opts?.length||0)+Number(!!contract)
 const label=style?style.name:'Стиль и контракт'
 const start=!c.daily&&v.dutyNext8?' · +'+v.dutyNext8+' кр. на старт':''
 return btn('brief',ico('contract',22)+label+(n?' · '+n:'')+start,'prepLink'+(n||style?' pick':''),c.daily,c.daily?'Условия дня зафиксированы':'Выбор стиля, контракта, протоколов и сводка открытий'+start)
}
export function configure(c,v,action,id){
 if(action==='btab'){c.brief=id;return}
 if(action==='style'&&fits(c.role,id))c.specialty=id
 if(action==='duty'){
  if(id&&(!Object.hasOwn(duties,id)||duties[id].requiresWin&&!v.wins))return
  c.contract=c.contract===id?'':id
  if(c.contract==='abyss'&&!c.protocols.length){c.brief='rules';c.protocols=['outage']}
 }
 if(action==='rule'&&v.wins&&Object.hasOwn(protocols,id)){
  c.protocols=c.protocols.includes(id)?c.protocols.filter(k=>k!==id):[...c.protocols,id]
  if(c.contract==='abyss'&&!c.protocols.length)c.contract=''
 }
 if(action==='resetSetup')Object.assign(c,{specialty:'',contract:'',protocols:[]})
}
function tile(key,title,sub,body,live=false,lock=false){
 return btn(key,`<div><small>${sub}</small><strong>${title}</strong><p>${body}</p></div>${ico(lock?'lock':live?'check':'arrow',21)}`,'briefTile'+(live?' pick':''),lock)
}
export function dossiers({c,v}){
 const r=by(roles,c.role),w=by(weapons,c.weapon),tab=c.brief||'style'
 const {specialty,contract,protocols:opts}=preferences(v,c)
 const m=v.catalog
 const strip=[['style','Стиль'],['duty','Контракты'],['rules','Протоколы бездны'],['book','Открытия']]
 const top=head('Тёмная материя &nbsp; / &nbsp; Подготовка','План экспедиции',strip.map(([key,title])=>btn('btab:'+key,title,key===tab?'pick':'')).join(''))
 const cond=opts.map(id=>protocols[id])
 const extra=cond.reduce((sum,k)=>sum+k.cost,0)
 const base=getStyle(specialty)
 const rundown=`<aside class="briefSide"><div>${helmet(r.id)}<div><small>${r.name}</small><h2>${base?.name||'Базовый стиль'}</h2></div></div>
 <div>${artGun(w.id)}<b>${w.name}</b></div>
 <small>Контракт</small><p>${dutySide8(contract)}</p>
 <small>${cond.length?'Бездна · +'+extra+' за победу':'Обычная экспедиция'}</small><p>${cond.length?cond.map(x=>x.name).join(' · '):'Пять секторов, финал у Ядра.'}</p>
 <div class="briefClear">${btn('resetSetup','Вернуть базовые условия')}</div></aside>`
 let options='',guide=''
 if(tab==='style'){
  const basic={id:'',name:'Базовый стиль',short:r.skill,desc:r.desc}
  options=[basic,...matching(r.id)].map(x=>tile('style:'+x.id,x.name,x.short,x.desc,specialty===x.id)).join('')
  guide='Один стиль на рейс. Параметры оружия и основные действия костюма сохранены.'
 }else if(tab==='duty'){
  options=Object.keys(duties).map(id=>dutyTile8(id,contract,v)).join('')
  guide='Кредиты за выполнение, данные в конце рейса. Повторный клик снимает выбор.'
 }else if(tab==='rules'){
  const key=opts.slice().sort().join('+'),record=m.records[key]
  options=Object.entries(protocols).map(([id,q])=>tile('rule:'+id,q.name,'+'+q.cost+' данных за победу',q.desc,opts.includes(id),!v.wins)).join('')
  guide=!v.wins?'Сначала завершите экспедицию победой. Условия можно сочетать и повторять без затрат.':
   (cond.length?'Попыток '+(record?.attempts||0)+' · побед '+(record?.wins||0)+' · рекорд '+(record?.best||0)+' / 40. ':'')+'Протоколы складываются. Поражение не даёт бонус протоколов.'
 }else{
  const log=(title,body)=>'<article><small>'+title+'</small><p>'+body+'</p></article>'
  const labels=(a,lookup)=>a.map(x=>lookup(x)?.name).filter(Boolean).join(' · ')||'Пока нет'
  options=log('Сработавшие связи · '+m.links.length+' / '+circuits.length,labels(m.links,id=>by(circuits,id)))+
   log('Контракты · '+m.done.length+' / 6',labels(m.done,k=>duties[k]))+
   log('Аномалии',m.research.map(k=>anomalies[k]?.[0]).filter(Boolean).join(' · ')||'Примите условия разлома в терминале.')+
   log('Особые стражи',labels(m.discoveries,k=>trials[k]||k==='memory'&&trials.echo))+
   log('Бездна · побед '+m.depths+' из '+m.dives,Object.entries(m.records).map(([k,x])=>k.split('+').map(v=>protocols[v].name).join(' + ')+' · '+x.wins+' / '+x.attempts).join('<br>')||'Победите в экспедиции и выберите свои правила.')
  guide='Здесь учитываются завершённые рейсы и находки. Полигон, разведка и уроки сохраняют ваш основной маршрут.'
 }
 return section(top,'<div class="dossier">'+rundown+'<div class="scroll briefTiles b-'+tab+'">'+options+'</div></div>'+foot('<div class="logline">'+guide+'</div>',primary('back','К подготовке')),'preparation')
}
export function tuneButtons(r,q,s,on){
 if(!r.contour||!on)return ''
 const id=q.id,mode=r.evolutions?.[id],n=r.uses?.[id]||0
 if(mode)return '<div class="evolved"><small>'+variations[mode][0]+'</small><p>'+variations[mode][1]+'</p></div>'
 if(!reactionReady(r,id))return '<div class="evolutionCount">До развития · '+n+' / '+threshold+'</div>'
 if(s||!['reward','shop','map'].includes(r.stage))return '<div class="evolutionCount">Развитие доступно на карте</div>'
 return '<div class="tuneChoices"><small>Развитие до конца рейса</small>'+Object.entries(variations).map(([k,[title,body]])=>btn('tune:'+id+'-'+k,'<strong>'+title+'</strong>'+body,'',false,body)).join('')+'</div>'
}
export function hasEvolution(r){
 return r?.contour&&linked(r).some(q=>reactionReady(r,q.id))
}
export function installed(r){
 const a=getStyle(r.specialty),b=r.honing?.[r.weapon]&&tuneFor(r.weapon)
 return [a,b].filter(Boolean).map(x=>[x.name,x.desc])
}
