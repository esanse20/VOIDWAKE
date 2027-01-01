import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {tick,encounter,inside} from '../src/sim.js'
import {stabilizer} from '../src/stabilizer7.js'
import {pilot} from './pilot.js'
import {scanPattern} from './floorProbe7.js'
const trials=[['petals',1],['horizon',4],['echo',2],['echo',3],['echo',4]]
function scene(trial,sector,level){
 const r=start('ЗАМЕР-5','sniper','rifle',0)
 const depth=trial==='echo'?6:7
 Object.assign(r,{stage:'battle',sector,depth,difficulty:level,mods:['edge','plate','rapid','wing','guard','claw','fang','renew','pulse','mirror'],
   node:{kind:'boss',id:depth+'-0',task:'boss',depth,trial}})
 return encounter(r)
}
for(const [trial,sector] of trials)for(const level of [7,8,9,10]){
 test('Стабилизатор в открытой дуэли · '+trial+' · сектор '+(sector+1)+' · ступень '+level,()=>{
  const s=scene(trial,sector,level)
  assert.equal(s.run.edition,9)
  assert.equal(s.obstacles.length,0)
  const snapshots=[]
  const row={}
  for(let n=0;n<60*132&&!s.done;n++){
   tick(s,pilot(s))
   const fresh=s.warns.filter(o=>o.owner.fault&&o.time===o.delay)
   if(fresh.length){
    snapshots.push(fresh.map(q=>q.kind))
    scanPattern(s,row)
   }
  }
  assert.ok(s.done)
  assert.ok(snapshots.length>0)
  assert.ok(row.floor.n>0)
  assert.equal(row.floor.shut,0)
  assert.equal(row.floor.none,0)
  for(const sample of snapshots)assert.deepEqual(sample,level>=9?['circle','ring']:['circle'])
 })
}
test('У внутреннего края открытой арены остаётся путь отхода. На шестой ступени импульс не появляется',()=>{
 const s=scene('horizon',4,6)
 for(let i=0;i<60*7;i++)tick(s,pilot(s))
 assert.ok(!s.warns.some(o=>o.owner.fault))
 for(const x of [-1,1])for(const z of [-1,1]){
  const a=scene('horizon',4,10)
  Object.assign(a.p,{x:x*(a.w-.5),z:z*(a.h-.5),vx:3*x,vz:3*z})
  stabilizer(a,inside)
  assert.equal(a.warns.length,2)
  const row={}
  scanPattern(a,row)
  assert.equal(row.floor.shut,0)
 }
})
