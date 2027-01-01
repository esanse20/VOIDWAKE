import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trip} from '../src/scout.js'
import {encounter,tick} from '../src/sim.js'
import {start,route} from '../src/run.js'
import {deliberate} from './choices.js'
import {fieldSurvey,steering,telemetry} from './fieldwork.js'

// No direct writes to player coordinates. Simulate the real driver's WASD
// quantisation, changing key state every 50–83 ms instead of on every step.
const angle=.41,co=Math.cos(angle),si=Math.sin(angle)
function hike(s,cycle){
 const memory={},move=steering(angle)
 for(let t=0;t<1600&&!s.done;t++){
  const i=fieldSurvey(s,deliberate(s),memory),[x,z]=move(i)
  for(let f=0;f<cycle[t%cycle.length];f++){
   const press=!!i.tapUse&&f===0
   tick(s,{x:x*co+z*si,z:z*co-x*si,use:press||!!i.use,tapUse:press})
  }
 }
 const field=telemetry(s,memory)
 assert.ok(s.done&&field.echo&&field.returned&&field.secrets===2,
  JSON.stringify({seed:s.run.seed,sector:s.sector,room:s.world.id,location:[s.p.x,s.p.z],field}))
 return field
}
test('Пеший маршрут · все пять разведок с дискретным вводом и обратным лифтом',()=>{
 for(let n=0;n<5;n++){
  const s=encounter(trip(n,'ЭОС-7'))
  const f=hike(s,[3,3,4,3,5])
  assert.equal(f.relay,true)
  assert.equal(s.done,'terminal')
 }
})
test('Маршрут к сигналам · первые схемы ЛАБ-2 и возврат через шлюз после зачистки',()=>{
 for(let sector=0;sector<5;sector++){
  const r=start('ЛАБ-2','sniper','rifle')
  r.sector=sector
  for(const node of route(r)[0]){
   r.node=node
   const s=encounter(r)
   // Only the walk after a victory is under test here. Chrome fights the
   // waves for real in the separate signals suite.
   s.complete=true;s.spawns=[];s.enemies=[];s.items=[]
   const f=hike(s,[3,4,3,4,5])
   assert.ok(f.bridge)
   assert.equal(s.done,'reward')
  }
 }
})
