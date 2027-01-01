// Render a complete preview at a shut door. Verify isolation both in
// simulation and in Three's submitted scene, then cross back and forth.
import {go,close,size} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {evaluate} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1250,750,1.5)
 await go('?qa');await evaluate(setupControlled)
 for(const i of [0,1,2,3,4]){
  const trial=await evaluate(async i=>{
   const {stage,tick}=qa
   const {observe}=await import('./src/discovery.js')
   await take.startRoom({role:'vanguard',weapon:'blade',sector:i,kind:'battle',
    seed:'ВСТРЕЧА-'+i,node:{id:'0-0',kind:'battle',depth:0,task:'clear'},quality:i%4})
   const {s}=take,h=s.world.complex,c=h.current,d=c.ports[0],target=d.a===c?d.b:d.a
   const list=()=>JSON.stringify([target.activeTime,target.visited,target.entered,target.parked.spawns,target.parked.enemies])
   const still=list(),count=target.parked.spawns.length
   Object.assign(s.p,{x:d.x,z:d.z+4.8})
   observe(s);s.resetCamera=true
   let inspected=0
   function paint(){
    take.paint()
    const rooms=[]
    stage.root.traverse(n=>{if(n.userData.room)rooms.push(n.userData.room)})
    if(rooms.length!==1||rooms[0]!==h.current.id||!stage.env.cache.get(h.current).stat.parent)throw Error('wrong graph '+rooms)
    for(const [cell,item] of stage.env.cache){
     if(cell!==h.current&&item.stat.parent)throw Error('preview attached '+cell.id)
    }
    if(!target.visited&&(list()!==still||s.enemies.length||s.spawns.length||s.received||s.seen.size))throw Error('leak behind the door')
    if(stage.gl.getContext().isContextLost())throw Error('context lost')
    inspected++
   }
   for(let f=0;f<80&&!stage.env?.cache?.has(target);f++){tick(s);paint()}
   const entry=stage.env.cache.get(c),prepared=stage.env.cache.get(target),when=inspected
   if(!prepared||d.q||list()!==still)throw Error('invalid warmup '+when+' '+d.q)
   for(let f=0;f<6;f++){tick(s,{tapFire:f===1,aim:d});paint()}
   // Cross before or during a dodge, then turn immediately. Only real
   // player movement can change the active room during this part.
   for(const z of [-1,1,-1,1]){
    const initial=h.current
    for(let n=0;n<110&&h.current===initial;n++){
     tick(s,{z,dash:n===13&&z<0,tapFire:n===16,aim:d})
     paint()
    }
    if(initial===h.current)throw Error('failed to cross '+z+' '+s.p.z)
    if(stage.env.cache.get(c)!==entry||stage.env.cache.get(target)!==prepared)throw Error('rebuilt')
   }
   const snap=list()
   for(let n=0;n<110;n++){tick(s,{z:n<39?1:0});if(n%4===0)paint()}
   return {quality:qa.stage.quality,inspected,when,entries:target.entered,passages:d.passages,core:target.id,
    count,first:target.activeTime,stopped:snap===list(),shut:d.q===0,visits:s.world.visits,shots:s.shots,
    end:h.current===c,lost:stage.gl.getContext().isContextLost()}
  },i)
  console.log('PREVIEW',i,JSON.stringify(trial))
  assert.ok(trial.end&&trial.stopped&&trial.shut&&trial.passages===4&&trial.entries===2&&trial.count>0&&trial.first>0&&!trial.lost)
 }
 console.log('PASS parked state and invisible previews, 5 sectors, 20 crossings')
}finally{await close()}
