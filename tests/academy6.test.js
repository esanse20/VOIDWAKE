import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nodes,branches,node,passive} from '../data/academy.js'
import {roles,modules} from '../data/gear.js'
import {fresh,parse,key,bak,legacy,version,read,write,ProfileChanged} from '../src/save.js'
import {unpackProfile} from '../src/profileTransfer.js'
import {learn,assign,refund,tuition,embark,bonusWeight,initialStats,assigned} from '../src/academy.js'
import {start,finish,repair,choices,resolve,maxHP,advance,options,enter} from '../src/run.js'
import {supplyMenu,provision,recycle} from '../src/provisions.js'
import {plans,order} from '../src/workshop.js'
import {build} from '../src/sim.js'
import {html} from '../src/ui.js'
const copied=v=>parse(JSON.stringify(v))
const price=nodes.reduce((n,x)=>n+x.cost,0)
const full=(mode='')=>({...fresh(),training:{owned:nodes.map(n=>n.id),mode}})
function launch(v,role=roles[0],level=0,protocols=[],daily=false){
 const r=start('ПОЛЮС-19',role.id,role.weapon,level,{protocols})
 r.daily=daily
 assert.ok(embark(v,r))
 v.run=r
 return r
}
function shop(mode){return launch(full(mode))}
function vault(values=[]){
 const map=new Map(values)
 return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
}
test('Пять независимых ветвей, покупка по порядку, смена одного режима, полный возврат',()=>{
 assert.equal(branches.length,5)
 assert.equal(nodes.length,25)
 assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length)
 const v=fresh()
 assert.equal(learn(v,'hull'),false)
 assert.equal(learn(v,'unknown'),false)
 v.data=price
 for(const n of nodes.filter(n=>!!n.previous))assert.equal(learn(v,n.id),false)
 for(const n of nodes){
  assert.ok(learn(v,n.id))
  assert.equal(learn(v,n.id),false)
  assert.equal(assign(v,n.id),!passive(n.id))
  assert.equal(v.data+tuition(v),price)
  assert.deepEqual(copied(v),v)
 }
 assert.equal(v.data,0)
 assert.equal(assign(v,'no'),false)
 assert.equal(assign(v,v.training.mode),false)
 assert.ok(assign(v,''))
 v.roles.push('ghost');v.weapons.push('twins')
 v.feats.push('foil');v.paint='foil'
 assert.ok(refund(v))
 assert.equal(refund(v),false)
 assert.equal(v.data,price)
 assert.ok(v.roles.includes('ghost')&&v.weapons.includes('twins'))
 assert.equal(copied(v).paint,'foil')
})
test('Каждый режим сохраняется, пополняет старт один раз и блокирует правки до возвращения',()=>{
 for(const n of nodes.filter(n=>!!n.previous)){
  const v=full(n.id),r=launch(v)
  const before=structuredClone(r)
  assert.deepEqual(r.training,v.training.owned.filter(k=>passive(k)||n.id===k))
  assert.equal(embark(v,r),false)
  assert.equal(assign(v,''),false)
  assert.equal(refund(v),false)
  assert.deepEqual(r,before)
  assert.deepEqual(copied(v).run,r)
  assert.deepEqual(unpackProfile(JSON.stringify(v)).v.run,r)
 }
 const v=fresh();v.data=99;launch(v)
 assert.equal(learn(v,'hull'),false)
})
test('Настройки и прогресс обязательно валидируются, в заданном рейсе нельзя подменить режим',()=>{
 const v=full('hot');launch(v)
 Object.assign(v.settings,{quality:3,particles:0,scale:.75,bloom:2,shadows:1,reflections:0,fpsLimit:60})
 assert.deepEqual(copied(v),v)
 for(const edit of [
  o=>delete o.training,o=>o.training.owned.push('hot'),o=>o.training.owned=['missing'],o=>o.training.owned=['hot','guides'],
  o=>o.training.owned=['guides'],o=>o.training.mode='guides',o=>o.training.mode='trim',o=>o.training.income=999,
  o=>o.run.training.push('trim'),o=>o.run.voyage++,o=>delete o.run.voyage,o=>o.run.daily=true,o=>o.run.trySuit='hangar',o=>o.data=0.25,
  ...Object.entries({quality:4,particles:3,scale:.8,reflections:3,shadows:1.2,bloom:'on',fpsLimit:120}).map(([k,x])=>o=>o.settings[k]=x)
 ]){
  const copy=structuredClone(v);edit(copy)
  assert.throws(()=>copied(copy))
 }
})
test('Старт, выбор костюма, предел корпуса, сила, плотность защиты и стоимость вторичной атаки',()=>{
 for(const role of roles){
  const r=launch(full(),role),a=build(r),normal=build(start('ПОЛЮС-19',role.id,role.weapon))
  assert.equal(r.hp,Math.round(role.hp*1.04))
  assert.equal(r.hp,maxHP(r));assert.equal(r.hp,a.max)
  assert.equal(a.shieldMax,role.shield+1)
  assert.equal(a.power,normal.power*1.025)
  assert.equal(r.credits,72);assert.equal(r.charge,2)
  const suit=k=>build(launch(full(k),role))
  const hot=suit('hot'),soft=suit('soft'),rib=suit('rib'),vent=suit('vent'),trim=suit('trim'),deep=suit('deep')
  assert.equal(hot.max,a.max-3);assert.equal(hot.power,a.power*1.02)
  assert.equal(soft.max,a.max-4);assert.equal(soft.shieldMax,a.shieldMax+4)
  assert.equal(rib.max,a.max+4);assert.equal(rib.shieldMax,a.shieldMax-4)
  assert.equal(vent.altCost,a.altCost-2);assert.equal(vent.energyMax,a.energyMax-10)
  assert.equal(trim.speed,a.speed*1.02);assert.equal(trim.power,a.power*.98)
  assert.equal(deep.energyMax,a.energyMax+4);assert.equal(deep.shieldMax,a.shieldMax-3)
  for(const mode of ['trim','hot','soft','rib','deep']){
   const b=suit(mode)
   assert.deepEqual(initialStats(full(mode),{},role),{hp:b.max,shield:b.shieldMax,speed:+b.speed.toFixed(2)})
  }
 }
})
test('Ни один режим не даёт преимуществ в испытании дня, на полигоне и в разведке',()=>{
 for(const mode of nodes.filter(n=>n.previous).map(n=>n.id)){
  const daily=launch(full(mode),roles[0],0,[],true)
  const base=launch(fresh(),roles[0],0,[],true)
  assert.deepEqual(daily,base)
  assert.deepEqual(initialStats(full(mode),{},roles[0],true),initialStats(fresh(),{},roles[0]))
  for(const flag of ['practice','roam','testing','sandbox','trySuit']){
   const r=start('X');r[flag]=true
   assert.equal(embark(full(mode),r),false)
   assert.equal(finish(full(mode),r),null)
  }
 }
})
test('Честный обмен ресурсов на старте и при снабжении, отмена невозможного обмена',()=>{
 const base=shop(''),parts=shop('parts')
 assert.equal(parts.parts,base.parts+1);assert.equal(parts.credits,48)
 for(const level of [9,10]){
  const restricted=launch(full('parts'),roles[0],level)
  assert.equal(restricted.parts,0);assert.equal(restricted.credits,72)
  assert.equal(assigned(restricted),undefined)
 }
 const energy=shop('energy'),rush=shop('rush'),key=shop('keycard'),current=shop('current')
 assert.equal(energy.contour.cells,2);assert.equal(energy.credits,42)
 assert.equal(rush.charge,20);assert.equal(rush.credits,45)
 assert.equal(key.contour.keys,1);assert.equal(key.contour.spores,1);assert.equal(key.credits,40)
 assert.equal(current.contour.cells,0);assert.equal(current.contour.grid,1)
 const dark=launch(full('current'),roles[0],0,['outage'])
 assert.equal(dark.contour.cells,0);assert.equal(dark.contour.grid,-1)
 const plain=shop(''),clinic=shop('clinic')
 const aid=r=>supplyMenu(r).find(o=>o.id==='aid').price
 assert.equal(clinic.credits,52)
 for(const r of [plain,clinic]){r.hp-=72;r.credits+=500}
 assert.equal(aid(clinic),aid(plain)-10)
 const before=clinic.credits
 assert.ok(provision(clinic,'aid'));assert.equal(clinic.credits,before-aid(clinic))
 assert.equal(clinic.hp,maxHP(clinic)-24)
 const tender=shop('tender')
 assert.equal(tender.credits,44)
 for(const r of [plain,tender])Object.assign(r,{stage:'shop',visited:true,mods:['plate','flow','claw'],goods:[],credits:500})
 const match=r=>plans(r).find(p=>p.available)
 assert.equal(match(tender).price,match(plain).price-12)
 const p=match(tender)
 assert.ok(order(tender,p.c.id))
 assert.equal(tender.credits,500-p.price)
 const scrap=shop('salvager')
 assert.equal(scrap.credits,37)
 for(const r of [base,scrap]){r.cargo.push('edge');assert.ok(recycle(r,'edge'))}
 assert.equal(scrap.parts,base.parts+1)
})
test('Контуры охлаждения с двумя скидками и энергобатареей сохраняют базовую границу',()=>{
 const r=shop('vent')
 const read=()=>{const b=build(r);return [b.energyMax,b.altCost]}
 assert.deepEqual(read(),[90,22])
 r.mods=['battery','saving']
 assert.deepEqual(read(),[125,15])
 r.field='tide'
 assert.deepEqual(read(),[135,8])
})
test('Ремонт, верхний предел и помощь после успешной защиты и эвакуации',()=>{
 const r=shop('sealant')
 r.hp-=40
 assert.ok(repair(r))
 assert.equal(r.hp,maxHP(r)-6)
 r.parts+=3
 assert.ok(repair(r));assert.equal(r.hp,maxHP(r))
 assert.equal(repair(r),false)
 function complete(kind,task,done){
  const run=shop('responder')
  run.node={id:'0-0',kind,task}
  resolve({run,p:{hp:82,charge:0},kind,task,done,seen:[],kills:4,dealt:110,received:10,t:14})
  return run.hp
 }
 assert.equal(complete('rescue','defend','reward'),86)
 assert.equal(complete('station','evac','reward'),86)
 assert.equal(complete('station','evac','failed'),82)
 assert.equal(complete('station','grid','reward'),82)
})
test('Во всех четырёх специализациях изменяется распределение выдачи, ровно на один сектор',()=>{
 for(const id of ['fly','field','escort','power']){
  const r=shop(id),base=shop('')
  const tagged=m=>node(id).tags.some(k=>m.tags.includes(k))
  assert.ok(modules.some(tagged))
  for(const m of modules)assert.equal(bonusWeight(r,m),tagged(m)?1.8:1)
  const hits=(q,i)=>choices(q,'issuance'+i).filter(k=>tagged(modules.find(m=>m.id===k))).length
  let trained=0,control=0
  for(let i=0;i<360;i++){trained+=hits(r,i);control+=hits(base,i)}
  assert.ok(trained>control*1.25,[id,trained,control].join(' '))
  r.sector=1;base.sector=1
  assert.deepEqual(choices(r,'reward',40),choices(base,'reward',40))
 }
})
test('Зачисление, отчёт, перезагрузка, старый снимок, полная копия, следующий рейс',()=>{
 const v=fresh(),r=launch(v)
 assert.equal(finish(v,r),null)
 const store=vault()
 const prev=write(store,v,null)
 const copy=read(store).save
 r.stage='death';r.kills=1;r.contour.jobs={};r.source='Волна'
 const stale=structuredClone(r),h=finish(v,r)
 assert.equal(h.gain,1);assert.equal(h.training.attempt,1)
 assert.equal(v.data,1);assert.equal(v.total,1)
 assert.equal(finish(v,r),null)
 assert.equal(finish(v,stale),null)
 const serialized=write(store,v,prev)
 assert.throws(()=>write(store,copy,prev),ProfileChanged)
 for(let i=0;i<5;i++){
  const restored=read(store).save
  const result=restored.history[0]
  assert.ok(html({page:'report',c:{},v:restored,result}).includes('Биокаркас'))
  assert.ok(html({page:'archive',c:{logIndex:0},v:restored,result}).includes('Первая схватка'))
  assert.equal(finish(restored,stale),null)
  assert.equal(JSON.stringify(restored),serialized)
 }
 const restored=read(store).save
 assert.ok(learn(restored,'hull'))
 const next=launch(restored)
 assert.equal(next.voyage,2);assert.equal(next.hp,133)
 assert.equal(next.credits,70);assert.deepEqual(next.inventory,['blade']);assert.deepEqual(next.mods,[])
 assert.equal(finish(restored,stale),null)
 next.stage='death';next.source='Прервано вручную'
 assert.equal(finish(restored,next).gain,0)
 assert.equal(copied(restored).total,2)
 // Restoring .previous restores the matching pre-award balance as well.
 const backup=JSON.parse(store.getItem(bak))
 assert.equal(backup.data,0)
 backup.run.stage='death';backup.run.kills=1
 assert.equal(finish(backup,backup.run).gain,1)
 assert.equal(backup.data,1)
})
test('За время, неподвижность и отмену без результатов валюта не выдаётся',()=>{
 for(const source of ['Прервано вручную','Разряд']){
  const v=fresh(),r=launch(v)
  Object.assign(r,{stage:'death',time:3600,source})
  assert.equal(finish(v,r).gain,0)
 }
})
test('Цели, тайники, стражи и компенсация повторного оружия учитываются раздельно',()=>{
 const v=fresh(),r=launch(v)
 r.stats.counters=1
 Object.assign(r,{stage:'death',bosses:1,kills:3,secrets:1,xp:6,research:2})
 r.contour.jobs={grid:{won:2,lost:1},seal:{won:1,lost:0},evac:{won:0,lost:2}}
 const h=finish(v,r)
 assert.equal(h.gain,5+2+1+1+2)
 assert.deepEqual(h.training,{base:5,jobs:2,discovery:1,bosses:1,attempt:0,mode:'',repeats:['foil'],voyage:1})
 assert.ok(v.feats.includes('foil'))
 const old=copied(v),q=launch(old)
 q.stage='death';q.stats.counters=1
 assert.deepEqual(finish(old,q).training.repeats,[])
 assert.equal(old.data,h.gain)
 for(const edit of [x=>x.gain++,x=>x.training.bosses++,x=>x.training.repeats.push('foil'),x=>x.training.mode='unknown']){
  const bad=copied(v);edit(bad.history[0]);assert.throws(()=>copied(bad))
 }
})
test('Форматы 1–4, восстановление из копий, отсутствие записи в старый ключ',()=>{
 const originalV2=readFileSync(new URL('./fixtures/profile-2.1.json',import.meta.url),'utf8')
 for(const versionId of [1,2,3,4]){
  const source={...fresh(),version:versionId,weapons:['blade','rifle','rail'],roles:['sniper','vanguard','titan'],data:57,total:3,wins:1}
  delete source.training
  const old=versionId===2?originalV2:JSON.stringify(source)
  const {v,older}=unpackProfile(old),before=JSON.parse(old)
  assert.equal(older,true)
  assert.equal(v.version,5)
  assert.equal(v.run,null)
  for(const k of ['data','total','wins','best','history','medals','codex','unlocked'])assert.deepEqual(v[k],before[k])
  assert.deepEqual(v.training,{owned:[],mode:''})
  assert.deepEqual(v.roles,[...new Set([...before.roles,'cryo'])])
  assert.deepEqual(v.weapons,[...new Set([...before.weapons,'disc'])])
  for(const recovery of [key,bak,legacy]){
   const h=vault([[recovery,old],['voidwake.rift.3d.v5',old]])
   const w=read(h,h.getItem(key),true)
   assert.deepEqual(w.save,v)
   if(before.run)assert.ok(w.warning.includes('исходной версии'))
   let primary=write(h,v,h.getItem(key),old)
   assert.equal(h.getItem(legacy),old)
   assert.equal(h.getItem('voidwake.rift.3d.v5'),old)
   write(h,v,primary)
   assert.equal(read(h).save.version,version)
  }
 }
})
test('Старое активное прохождение не устанавливается, v5 с прогрессом остаётся играбельным',()=>{
 const legacyProfile={...fresh(),version:4,run:start('КОРИДОР')}
 delete legacyProfile.training
 const before=JSON.stringify(legacyProfile)
 const old=unpackProfile(before)
 assert.equal(old.oldRoute,true);assert.equal(old.v.run,null);assert.equal(old.source,4)
 assert.equal(parse(before).run.seed,'КОРИДОР')
 const v=full('hot'),r=launch(v)
 enter(r,options(r)[0].id);advance(r)
 assert.deepEqual(unpackProfile(JSON.stringify(v)).v,copied(v))
})
