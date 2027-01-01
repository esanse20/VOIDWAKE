import {allMarks,approach} from './relocate.js'
import {isolated} from './relocate.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roles,modules} from '../data/gear.js'
import {techniques,feats} from '../data/perks.js'
import {events} from '../data/events.js'
import {build,encounter,tick} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
import {start,buy,resolve,take,advance,options,enter,choices,finish,chooseEvent,outcome,reroll} from '../src/run.js'
import {exchange,stash,allMods,capacity,slots,pack,present,offerID,forecast} from '../src/salvage.js'
import {fresh,parse,key,bak,legacy,read,write} from '../src/save.js'
import {reloadCode,chartCode} from '../src/controls.js'
import {pilot} from './pilot.js'
const old=readFileSync(new URL('./fixtures/profile-2.1.json',import.meta.url),'utf8')
function store(raw=old){
 const map=new Map([[key,raw]])
 return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),map}
}
test('Профиль, созданный в 2.1 · все 25 модулей, активная награда, история и привязки',()=>{
 const h=store(),before=JSON.parse(old)
 const {save:v,warning}=read(h),r=v.run
 assert.equal(warning,undefined)
 assert.equal(h.map.size,1);assert.equal(h.getItem(key),old)
 for(const k of ['codex','history','best','data','wins','total','medals'])assert.deepEqual(v[k],before[k])
 assert.deepEqual(v.roles,[...new Set([...before.roles,'cryo'])])
 assert.deepEqual(v.weapons,[...new Set([...before.weapons,'disc'])])
 for(const k of ['mods','inventory','offers','charge','credits','parts','last','stage','path'])assert.deepEqual(r[k],before.run[k])
 assert.equal(v.settings.keys.skill,'KeyX');assert.equal(chartCode(v.settings),'KeyB');assert.notEqual(reloadCode(v.settings),'KeyX')
 assert.equal(capacity(r),25)
 assert.ok(take(r,r.offers[0]))
 assert.equal(r.cargo[0],before.run.offers[0]);assert.deepEqual(r.mods,before.run.mods)
 write(h,v);assert.equal(h.getItem(legacy),old);assert.equal(h.getItem(bak),old)
 assert.ok(exchange(r,r.mods[1],r.cargo[0]))
 for(let j=0;j<20;j++)write(h,v)
 assert.equal(h.getItem(legacy),old)
 assert.equal(read(h).save.run.mods[1],before.run.offers[0])
})
test('Неполный импорт отклоняется. Резерв исходника сохраняется и при восстановлении из previous',()=>{
 const h=store('broken');h.setItem(bak,old)
 const {save:v,warning}=read(h)
 assert.ok(warning);write(h,v);write(h,v)
 assert.equal(h.getItem(legacy),old)
 for(const change of [
  r=>r.cargo=['badId'],r=>r.cargo=[r.mods[0]],r=>r.legacySlots=3,r=>r.pact='unknown',r=>r.field='unknown',
  r=>r.offers.push('gun-z'),r=>r.stats.quick=-1,r=>r.stats.links={bad:1},r=>r.infected='false',r=>r.risks=41
 ]){
   const bad=structuredClone(v);change(bad.run);assert.throws(()=>parse(JSON.stringify(bad)))
 }
})
test('Слоты и резерв · замена возможна только между отсеками. В бою работает ровно один из двух',()=>{
 const r=start('ЦЕХ')
 for(const m of modules.slice(0,slots+1))assert.ok(stash(r,m.id))
 assert.equal(r.mods.length,slots);assert.equal(r.cargo.length,1)
 const id=r.cargo[0]
 assert.ok(build(r).has('edge'));assert.ok(!build(r).has(id))
 assert.ok(exchange(r,'edge',id))
 assert.ok(!build(r).has('edge'));assert.ok(build(r).has(id))
 assert.ok(!stash(r,'edge'));assert.equal(allMods(r).length,13)
 enter(r,options(r)[0].id);assert.ok(!exchange(r,id,'edge'))
})
function launch(seed='Узел',level=0,risk=false){
 const r=start(seed,'sniper','rifle',level)
 const node=options(r).find(n=>n.kind==='battle')
 enter(r,node.id,risk)
 return r
}
function mock(r){
 resolve({run:r,sector:r.sector,kind:r.node.kind,task:r.node.task,p:{hp:r.hp,charge:r.charge},seen:new Set(),kills:9,perfect:2,accuracy:73,received:0,dealt:1100,t:19,done:'reward'})
 return r
}
test('Первая выборка · три осмысленно разных действия и отсутствие двойного получения',()=>{
 const r=mock(launch())
 const a=r.offers.map(id=>present(r,id).type)
 assert.deepEqual(a,['module','weapon','tech'])
 for(const id of r.offers){
   const v=fresh();v.run=structuredClone(r)
   const loaded=parse(JSON.stringify(v)).run
   assert.ok(take(loaded,id));assert.ok(!take(loaded,id))
   if(id==='tech')assert.ok(loaded.tech)
   else if(id.startsWith('gun-')){assert.equal(loaded.weapon,id.slice(4));assert.deepEqual(loaded.inventory,['rifle',id.slice(4)])}
   else assert.deepEqual(loaded.mods,[id])
 }
})
test('20 000 подборок · доступность каждого вида награды, карты и смена без дублей',()=>{
 const types=new Set()
 let rerolled=0
 for(let k=0;k<2000;k++)for(const role of roles){
  const r=start('ПРИЗ-'+k,role.id,role.weapon,k%11)
  r.depth=k%8;r.sector=k%5;r.hp*=k%3===0?.34:1
  r.node={kind:r.depth===7?'boss':'battle',id:r.depth+'-0',task:'clear',depth:r.depth,lane:k%3}
  const a=pack(r,choices(r,'reward',4))
  assert.equal(new Set(a).size,k%11>=8?2:3)
  assert.ok(a.every(offerID));assert.ok(forecast(r,r.node))
  const seen=new Set()
  for(const id of a){
    const q=present(r,id)
    assert.ok(q.name&&q.desc&&q.note)
    assert.ok(!seen.has(id));seen.add(id);types.add(q.type)
    if(id==='care')assert.ok(r.hp<role.hp)
  }
  if(k%10===0){
    Object.assign(r,{offers:a,stage:'reward',parts:5})
    assert.ok(reroll(r));assert.ok(r.offers.every(id=>!a.includes(id)));rerolled++
  }
 }
 assert.equal(rerolled,200*roles.length)
 assert.deepEqual(types,new Set(['module','weapon','tech','pact','energy','funds','tools','care']))
})
test('Договоры и аномалии сочетаются, временное состояние уходит на границе сектора',()=>{
 const r=launch();r.pact='voltage';r.field='solar';r.mods=['ruin']
 assert.ok(build(r).shieldMax>=6);assert.ok(build(r).power>2)
 r.field='tide';assert.equal(build(r).altCost,16);assert.equal(build(r).dashMax,1.29)
 r.depth=7;advance(r);assert.equal(r.field,null);assert.equal(r.pact,'voltage')
})
test('Станок действительно заменяет предмет. Заражение даёт ровно одну добавочную пару',()=>{
 const r=start('МЕМО')
 const memo=name=>events.find(e=>e.name===name)
 Object.assign(r,{stage:'event',node:{id:'0-0',kind:'ruin'},event:memo('Оловянный мастер').id,find:'claw',mods:['plate','wing']})
 assert.equal(outcome(r,memo('Оловянный мастер').options[0][1]).recycle,'wing')
 assert.ok(chooseEvent(r,0));assert.deepEqual(r.mods,['plate','claw'])
 r.stage='event';r.event=memo('Чёрный иней').id;r.find='fang'
 assert.ok(chooseEvent(r,0));assert.equal(r.infected,true)
 r.node={kind:'battle',task:'clear',id:'2-1',depth:2}
 const a=encounter(r),b=encounter({...r,infected:false})
 assert.equal(allMarks(a).length,allMarks(b).length+2)
 mock(r);assert.equal(r.infected,false)
})
test('Усиленная охрана добровольна, содержит элитную пару и оплачивается один раз',()=>{
 const plain=launch(),r=launch('Узел',0,true)
 const s=encounter(r)
 let seen=false
 for(let k=0;k<10800&&!s.done;k++){
   tick(s,pilot(s))
   if(s.wave===s.waves&&s.spawns.filter(q=>q.elite).length>=2)seen=true
 }
 assert.ok(seen);assert.equal(s.done,'reward');resolve(s);mock(plain)
 assert.equal(r.risks,1);assert.ok(r.research>=3);assert.ok(r.prize>=plain.prize+65)
 assert.ok(take(r,r.offers[0]));assert.ok(!r.risk)
})
test('Допуски открывают оружие, сохраняются после поражения и не дублируются',()=>{
 const v=fresh()
 for(const n of [5,0]){
  const r=start('ДОПУСК');r.stage='death';r.source='Проверка';r.risks=1;r.secrets=3
  Object.assign(r.stats,{quick:3,counters:1,links:{fuse:2,guard:3,trace:1}})
  const d=finish(v,r)
  assert.equal(d.milestones.length,n)
  assert.ok(feats.every(f=>v.weapons.includes(f.gun)))
  assert.deepEqual(parse(JSON.stringify(v)).feats,v.feats)
 }
})
for(const role of roles)test('Усиленный навык · '+techniques[role.id][0],()=>{
 const r=start('ЖЕСТ',role.id,role.weapon);r.tech=true
 r.node={task:'clear',kind:'battle',id:'0-0',depth:0}
 const s=encounter(r),p=s.p
 s.obstacles=[];s.spawns=[];s.wave=s.waves
 p.x=s.world.ring?6:0;p.z=3;isolated(s)
 const e=makeEnemy('hound',p.x,1),f=makeEnemy('hound',p.x+2.6,.7)
 for(const enemy of [e,f]){enemy.hp=enemy.max=10000;enemy.cd=100;enemy.speed=0;s.enemies.push(enemy)}
 tick(s,{skill:true,aim:e})
 if(role.id==='cryo')assert.ok(s.queue.some(q=>q.mode==='icebreak'&&q.d===50))
 if(role.id==='marrow')assert.ok(s.pack6.hunt>=2)
 if(role.id==='diver'){assert.equal(s.pack6.level,2);assert.equal(s.queue[0].d,45)}
 if(role.id==='beacon')assert.ok(s.queue.some(q=>q.d===35&&q.x===e.x&&q.z===e.z))
 if(role.id==='vanguard'){assert.ok(e.z>1&&e.slow>0);assert.equal(e.max-e.hp,105)}
 if(role.id==='sniper')assert.equal(s.stats.sources.chain,54)
 if(role.id==='ghost')assert.equal(s.queue.filter(q=>q.mode==='echoHit').length,2)
 if(role.id==='titan')assert.equal(s.queue[0].d,85)
 if(role.id==='conduit')assert.ok(s.zones.some(q=>q.kind==='ice')&&e.slow>0)
 if(role.id==='engineer'){for(let i=0;i<18;i++)tick(s);assert.equal(s.stats.sources.chain,27)}
})

