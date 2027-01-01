import test from 'node:test'
import assert from 'node:assert/strict'
import {normalize,scenario,deploy,kinds,tasks,record,beginRecord,playback,trace,frameLimit} from '../src/labScenario.js'
import {graph} from '../src/map.js'
import {pilot} from './pilot.js'
import {tick,encounter} from '../src/sim.js'
const launch=q=>{const c=normalize(q),s=encounter(scenario(c),()=>{});deploy(s,c);return s}
test('Стенд запускает все типы отсеков и все их задания',()=>{
 for(let sector=0;sector<5;sector++)for(const kind of kinds)for(const task of tasks[kind]||['']){
   const s=launch({kind,sector,task})
   assert.equal(s.kind,kind);assert.equal(s.sector,sector)
   if(task)assert.equal(s.task,task)
   tick(s,{})
 }
})
test('Каждый выбранный узел передаёт тип, задание и шаг реального маршрута',()=>{
 for(const level of [0,6,10])for(let sector=0;sector<5;sector++)for(const n of graph('ЛАБ-1',sector,level).flat()){
  const r=scenario({level,sector,seed:'ЛАБ-1',node:n.id})
  assert.deepEqual(r.node,n);assert.equal(r.depth,n.depth)
 }
})
test('Ручные волны сохраняют стража и ограничены десятью существами',()=>{
 const group=Array.from({length:10},()=>['orb',true])
 const b=launch({kind:'boss',group})
 assert.equal(b.spawns.length,10)
 const s=launch({kind:'battle',group})
 assert.equal(s.spawns.length,10);assert.equal(s.waves,1)
 assert.equal(normalize({kind:'shop',group}).group.length,0)
})
for(const q of [
 {kind:'boss',sector:0,role:'vanguard',weapon:'blade'},
 {kind:'elite',sector:3,role:'conduit',weapon:'plasma',field:'solar',ready:true,tech:true,mods:['lava','coil','drone','link']},
 {kind:'battle',sector:1,role:'sniper',weapon:'rail',level:5,risk:true,mods:['frost','shatter']},
 {kind:'battle',sector:4,role:'engineer',weapon:'disc',group:[['mirror',true],['warden',false],['shell',false]]},
 {kind:'station',sector:2,task:'destroy',role:'ghost',weapon:'scatter',risk:true}
])test('Покадровый повтор · '+q.weapon,()=>{
 const s=launch(q),tape=beginRecord(q)
 for(let j=0;j<2700&&!s.done&&!s.vault;j++){
  const i=pilot(s);assert.ok(record(tape,i));tick(s,i)
 }
 tape.check=trace(s)
 const back=playback(JSON.parse(JSON.stringify(tape))),p=launch(back.config)
 let i
 while(i=back.next())tick(p,i)
 assert.equal(trace(p),tape.check)
})
test('Некорректные варианты и повреждённые записи не запускаются',()=>{
 for(const q of [null,{mods:['x']},{kind:'car'},{sector:5},{group:[['hound']]},{group:[['alien',true]]},{node:'8-4'},{pact:'toString'},{field:'false'},{auto:1},{seed:' '},{level:-1}])assert.throws(()=>normalize(q))
 const t=beginRecord({});for(let i=0;i<60;i++)record(t,{x:1,fire:true})
 t.check='test';assert.equal(t.rows.length,1);assert.equal(playback(t).total,60)
 for(const q of [{count:61},{count:frameLimit+1},{rows:[[60,{x:Infinity}]]},{format:'x'},{rows:[[60,{aim:{x:1,z:600}}]]}])assert.throws(()=>playback({...t,...q}))
})
