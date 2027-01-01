import {roles,weapons,modules,by} from '../data/gear.js'
import {fieldNotes,quickLink} from '../data/equipment7.js'
import {doctrine} from '../data/fieldcraft.js'
import {circuits,availableLink,linked} from '../data/circuits.js'
import {inventoryFull} from './salvage.js'
import {build} from './sim.js'
import {carries} from './academy.js'
const digit=n=>String(+n.toFixed(2)).replace('.',',')
const title=id=>(by(modules,id)||by(roles,id)||by(weapons,id))?.name||''
const name=id=>'«'+title(id)+'»'
const list=rows=>rows.map(c=>c.name).join(' + ')
const pct=n=>Math.round(n*100)+'%'
const pair=(n,m,unit='')=>digit(n)+' → '+digit(m)+unit
const power=g=>digit(g.power*g.weapon.dmg)+({bio:'×2',scatter:'×7'}[g.weapon.id]||'')
const timing=(r,g)=>g.weapon.rate*(g.has('rapid')?.86:1)*(r.pact==='haste'?.8:1)
const interval=(r,a,next,b)=>pair(timing(r,a),timing(next,b),' с')
const gap=(items,rest)=>items.filter(k=>!rest.includes(k))
export function difference(r,mods,weapon=r.weapon){
 const prior=linked(r),proposed=linked(r,mods,weapon)
 return {gained:gap(proposed,prior),lost:gap(prior,proposed)}
}
export function equipmentNote(r,id){
 const {supports,limit}=fieldNotes[id]
 const paired=supports.filter(k=>k===r.weapon||k===r.role||r.mods.includes(k))
 if(id==='rapid'&&!by(weapons,r.weapon).cell)return 'Темп выше, расход энергии на каждый ПКМ прежний.'
 if(id==='dry'&&r.mods.includes('sweep'))return 'При попадании с 3 м отталкивание заменяет «Клинч».'
 if(id==='mine'&&r.mods.includes('wake'))return 'Вместе с ледяным следом мина ждёт добычу до 2 с.'
 if(id==='sweep')return by(weapons,r.weapon).arc?'Размах шире по радиусу. Стена остановит лезвие.':'Размер снаряда или ширина луча ×1,55. Дальность прежняя.'
 if(id==='last')return 'Сработает ниже '+digit(build(r).max*.35)+' ОЗ. При лечении бонус пропадёт.'
 if(id==='wing'&&r.role==='ghost')return 'В резонансе Призрака откат остаётся 0,26 с.'
 if(id==='fire'&&(r.mods.includes('drone')||r.role==='engineer'))return 'Если дрон попал первым, бонус потерян.'
 if(id==='saving'&&carries(r,'vent'))return 'Отвод меняет скидку вместе с ценой ПКМ. Проверьте запас энергии.'
 if(id==='shatter'&&!paired.length)return 'Без контроля эффект нерегулярен. Ищите «Иней».'
 if(id==='renew')return 'Щит +10,4/с после паузы '+digit(3+.21*r.difficulty)+' с.'
 if(id==='guard'&&r.role==='titan')return 'Титан получит '+pct(.84*.86)+' исходного урона до поправки сложности.'
 if(id==='scope'&&by(weapons,r.weapon).arc)return 'Для ближнего оружия важен крит внутри 5 м.'
 return limit
}
function change(r,next,id,a,b){
 switch(id){
 case 'edge':case 'ruin':case 'voltage':return 'Урон '+power(a)+' → '+power(b)+(id==='edge'?'':' · щит '+pair(a.shieldMax,b.shieldMax))
 case 'rapid':case 'haste':return 'Интервал '+interval(r,a,next,b)
 case 'plate':return 'Щит '+pair(a.shieldMax,b.shieldMax)
 case 'battery':return 'Энергия '+pair(a.energyMax,b.energyMax)
 case 'saving':return 'ПКМ '+pair(a.altCost,b.altCost)+(a.energyMax!==b.energyMax?' · запас '+pair(a.energyMax,b.energyMax):' эн.')
 case 'motor':return 'Навык '+pair(a.skillMax,b.skillMax,' с')
 case 'wing':return 'Рывок '+pair(a.dashMax,b.dashMax,' с')
 case 'flow':return 'Бег '+pair(a.speed,b.speed,' м/с')
 case 'claw':return 'Крит '+pct(a.crit)+' → '+pct(b.crit)+(a.has('scope')?' · вблизи '+pct(b.crit+.06):'')
 case 'scope':return 'До 5 м · крит '+pct(a.crit)+' → '+pct(a.crit+.06)
 case 'sweep':return a.weapon.arc?'Радиус ЛКМ '+pair(a.weapon.range,a.weapon.range*1.26,' м'):'Ширина атаки ×1,55'
 case 'halo':return 'Длительность R · 7 → 10 с'
 case 'guard':return 'Входящий урон ×0,86'
 case 'strain':return 'Урон яда ×2'
 case 'spore':return a.weapon.id==='bio'?'Яд '+pair(a.has('strain')?20:10,a.has('strain')?30:15,'/с'):''
 case 'fang':return 'Ваш крит · '+pct(a.crit)+(a.has('scope')?'–'+pct(a.crit+.06):'')
 case 'surge':return 'Запас щита · '+a.shieldMax
 case 'last':case 'renew':return equipmentNote(r,id)
 default:return ''
 }
}
export function comparison(r,q){
 const empty={summary:'',more:''}
 if(!q||!r?.contour)return empty
 const id=q.m?.id||q.w?.id||q.type
 const label=q.m?fieldNotes[id]:null
 const pack=q.m&&inventoryFull(r)
 const spare=pack?'После замены · ':''
 const next={...r,mods:q.m?[...r.mods,id]:r.mods,weapon:q.w?.id||r.weapon}
 if(id==='pact')next.pact=q.pact
 const a=build(r),b=build(next)
 const {lost,gained}=difference(r,next.mods,next.weapon)
 const link=gained.length?'Связь · '+list(gained):''
 const minus=lost.length?'Погаснет · '+list(lost):''
 const tell=label?equipmentNote(r,id):''
 const support=label?.supports.find(k=>r.mods.includes(k)||r.role===k||r.weapon===k)
 const recipe=q.m&&circuits.find(c=>availableLink(r,c)&&(c.a.includes(id)||c.b.includes(id)))
 const missing=recipe&&(recipe.a.includes(id)?recipe.b:recipe.a).find(k=>by(modules,k))
 const mate=support?'Пара · '+title(support):missing?'Для связи · '+title(missing):''
 const extra=[...gained.map(c=>c.name+'. '+c.desc),...lost.map(c=>'Отключится «'+c.name+'».')]
 let summary=''
 if(q.w){
  const first='ЛКМ '+power(a)+' → '+power(b)+' · '+interval(r,a,next,b)
  summary=first+' · '+(minus||doctrine[id].reach+' м')
  extra.push('Смена '+name(r.weapon)+' на '+name(id)+'. '+doctrine[id].cabin)
 }else if(q.m){
  const delta=change(r,next,id,a,b)
  const pairNote=[delta,mate].filter(Boolean).join(' · ')
  const supportLine=mate&&!tell.includes(name(support))?mate:''
  if(gained.length)summary=spare+link+'. '+quickLink[gained[0].id]
  else summary=[delta||supportLine,tell!==delta?tell:''].filter(Boolean).join(' · ')
  if(!gained.length&&summary.length>131)summary=pairNote||tell
  if(pack)extra.unshift('Место в резерве. Эффект включится только при установке.')
  if(delta)extra.push((pack?'Если сохранить остальной комплект. ':'')+delta+'.')
  if(mate)extra.push(mate+'.')
  if(tell&&tell!==delta)extra.push(tell)
 }else if(id==='pact')summary=change(r,next,next.pact,a,b)+' · до конца рейса'
 else if(id==='care')summary='Корпус '+pair(Math.ceil(r.hp),Math.min(a.max,Math.ceil(r.hp)+52))+' из '+a.max
 else if(id==='tech')summary='Навык · '+digit(a.skillMax)+' с между применениями · 28 эн.'
 else if(id==='energy')summary='Резонанс '+pair(Math.floor(r.charge),100,'%')
 else if(id==='tools')summary='Детали '+pair(r.parts,r.parts+4)+' · лечение стоит '+(r.difficulty>=2?3:2)+' дет.'
 else if(id==='funds')summary='Кредиты '+pair(r.credits,r.credits+105)
 return {summary,more:extra.join(' '),gained,lost}
}
export function equipmentState(s,id){
 const a=s?.rig,p=s?.p,t=s?.t
 if(!a||s.complete)return ''
 const seconds=v=>digit(Math.ceil(Math.max(0,v)*10)/10)+' с'
 const until=v=>'Осталось '+seconds(v-t)
 const meter=(n,d)=>n+' / '+d
 if(a.cd[id]>t&&!(id==='moor'&&a.moor||id==='cot'&&a.cot))return 'Откат '+seconds(a.cd[id]-t)
 switch(id){
 case 'twin':return 'Залп '+meter(s.shots%3,3)
 case 'anchor':case 'relay':return 'Попадания '+meter(s.direct%5,5)
 case 'echo':return 'Попадания '+meter(s.direct%4,4)
 case 'blood':return 'Победы '+meter(s.kills%4,4)
 case 'nest':return 'Победы '+meter(s.kills%5,5)
 case 'keel':return digit(a.meters)+' / 6 м'
 case 'tuner':return 'Серия '+meter(a.hits.filter(u=>u+2.6>t).length,3)
 case 'mirror':return p.glassCd?'Зеркало '+seconds(p.glassCd):p.shield>0?'Готово':'Нет щита'
 case 'phase':return p.primed?'Удар ×2':'Нужен рывок'
 case 'focus':case 'rapid':
  if(a.surge7>t)return 'ПКМ · '+seconds(a.surge7-t)
  if(a.volley7?.until>t&&a.volley7.e.hp>0)return 'Серия '+meter(a.volley7.n,3)
  return id==='focus'?(p.energy>=s.energyMax?'Урон ×1,15':'Нет заряда'):''
 case 'last':return p.hp<s.max*.35?'Урон ×1,4':'Нужны ранения'
 case 'clinch':case 'dry':return p.shield>0?'Щит активен':'Готово'
 case 'winch':return a.armed>t?until(a.armed):''
 case 'wakepin':return a.dashed>t?until(a.dashed):''
 case 'moor':case 'cot':return a[id]?.until>t?until(a[id].until):''
 case 'drone':case 'link':case 'auto':return 'Устройства '+meter(s.drones.length,6)
 case 'dusk':case 'prism':case 'flame':case 'halo':return p.res>0?'Резонанс '+seconds(p.res):''
 default:return ''
 }
}
