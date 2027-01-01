import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,parse} from '../src/save.js'
import {start} from '../src/run.js'
import {encounter} from '../src/sim.js'
import {localize} from '../src/compartments.js'
import {foundCards,discover,recall,knownKeys,cards,cardView} from '../src/lessons8.js'
import {roles} from '../data/gear.js'
const room=()=>{
 const r=start('ВЕГА-1','sniper','rifle')
 Object.assign(r,{stage:'battle',node:{id:'0-0',kind:'battle',task:'clear',depth:0}})
 return encounter(r)
}
test('Профиль переносит очередь. Статус изучения переживает перезапуск, сброс подтверждается отдельно',()=>{
 const v=fresh()
 assert.ok(discover(v,'hatch'))
 assert.ok(!discover(v,'hatch'))
 assert.deepEqual(v.lessons8.waiting,['hatch'])
 const a=parse(JSON.stringify(v))
 recall(a,'hatch')
 assert.ok(!discover(a,'hatch'))
 assert.deepEqual(parse(JSON.stringify(a)).lessons8.waiting,[])
 for(const bad of [{waiting:['hatch'],seen:[]},{waiting:[],seen:['__proto__']},{waiting:[],seen:['lift','lift']}])assert.throws(()=>parse(JSON.stringify({...a,lessons8:bad})))
})
test('Обнаружение не пересекает стену, проверяет дальность и прямую видимость',()=>{
 const s=room(),d=s.world.complex.current.ports[0],h=s.world.complex
 const obj={kind:'med',x:d.x+d.di*.8,z:d.z+d.dj*.8}
 if(h.at(obj)===h.current){obj.x-=d.di*1.6;obj.z-=d.dj*1.6}
 s.world.sites.push(obj)
 Object.assign(s.p,{x:2*d.x-obj.x,z:2*d.z-obj.z})
 localize(s)
 assert.ok(!foundCards(s).includes('med'))
 assert.ok(foundCards(s).includes('hatch'))
 Object.assign(s.p,obj);localize(s)
 assert.ok(foundCards(s).includes('med'))
 s.lineOfSight=()=>false
 assert.ok(!foundCards(s).includes('med'))
 Object.assign(s.p,s.start);localize(s)
 assert.ok(!foundCards(s).includes('med'))
})
test('У каждого костюма есть свой приём. Ввод берётся из настроек',()=>{
 const v=fresh();v.settings.keys.skill='KeyP'
 for(const role of roles){
  const k='skill-'+role.id
  assert.ok(knownKeys.includes(k))
  assert.match(cardView(k,v.settings),/>P</)
 }
 for(const id of knownKeys){
  assert.ok(cards[id])
  assert.ok(cardView(id,v.settings).includes("demos9/"+id+".mp4"))
  assert.match(cardView(id,v.settings),/<video muted playsinline/)
  assert.doesNotMatch(cardView(id,v.settings),/undefined|NaN/)
 }
})
