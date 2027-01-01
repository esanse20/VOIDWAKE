import {rankFor,ranks9} from '../data/matter9.js'
import {hull} from './academy.js'
import {roles,weapons,modules,by} from '../data/gear.js'
import {artifacts} from '../data/world.js'
import {availableLink,circuits,linked,additions} from '../data/circuits.js'
import {technique,contracts} from '../data/perks.js'
import {random} from './map.js'
export const slots=12
export const capacity=r=>Math.max(slots,r.legacySlots||0)
export const allMods=r=>[...r.mods,...r.cargo||[]]
export const inventoryFull=r=>r.mods.length>=capacity(r)
export const canRisk=n=>['battle','elite','mini'].includes(n?.kind)&&['clear','precision','hunt'].includes(n?.task)
const has=(r,k)=>k===r.role||k===r.weapon||r.mods.includes(k)
// Which missing half completes a true reaction? Never announce a statistical tag as a proc.
export function wanted(r){
 const active=linked(r),tags=new Set()
 for(const c of circuits)if(availableLink(r,c)&&!active.includes(c)){
   if(c.a.some(k=>has(r,k)))c.b.forEach(k=>tags.add(k))
   if(c.b.some(k=>has(r,k)))c.a.forEach(k=>tags.add(k))
 }
 return tags
}
export const spareSlots=6
export const packed=r=>!!r.contour&&inventoryFull(r)&&r.cargo?.length>=spareSlots
export const keeps=(r,id)=>allMods(r).includes(id)
export function stash(r,id,retire){
 if(!id||!by(modules,id)||by(modules,id).nine&&!(r.edition>=9)||allMods(r).includes(id))return false
 if(packed(r)){
  const index=r.cargo.indexOf(retire)
  if(index<0)return false
  r.cargo[index]=id
  if(r.forged===retire)delete r.forged
  r.parts+=2+rankFor(by(modules,retire),r);r.accounts.scrapped++
  r.log.push(['Разбор · '+by(modules,retire).name,'В резерв принят «'+by(modules,id).name+'»'])
 }else if(inventoryFull(r))(r.cargo??=[]).push(id)
 else r.mods.push(id)
 return true
}
export function exchange(r,active,cargo){
 if(r.stage!=='map'||active===cargo)return false
 const a=r.mods.indexOf(active),b=r.cargo?.indexOf(cargo)??-1
 if(a<0||b<0)return false
 r.mods[a]=cargo;r.cargo[b]=active
 return true
}
const roomBand=(r,n)=>{
 if(n?.kind==='boss')return 'relic'
 if(!r.sector&&!r.depth)return 'weapon'
 return ['weapon','skill','care','pact','parts','weapon'][(r.sector*3+r.depth+(n?.lane||0))%6]
}
const bandNames={relic:'Реликвия стража',weapon:'Оружейный отсек',skill:'Модификация навыка',care:'Ресурсы',pact:'Сделка с риском',parts:'Детали'}
export function forecast(r,n){
 if(!n?.task)return ''
 const band=roomBand(r,n)
 if(band==='relic'&&allMods(r).includes(artifacts[r.sector]))return 'Редкая подборка'
 if(band==='skill'&&r.tech||band==='pact'&&r.pact||band==='weapon'&&r.inventory.length===weapons.length)return 'Ресурсы'
 return bandNames[band]
}
export const offerID=id=>!!(by(modules,id)||['energy','care','funds','tools','tech'].includes(id)||typeof id==='string'&&(
 id.startsWith('gun-')&&by(weapons,id.slice(4))||id.startsWith('pact-')&&Object.hasOwn(contracts,id.slice(5))))
