// Movement through optional spaces with keyboard-only headings sampled
// at reduced turn rates. This is a control test, not a graphics run.
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {fieldSurvey,steering,telemetry} from './fieldwork.js'
import {roles} from '../data/gear.js'
const yaw=.41,co=Math.cos(yaw),si=Math.sin(yaw)
const rows=[],stalls=[]
for(const [i,role] of roles.entries())for(let sector=0;sector<5;sector++)for(const cadence of [[3],[2,5,4,3]]){
 const seed='НАВИГАЦИЯ-'+i+'-'+sector,r=start(seed,role.id,role.weapon)
 Object.assign(r,{stage:'event',sector,depth:0,cleared:sector*8,node:{id:'0-1',kind:'signal',depth:0}})
 const s=encounter(r),p=s.p,move=steering(yaw),trip={}
 assert.ok(s.peaceful&&s.world.complex)
 let tickCount=0,calls=0,stuck=0,slow=0
 const w=s.world
 while(tickCount<60*95&&!trip.returned&&!s.done){
  const cmd=fieldSurvey(s,{},trip),[x,z]=move(cmd)
  const n=cadence[calls++%cadence.length]
  for(let j=0;j<n&&!s.done;j++){
   const a=p.x,b=p.z
   tick(s,{x:x*co+z*si,z:z*co-x*si,tapUse:j===0&&!!cmd.tapUse})
   if((x||z)&&Math.hypot(p.x-a,p.z-b)<.004)slow=Math.max(slow,++stuck)
   else stuck=0
   tickCount++
  }
 }
 const row={seed,role:role.id,sector,id:w.id,slow,cadence,tickCount,doors:w.complex.changes,...telemetry(s,trip)}
 rows.push(row)
 if(!trip.returned||!row.echo||row.secrets<2||row.slow>60)stalls.push({...row,at:[p.x,p.z],place:w.complex.current?.id})
}
const max=key=>Math.max(...rows.map(q=>q[key]))
console.log('KEYS',JSON.stringify({cases:rows.length,stalls:stalls.length,maxTick:max('tickCount'),maxStop:max('slow'),doors:rows.reduce((n,x)=>n+x.doors,0),layouts:[...new Set(rows.map(r=>r.id))]}))
if(stalls.length)console.log(JSON.stringify(stalls.slice(0,5)))
assert.equal(stalls.length,0)
console.log('PASS five sectors, ten suits, two keyboard cadences, first cache to exit lift')
