import {start} from '../src/run.js'
import {encounter} from '../src/sim.js'
import {chartLeg,lights,steeringPoint} from '../src/navigator.js'
import {tickDoors,localize} from '../src/compartments.js'
import assert from 'node:assert/strict'
const rows=[],issues=[]
for(let i=0;i<100;i++){
 const r=start('ШЛЮЗ-'+i,'sniper','rifle')
 Object.assign(r,{sector:i%5,depth:3,node:{kind:'battle',task:'clear',depth:3,id:'3-2'}})
 const s=encounter(r),p=s.p
 s.complete=true;s.world.tileAt(p.x,p.z).visited=true
 let steps=0,marks=0,turns=0,bad
 for(const [index,goal]of [s.door,s.world.scan||s.start].entries()){
  const range=()=>Math.hypot(p.x-goal.x,p.z-goal.z)
  let current,to
  for(let n=0;n<2000&&range()>1.55;n++){
   if(n%4===0||current!==s.world.complex.current){
    current=s.world.complex.current
    const nav=chartLeg(s,goal,index===1)
    to=steeringPoint(s,nav)
    if(!to){bad={index,n,why:nav.label};break}
    if(nav.path.length>1)turns++
    const dots=lights(s,nav)
    marks+=dots.length
    for(const dot of dots)assert.ok(!s.blocked(dot,.42))
   }
   tickDoors(s,1/60)
   const d=s.toward(p,to)
   s.move(p,d.x*.1,d.z*.1);s.t+=1/60;steps++
   localize(s)
  }
  if(bad||range()>1.55){
   issues.push({i,index,steps,p:[p.x,p.z],to,range:range(),bad});break
  }
 }
 rows.push({i,steps,marks,turns})
}
console.log(JSON.stringify({total:rows.length,steps:rows.reduce((n,r)=>n+r.steps,0),marks:rows.reduce((n,r)=>n+r.marks,0),obstacles:rows.filter(r=>r.turns).length,issues}))
assert.equal(issues.length,0)
