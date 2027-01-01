// Isolated challenge. Same enemies for all loadouts. Uses normal input and hit detection.
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {weapons,roles,modules,by} from '../data/gear.js'
import {pilot} from './pilot.js'
import assert from 'node:assert/strict'
const builds=[
 ['ghost','twins','needle phase loop'],
 ['engineer','gravity','drone link nest'],
 ['titan','hammer','impact shatter lava'],
 ['conduit','arc','relay coil prism'],
 ['vanguard','blade','halo capacitor echo'],
 ['sniper','rail','scope rapid fire'],
 ['ghost','twins','claw fang spark'],
 ['titan','hammer','pulse renew mirror'],
 ['engineer','gravity','anchor frost shatter'],
 ['vanguard','bio','strain spore bomb'],
 ['sniper','rifle','saving flow focus'],
 ['conduit','arc','void mine bomb'],
 ['ghost','scatter','claw fang relay'],
 ['sniper','plasma','fire lava wing'],
 ['vanguard','disc','anchor coil drone']
]
for(const [role,weapon,ids] of builds){
 const r=start('ПОЛИГОН',role,weapon)
 r.mods=ids.split(' ')
 const results=[]
 for(const kind of ['elite','boss']){
  r.node=kind==='boss'?{id:'boss',kind,task:'boss',depth:7}:{id:'4-0',kind,task:'clear',depth:4}
  const s=encounter(r)
  for(let n=0;n<60*155&&!s.done;n++)tick(s,pilot(s))
  assert.ok(['reward','death'].includes(s.done))
  results.push([s.done,Math.round(s.t),s.kills,s.perfect].join('/'))
 }
 console.log([by(roles,role).name,by(weapons,weapon).name,r.mods.map(m=>by(modules,m).name).join(', '),...results].join(' | '))
}
