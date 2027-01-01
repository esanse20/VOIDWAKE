// Follow a physical route with eight-direction steering and delayed decisions.
// There is no position correction. Only the two entry checkpoints are prepared.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {start,route,enter} from '../src/run.js'
import {roles} from '../data/gear.js'
import {tick,encounter} from '../src/sim.js'
import {bank} from '../src/discovery.js'
import {steering} from './fieldwork.js'
import {survey,facts} from './relief5.js'
import {deliberate} from './choices.js'

const yaw=Number(readFileSync(new URL('../src/view.js',import.meta.url),'utf8').match(/export const yaw=([.0-9]+)/)[1])
function startAt(r,sector,depth,kind){
 Object.assign(r,{stage:'map',path:[],sector,depth,cleared:8*sector+depth})
 const rows=route(r)
 let next=rows[depth].find(q=>q.kind===kind&&!q.closed)
 const id=next.id
 for(let j=depth-1;j>=0;j--){
  next=rows[j].find(x=>x.next.includes(next.id)&&!x.closed)
  r.path.unshift(next.id)
 }
 enter(r,id)
 return encounter(r)
}
function navigate(s,gap){
 const steer=steering(yaw),trip={},cos=Math.cos(yaw),sin=Math.sin(yaw)
 for(let j=0;j<6000&&!s.done;){
  const cmd=survey(s,deliberate(s),trip)
  const [a,b]=steer(cmd)
  // Vary the gap occasionally to approximate the cost of a long frame.
  const held=gap+(j%17===0?2:0)
  for(let k=0;k<held&&!s.done;k++,j++){
   const tapUse=k===0&&!!cmd.tapUse
   tick(s,{x:a*cos+b*sin,z:b*cos-a*sin,use:tapUse||cmd.use,tapUse})
  }
 }
 const {x,z}=s.p
 assert.equal(s.done,'terminal',JSON.stringify({seed:s.run.seed,gap,j:s.run.depth,sector:s.sector,x,z,trip,progress:s.world.depot?.progress,contact:s.world.depot?.last,opened:s.world.depot?.open,selected:s.world.depot?.taken}))
 return facts(s,trip)
}
for(const gap of [3,4,5])test('Мост, две пластины и лифт с восемью направлениями · опрос каждые '+gap+' тактов',()=>{
 const role=roles.find(r=>r.id==='engineer'),marked=new Set()
 for(let sector=0;sector<5;sector++)for(let j=0;j<3;j++){
  const r=start(j?'ЗАХОД-'+sector+j:'РЕЙС-43',role.id,role.weapon,1,{specialty:'crewman',protocols:['shift']})
  const beacon=startAt(r,sector,2,'signal')
  navigate(beacon,gap);bank(beacon)
  assert.ok(r.contour.chain)
  r.contour.chain.tone=j
  const room=startAt(r,sector,3,'shop'),log=navigate(room,gap)
  assert.equal(log.lift,true)
  assert.equal(log.plates,2)
  assert.ok(log.choice)
  assert.equal(room.world.echo.used,true)
  bank(room)
  assert.equal(r.contour.found,1)
  assert.equal(r.contour.chain,null)
  marked.add(room.world.depot.sequence.join(''))
 }
 assert.equal(marked.size,3)
})