test('Восстановление из профиля до миграции, если повреждены обе текущие копии',()=>{
 const h=store()
 const {save:v}=read(h)
 write(h,v);h.setItem(key,'broken');h.setItem(bak,'broken')
 const next=read(h)
 assert.match(next.warning,/обновления/)
 assert.deepEqual(next.save,v);assert.equal(next.raw,'broken')
 assert.equal(h.getItem(legacy),old)
})
test('Невалидная запись и переполнение при резервировании не затирают пригодный профиль',()=>{
 const h=store(),v=read(h).save
 v.run.cargo.push(v.run.mods[0])
 assert.throws(()=>write(h,v));assert.equal(h.map.size,1);assert.equal(h.getItem(key),old)
 v.run.cargo=[]
 h.setItem=()=>{throw new Error('QuotaExceededError')}
 assert.throws(()=>write(h,v));assert.equal(h.getItem(key),old)
})
test('Терминал не списывает кредиты за оружие, которое уже успели найти в боковом архиве',()=>{
 const r=start('Архив')
 r.stage='shop';r.goods=[{id:'arc',cost:50,gun:true}]
 r.inventory.push('arc')
 assert.equal(buy(r,0),false);assert.equal(r.credits,70)
 assert.equal(r.goods[0].sold,undefined)
})