export function decline(r,offers,chosen){
 if(!r.declined)return
 for(const id of offers){
  if(chosen===id)delete r.declined[id]
  else r.declined[id]=Math.min(100,(r.declined[id]||0)+1)
 }
}
export const appeal=(r,id)=>!r.declined||r.declined[id]<2||!(id in r.declined)?1:Math.max(.09,.36/(r.declined[id]-1))
function gunCandidate(r,rng,excluded){
 let best,weight=-1
 const w=by(weapons,r.weapon)
 for(const a of weapons){
  if(excluded.has('gun-'+a.id)||r.inventory.includes(a.id))continue
  const factor=1+Number(a.tag!==w.tag)*.32+Number(['scatter','plasma','disc'].includes(a.id))*.42+additions(r,a.id,true).length
  const score=Math.pow(rng(),1/factor)
  if(score>weight){weight=score;best=a}
 }
 return best?'gun-'+best.id:null
}
export function pack(r,mods,reroll=false){
 const n=r.node,count=(r.difficulty>=8?2:3)-Number(!!r.protocols?.includes('salvage'))
 const rng=random([r.seed,r.sector,n.id,reroll?'resupply':'salvage'])
 const excluded=new Set(reroll?r.offers:[])
 const available=mods.filter(id=>!excluded.has(id))
 const relic=artifacts[r.sector]
 const cards=[]
 const late=[]
 const add=(id,soft=false)=>{
  if(!id||cards.includes(id)||excluded.has(id)||cards.length>=count)return
  if(soft&&appeal(r,id)<1&&id!=='care'){
   // An offer gets one independent, seed-stable gate per deck, even if
   // it was considered twice. Empty slots still prefer it to nothing.
   const show=random([r.seed,r.sector,r.depth,reroll?'recast':'drop',id])()
   if(show>=appeal(r,id)){late.push(id);return}
  }
  cards.push(id)
 }
 const first=r.depth===0&&!r.sector
 const band=roomBand(r,n)
 if(n.kind==='boss'&&!reroll&&!allMods(r).includes(relic))add(relic)
 const urgent=r.edition>=7&&r.hp<.52*hull(r)
 // Even under scarcity keep a relic or a real upgrade. Adapt a second
 // slot when available. A deliberate reroll cannot re-offer a rejected kit.
 if(!urgent||!cards.length||count>2)add(available.shift())
 if(urgent&&count>=2)add('care')
 const gun=gunCandidate(r,rng,excluded)
 const tech=!r.tech?'tech':null,contract=r.pact?null:'pact-'+(rng()<.5?'voltage':'haste')
 const hp=r.hp/hull(r)
 const care=hp<.89?'care':'tools'
 const special={weapon:gun,skill:tech,care,pact:contract,parts:'tools',relic:tech||gun}
 if(!reroll)add(special[band]||care,true)
 // Damage to the hull is known only after the fight, so the final position adapts.
 if(hp<.52&&!first)add('care')
 const roll=rng()
 if(!reroll&&first)add(tech)
 if(inventoryFull(r)&&!reroll)add(tech||contract||care,true)
 if(reroll||roll<.32||n.kind==='boss'||r.risk)add(available.shift())
 if(roll<.49)add(tech,true)
 if(roll<.68)add(contract,true)
 if(roll<.87)add(gun,true)
 if(r.charge<56&&rng()<.42)add('energy',true)
 if(hp<.89)add('care')
 for(const id of ['funds','tools',...available,gun,tech,contract])add(id,true)
 for(const id of late)add(id)
 return cards
}
export function present(r,id){
 const m=by(modules,id)
 if(m){
   const links=additions(r,id)
   return {type:'module',name:m.name,desc:m.desc,m,rarity:m.rarity,tag:m.tags[0],links,
    title:ranks9[m.rarity]+' артефакт',note:inventoryFull(r)?'В резерв • замена на карте':links.length?'Связь · '+links.map(q=>q.name).join(' + '):'Установить в костюм'}
 }
 if(id.startsWith('gun-')){
  const w=by(weapons,id.slice(4)),links=additions(r,w.id,true)
  return {type:'weapon',name:w.name,desc:w.desc,tag:w.tag,icon:w.id,tone:3,links,w,
   title:'Новое оружие',note:links.length?'Связь · '+links.map(q=>q.name).join(' + '):'Взять в руки • прежнее в запас'}
 }
 if(id.startsWith('pact-')){
  const [name,desc]=contracts[id.slice(5)]
  return {type:'pact',pact:id.slice(5),title:'Риск',name,desc,icon:'elite',tag:'Договор',tone:4,note:'Действует до конца спуска'}
 }
 if(id==='tech'){
  const [name,desc]=technique(r)
  return {type:'tech',title:'Улучшение навыка',name,desc,icon:'dash',tone:1,tag:by(roles,r.role).skill,note:'Усилить навык класса'}
 }
 const [name,desc,icon,note]={
   care:['Полевая хирургия','Восстановить '+Math.ceil(Math.min(52,hull(r)-r.hp))+' здоровья и получить 2 детали.','plus','Лечение в этом отсеке'],
   funds:['Фрахт','Забрать 105 кредитов и 1 единицу данных. Кредиты можно потратить в обменнике.','credits','Для следующего обменника'],
   tools:['Аварийный комплект','Получить 4 детали и 30 кредитов. На карте можно потратить детали на лечение.','box','Запас деталей'],
   energy:['Резервная батарея','Зарядить резонанс до 100% и получить 45 кредитов.','orbit','Полная шкала в следующем бою']
 }[id]
 return {type:id,title:'Припасы',name,desc,icon,tag:'Снабжение',tone:0,note}
}
export function apply(r,id,retire){
 if(!offerID(id))return false
 if(by(modules,id))return stash(r,id,retire)
 if(id==='tech'){if(r.tech)return false;r.tech=true;return true}
 if(id.startsWith('gun-')){
   const gun=id.slice(4)
   if(r.inventory.includes(gun))return false
   r.weapon=gun;r.inventory.push(gun);return true
 }
 if(id.startsWith('pact-')){if(r.pact)return false;r.pact=id.slice(5);return true}
 if(id==='care'){r.hp=Math.min(hull(r),r.hp+52);r.parts+=2}
 else if(id==='tools'){r.parts+=4;r.credits+=30}
 else if(id==='funds'){r.credits+=105;r.research++}
 else if(id==='energy'){r.charge=100;r.credits+=45}
 return true
}
