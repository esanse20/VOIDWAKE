import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {deliberate} from './choices.js'
import {dist} from '../src/room.js'
import {destination,nextDoor} from '../src/compartments.js'

// Ask for guidance during every combat step in four specialist suits.
// Compare the reactive pilot with an identical run without the arrow. Compare every input direction.
for(const [role,weapon,style] of [['cryo','disc','sleet'],['marrow','bio','briar'],['diver','scatter','ballast'],['beacon','plasma','solo']]){
 test('Подсказка направления не меняет движение и бой · '+style,()=>{
  const create=i=>{
   const r=start('ПРИБОР-79',role,weapon,0,{specialty:style})
   Object.assign(r,{stage:'battle',sector:i,depth:4,mods:['phase','plate','guard','motor','renew'],node:{kind:'battle',depth:4,id:'4-0',task:'clear'}})
   return encounter(r)
  }
  let reads=0
  for(let i=0;i<5;i++){
   const a=create(i),s=create(i),p=s.p
   for(let j=0;j<60*192&&!a.done&&!a.complete;j++){
    const guide=!s.spawns.length&&!s.enemies.length&&destination(s)
    const target=guide?nextDoor(s,guide)||guide:s.enemies.filter(e=>e.hp>0&&dist(e,p)>5.5).sort((a,b)=>dist(p,a)-dist(p,b))[0]
    if(target&&!s.lineOfSight(p,target,.14)){
     const q=s.markerDirection(p,target)
     assert.ok(Number.isFinite(q.x+q.z))
     reads++
    }
    const l=deliberate(a),r=deliberate(s)
    assert.equal(l.x,r.x)
    assert.equal(l.z,r.z)
    tick(a,l);tick(s,r)
   }
   assert.ok(a.complete||a.done)
   for(const k of ['shots','hits','kills','dealt','received','done','complete'])assert.equal(s[k],a[k])
  }
  assert.ok(reads>100)
 })
}