test('Единственная копия 2.1 в previous переживает повторную запись при пустом либо отсутствующем основном ключе',()=>{
 for(const raw of [null,'','{','not a save']){
  const h=store(raw)
  if(raw===null)h.map.delete(key)
  h.setItem(bak,old)
  const {save:v,warning}=read(h)
  assert.ok(warning)
  assert.equal(v.run.mods.length,25)
  write(h,v)
  assert.equal(h.getItem(legacy),old)
  v.data+=1
  write(h,v)
  assert.equal(h.getItem(legacy),old)
  assert.equal(JSON.parse(h.getItem(bak)).version,5)
  assert.equal(read(h).save.data,v.data)
 }
})
test('Если снимку 2.1 не хватает места, единственная резервная строка остаётся доступна',()=>{
 const h=store('bad')
 h.setItem(bak,old)
 const original=new Map(h.map),v=read(h).save
 const setter=h.setItem
 h.setItem=(k,value)=>{if(k===legacy)throw Error('QuotaExceededError');setter(k,value)}
 assert.throws(()=>write(h,v),/Quota/)
 assert.deepEqual(h.map,original)
 assert.equal(read(h).save.run.mods.length,25)
})
test('При наличии рабочей предыдущей копии 3.0 снимок до миграции не создаётся',()=>{
 const h=store(null)
 const v=fresh();v.data=83
 h.setItem(bak,JSON.stringify(v))
 write(h,read(h).save)
 assert.equal(h.getItem(legacy),null)
 assert.equal(read(h).save.data,83)
})
