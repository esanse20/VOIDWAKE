import {freshTraining,fitsProfile,validManifest} from './academy.js'
import {wearable} from '../data/coatings.js'
import {endings,fragments} from '../data/transmissions.js'
import {contracts,anomalies,feats,newStats} from '../data/perks.js'
import {offerID,capacity,canRisk} from './salvage.js'
import {circuits} from '../data/circuits.js'
import {roles,weapons,modules} from '../data/gear.js'
import {events} from '../data/events.js'
import {projected} from './map.js'
import {catalog} from '../data/expedition.js'
import {checkCatalog,checkHistory,checkExpedition} from './verifyRun.js'
import {checkDutyReceipt8,checkDuty8} from './duty8.js'
import {research} from '../data/world.js'
import {validRead} from './attention8.js'
import {validLessons} from './lessons8.js'
export const key='voidwake.rift.3d.v9',bak=key+'.previous'
export const legacy=key+'.before-v5'
export const version=5
export const bindings={up:'KeyW',left:'KeyA',down:'KeyS',right:'KeyD',fire:'KeyF',alt:'KeyC',dash:'Space',skill:'KeyQ',res:'KeyR',use:'KeyE',journal:'KeyJ'}
export const fresh=()=>({version,training:freshTraining(),catalog:catalog(),feats:[],run:null,total:0,wins:0,data:0,roles:['vanguard','sniper','cryo'],weapons:['blade','rifle','disc'],unlocked:[],codex:[],history:[],medals:[],best:null,settings:{numbers:true,master:.55,music:.48,sfx:.58,ambient:.4,quality:1,particles:2,tutorial:true,sensitivity:1,shake:.36,auto:false,hold:false,reduce:false,keys:{...bindings}}})
export function parse(raw){
 const v=JSON.parse(raw),def=fresh()
 const ok=test=>{if(!test)throw Error('Файл повреждён или имеет неподдерживаемый формат.')}
 ok(v&&(v.version===version||v.version===4||v.version===3||v.version===2||v.version===1)&&Array.isArray(v.roles)&&Array.isArray(v.history))
 if(v.version===1){const old=v.settings;Object.assign(v,{...def,...v,version:2,settings:{...def.settings,...old,keys:{...bindings,...old?.keys}}})}
 if(v.version===2){
   // Import into a new object. Keep every equipped module even above the new limit.
   v.feats=[]
   v.version=3
   ok(v.settings&&typeof v.settings==='object')
   v.settings.numbers=true
   if(v.run){
    const r=v.run
    if(r.mods?.length>12)r.legacySlots=r.mods.length
    Object.assign(r,{classicDecks:true,risk:false,risks:0,infected:false,pact:null,field:null,tech:false,cargo:[],stats:newStats()})
   }
 }
 // Validate old routes using their original graph. Imported profiles retain
 // history and currency while unfinished expeditions stay in their own build.
 if(v.version===3){
  v.version=4;v.catalog=catalog()
  if(v.run){
   v.run.legacyRoute=true
   for(const k of ['edition','fresh7','contour','contract','protocols','specialty','evolutions','uses','honing','declined','accounts'])delete v.run[k]
  }
 }
 if(v.version===4){
  v.version=version
  v.training=freshTraining()
  ok(v.roles.length&&Array.isArray(v.weapons)&&v.weapons.length)
  if(!v.roles.includes('cryo'))v.roles.push('cryo')
  if(!v.weapons.includes('disc'))v.weapons.push('disc')
 }
 ok(validLessons(v.lessons8)&&validRead(v.read8))
 ok(fitsProfile(v.training))
 checkCatalog(v.catalog,ok)
 const ids=(list,db)=>Array.isArray(list)&&list.every(id=>db.some(e=>e.id===id))
 const num=n=>Number.isFinite(n)&&n>=0&&n<1e10
 const arr=x=>Array.isArray(x)&&x.every(y=>typeof y==='string'&&y.length<=200)
 const seed=x=>typeof x==='string'&&x.length>0&&x.length<=40
 const index=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
 const roleAndGear=r=>(r.startGun===undefined||ids([r.startGun],weapons))&&ids([r.role],roles)&&ids([r.weapon],weapons)&&ids(r.mods,modules)&&seed(r.seed)&&index(r.sector,5)&&index(r.difficulty,11)
 const dictionary=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length<=80&&Object.values(o).every(num)
 const stats=o=>o&&(o.absorbed===undefined||num(o.absorbed))&&Object.keys(newStats()).every(k=>['links','charge','sources'].includes(k)?dictionary(o[k]):num(o[k]))&&ids(Object.keys(o.links),circuits)
 const harm=log=>!log||Array.isArray(log)&&log.length<=5&&log.every(q=>q&&arr([q.name,q.kind])&&num(q.hp)&&num(q.shield)&&num(q.t)&&num(q.room))
 ok(ids(v.feats,feats))
 ok(v.paint===undefined||wearable(v,v.paint))
 ok(v.roles.length&&v.weapons?.length&&ids(v.roles,roles)&&ids(v.weapons,weapons)&&arr(v.codex)&&arr(v.unlocked)&&v.unlocked.every(x=>research.includes(x)))
 ok(v.history.length<=60&&[v.total,v.data,v.wins].every(x=>num(x)&&Number.isSafeInteger(x))&&Array.isArray(v.medals)&&v.medals.every(x=>index(x,10)))
 for(const h of [...v.history,...(v.best?[v.best]:[])])ok(roleAndGear(h)&&[h.time,h.kills,h.gain,h.damage,h.cleared].every(num)&&typeof h.source==='string'&&typeof h.date==='string'&&Array.isArray(h.medals)&&h.medals.every(x=>index(x,10)))
 for(const h of [...v.history,...(v.best?[v.best]:[])]){
  checkHistory(h,ok)
  checkDutyReceipt8(h,ok)
  ok(h.ending===undefined||index(h.ending,endings.length))
  ok(h.echoes===undefined||Array.isArray(h.echoes)&&new Set(h.echoes).size===h.echoes.length&&h.echoes.every(i=>index(i,fragments.length)))
  ok((!h.stats||stats(h.stats))&&harm(h.harm)&&(!h.milestones||ids(h.milestones,feats))&&(!h.cargo||ids(h.cargo,modules)))
 }
 const a=v.settings
 ok(a&&(a.cards===undefined||typeof a.cards==='boolean'))
 ok(a&&a.keys&&Object.keys(a.keys).length===Object.keys(bindings).length&&Object.keys(bindings).every(k=>typeof a.keys[k]==='string'&&/^[a-zA-Z0-9]{1,24}$/.test(a.keys[k])))
 ok(['master','music','sfx','ambient','shake','sensitivity'].every(k=>num(a[k])&&a[k]<=(k==='sensitivity'?2:1))&&['auto','hold','reduce'].every(k=>typeof a[k]==='boolean'))
 a.keys=Object.fromEntries(Object.keys(bindings).map(k=>[k,a.keys[k]]))
 ok(typeof a.numbers==='boolean')
 for(const code of ['survey','reload'])if(a[code]!==undefined)ok(typeof a[code]==='string'&&/^[a-zA-Z0-9]{1,24}$/.test(a[code]))
 for(const k of ['shadows','bloom','reflections'])ok(a[k]===undefined||index(a[k],3))
 for(const k of ['flash','intensity'])ok(a[k]===undefined||num(a[k])&&a[k]<=1)
 ok(a.fpsLimit===undefined||[0,30,60].includes(a.fpsLimit))
 ok(a.scale===undefined||[0,.75,1,1.25].includes(a.scale))
 ok(index(a.quality,4)&&index(a.particles,3)&&typeof a.tutorial==='boolean')
 ok(a.sensitivity>=.45&&a.sensitivity<=1.75)
 const r=v.run
 ok(r===null||r&&typeof r==='object'&&!Array.isArray(r))
 if(r){
  ok(r.edition===undefined||[7,8,9].includes(r.edition))
  checkExpedition(r,ok)
  ok(validManifest(v,r))
  ok(r.wish===undefined||ids([r.wish],circuits))
  ok(r.forged===undefined||ids([r.forged],modules)&&[...r.mods,...r.cargo].includes(r.forged))
  ok(r.classicDecks===undefined||typeof r.classicDecks==='boolean')
  ok(ids(r.cargo,modules)&&new Set([...r.mods,...r.cargo]).size===r.mods.length+r.cargo.length)
  ok((r.legacySlots===undefined||index(r.legacySlots,modules.length+1))&&r.mods.length<=capacity(r))
  ok([r.tech,r.infected,r.risk].every(x=>typeof x==='boolean')&&index(r.risks,41)&&stats(r.stats)&&harm(r.harm))
  ok((r.pact===null||Object.hasOwn(contracts,r.pact))&&(r.field===null||Object.hasOwn(anomalies,r.field)))
  ok(r.gunFind===undefined||ids([r.gunFind],weapons))
  const atCore=r.stage==='victory'
  ok(roleAndGear(r)&&(atCore||['map','battle','reward','shop','repair','event','failed'].includes(r.stage)))
  ok(atCore?r.depth===8&&r.cleared===40&&r.sector===4&&r.bosses===5:index(r.depth,8))
  ok(num(r.charge)&&r.charge<=100&&index(r.rule,5)&&[r.hp,r.credits,r.parts,r.kills,r.time,r.cleared,r.xp,r.dealt,r.received,r.research,r.records,r.hunts,r.rescued].every(num)&&r.hp>0)
  ok(arr(r.seen)&&ids(r.events,events)&&ids(r.inventory,weapons)&&arr(r.unlocked)&&r.unlocked.every(t=>research.includes(t))&&Array.isArray(r.medals)&&r.medals.every(x=>index(x,10))&&Array.isArray(r.log)&&r.log.every(x=>arr(x)&&x.length===2)&&arr(r.path)&&r.path.length===r.depth)
  ok(num(r.bosses)&&num(r.secrets)&&!r.limit&&r.inventory.includes(r.weapon))
  const map=projected(r)
  let allowed=map[0].map(n=>n.id)
  for(const [i,id] of r.path.entries()){ok(allowed.includes(id));allowed=map[i].find(n=>n.id===id).next}
  if(atCore){
   ok(r.path.at(-1)===map[7][0].id)
   // endStop resets the opt-in before saving. Restore the exact guardian
   // fought at this crossing, without substituting a later map caption.
   const last=r.contour?.track.at(-1)
   r.node=map[7][0]
   if(r.contour){
    delete r.node.label;delete r.node.trial
    if(last?.trial==='horizon'&&last.sector===4&&last.depth===7)r.node.trial=last.trial
   }
  }
  else if(r.stage!=='map'){ok(allowed.includes(r.node?.id));r.node=map[r.depth].find(n=>n.id===r.node.id)}
  if(r.stage!=='map'&&!atCore)ok(!r.node.closed)
  if(r.risk)ok(['battle','failed','reward'].includes(r.stage)&&canRisk(r.node))
  if(r.stage==='battle')ok(r.node.task&&!r.visited)
  if(r.stage==='failed'&&r.last?.reason!=null)ok(arr([r.last.reason]))
  if(r.stage==='reward'){
   const h=r.last
   ok(h&&['quick','chain','perfect','accuracy','damage'].every(k=>h[k]==null||num(h[k])))
   ok(r.offers?.every(id=>!r.mods.includes(id)&&!r.cargo.includes(id)))
  }
  if(['shop','repair'].includes(r.stage))ok(r.node.kind===r.stage)
  if(['failed','reward'].includes(r.stage))ok(r.node.task)
  if(r.stage==='event')ok(events.some(e=>e.id===r.event&&e.kind===r.node.kind&&(e.sector===null||e.sector===r.sector)))
  if(r.stage==='reward')ok(Array.isArray(r.offers)&&r.offers.length<=3&&new Set(r.offers).size===r.offers.length&&r.offers.every(offerID)&&r.last&&num(r.prize)&&num(r.last.seconds)&&num(r.last.kills))
  if(r.stage==='shop')ok(Array.isArray(r.goods)&&r.goods.length<=6&&r.goods.every(g=>num(g.cost)&&ids([g.id],g.gun?weapons:modules)&&[g.sold,g.closed,g.gun].every(x=>x===undefined||typeof x==='boolean')))
  if(r.stage==='event')ok(ids([r.event],events)&&(!r.find||ids([r.find],modules)))
 }
 checkDuty8(v,ok)
 return v
}
export function read(storage,raw,play=false){
 const load=(serialized,warning,broken)=>{
  const save=parse(serialized),source=JSON.parse(serialized).version
  if(play&&save.run&&(source<version||save.run.legacyRoute)){
   save.run=null
   warning=(warning?warning+' ':'')+'Старый рейс доступен в исходной версии. В 9.1 перенесены история, данные и открытия.'
  }
  return warning?{save,warning,raw:broken}:{save}
 }
 try{
  if(raw===undefined)raw=storage.getItem(key)
  if(raw===null&&!storage.getItem(bak)&&!storage.getItem(legacy))return {save:fresh()}
  return load(raw)
 }catch{
  if(raw===undefined)return {save:fresh(),temporary:true,warning:'Хранилище недоступно. Сохраните прогресс через экспорт в настройках.'}
  try{return load(storage.getItem(bak),'Основной файл повреждён. Загружена предыдущая копия.',raw)}catch{}
  try{return load(storage.getItem(legacy),'Новые копии не читаются. Загружена копия до обновления игры.',raw)}catch{}
  return {save:fresh(),warning:'Сохранение не читается. Можно извлечь повреждённый файл или импортировать копию.',raw}
 }
}
// A second Chrome tab may have advanced the run since this page loaded.
// Compare the original string, including a null slot or a recovered v2 save,
// before rotating any backup. A stale page may still export its own progress.
export class ProfileChanged extends Error{
 constructor(){super('Профиль изменён в другой вкладке.');this.name='ProfileChanged'}
}
export function checkSlot(storage,expected){
 const observed=storage.getItem(key)
 if(expected!==undefined&&observed!==expected)throw new ProfileChanged()
 return observed
}
export function write(storage,v,expected,imported){
 // Verify the exact serialized payload before touching any of the three slots.
 const next=JSON.stringify(v)
 parse(next)
 const old=checkSlot(storage,expected)
 const usable=raw=>{
  if(!raw)return false
  try{parse(raw);return true}catch{return false}
 }
 const good=usable(old)
 // localStorage commits one key at a time. On a late quota error, undo
 // our own rotation only if the page still owns the original checkpoint.
 // A competing tab may already have written a different generation.
 const rotated=[]
 function keep(slot,value){
  const before=storage.getItem(slot)
  if(before===value)return
  storage.setItem(slot,value)
  rotated.push({slot,before,value})
 }
 try{
  // read() can recover v2 from .previous even if the primary disappeared.
  if(!storage.getItem(legacy)){
   const source=imported||(good?old:storage.getItem(bak))
   if(usable(source)&&JSON.parse(source).version<version)keep(legacy,source)
  }
  if(good)keep(bak,old)
  else if(old){
   let id=Date.now()
   while(storage.getItem(key+'.damaged.'+id)!=null)id++
   keep(key+'.damaged.'+id,old)
  }
  checkSlot(storage,old)
  storage.setItem(key,next)
  return next
 }catch(err){
  for(const {slot,before,value} of rotated.reverse()){
   try{
    if(storage.getItem(key)!==old)break
    if(storage.getItem(slot)!==value)continue
    if(before===null)storage.removeItem(slot)
    else storage.setItem(slot,before)
   }catch{/* Access itself may have been revoked. Keep the primary intact. */}
  }
  throw err
 }
}
