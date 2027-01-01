import test from 'node:test'
import assert from 'node:assert/strict'
import {circuits,linked} from '../data/circuits.js'
import {modules,by} from '../data/gear.js'
import {research} from '../data/world.js'
import {start,enter,advance,options,buy} from '../src/run.js'
import {plan,plans,pin,order,pointsTo} from '../src/workshop.js'
import {fresh,parse} from '../src/save.js'
import {exchange} from '../src/salvage.js'
function shop(){
 for(let n=0;n<100;n++){
  const r=start('ЦЕХ-'+n)
  for(let i=0;i<3;i++){enter(r,options(r).at(-1).id);advance(r)}
  const stop=options(r).find(n=>n.kind==='shop')
  if(!stop)continue
  enter(r,stop.id);return Object.assign(r,{visited:true,goods:[],credits:310,parts:4})
 }
 throw Error('no shop')
}
const round=r=>parse(JSON.stringify({...fresh(),run:r})).run
for(const c of circuits)test('Синтез недостающей части · '+c.name,()=>{
 const r=shop()
 const equipped=c.a.find(id=>by(modules,id))
 assert.ok(equipped)
 r.mods=[equipped];r.unlocked=[...research]
 assert.ok(pin(r,c.id))
 const p=plan(r,c.id)
 assert.equal(p.state,'match');assert.equal(plans(r)[0].c,c)
 assert.ok(pointsTo(r,p.m.id))
 assert.ok(order(r,c.id));assert.equal(r.credits,310-p.price);assert.equal(r.parts,2)
 assert.ok(linked(r).includes(c));assert.equal(pointsTo(r,p.m.id),false)
 const loaded=round(r)
 assert.equal(loaded.forged,p.m.id);assert.equal(loaded.wish,c.id)
 assert.ok(!order(loaded,c.id));assert.equal(loaded.parts,2)
 assert.equal(plan(loaded,c.id).state,'live')
 advance(loaded);enter(loaded,options(loaded)[0].id);assert.equal(loaded.forged,undefined)
})
test('Заказ рядом с покупкой, в резерв с полным костюмом, замена при выходе',()=>{
 const r=shop();r.mods=['claw','frost',...modules.filter(m=>!['claw','fang','shatter','frost'].includes(m.id)).slice(0,10).map(m=>m.id)]
 r.goods=[{id:'shatter',cost:85}]
 assert.equal(plan(r,'glass').shelf,0)
 assert.equal(order(r,'glass'),false);assert.equal(r.credits,310)
 assert.ok(buy(r,0));assert.equal(plan(r,'glass').state,'spare')
 assert.ok(order(r,'pierce'));assert.deepEqual(r.cargo,['shatter','fang'])
 assert.equal(order(r,'glass'),false)
 const loaded=round(r);advance(loaded)
 assert.ok(exchange(loaded,loaded.mods[7],'fang'))
 assert.ok(linked(loaded).some(q=>q.id==='pierce'))
})
test('Без образца, деталей, оплаты, посещения терминала или права на второй заказ ресурсы сохраняются',()=>{
 const r=shop()
 assert.equal(plan(r,'glass').state,'empty')
 assert.equal(order(r,'glass'),false)
 r.mods=['frost']
 for(const change of [{parts:1},{credits:30},{stage:'battle'},{visited:false},{forged:'frost'}]){
  const altered={...structuredClone(r),...change},initial=JSON.stringify(altered)
  assert.equal(order(altered,'glass'),false);assert.equal(JSON.stringify(altered),initial)
 }
 assert.ok(!pin(r,'none'));assert.ok(!order(r,'none'))
 assert.throws(()=>round({...r,wish:'unsaved'}));assert.throws(()=>round({...r,forged:'edge'}))
})
test('Образец с оружия или специализации, корректное снятие отметки',()=>{
 const r=shop();r.weapon='gravity';r.inventory.push('gravity')
 assert.equal(plan(r,'storm').m.id,'coil')
 r.role='engineer';assert.equal(plan(r,'lock').m.id,'link')
 assert.ok(pin(r,'lock'));assert.ok(pointsTo(r,'link'))
 assert.ok(pin(r,'lock'));assert.ok(!pointsTo(r,'link'))
 r.stage='battle';assert.equal(pin(r,'glass'),false)
})
test('Только полученная эмаль сохраняется в файле профиля',()=>{
 const v=fresh();v.paint='tempo'
 assert.throws(()=>parse(JSON.stringify(v)))
 v.feats.push(v.paint)
 assert.equal(parse(JSON.stringify(v)).paint,v.paint)
 v.paint='unknown';assert.throws(()=>parse(JSON.stringify(v)))
})

