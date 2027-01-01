// Node and Chrome can run different V8 revisions. Distinguish any differences
// between environments from the effects of refreshing HUD in the same VM.
import {go,close,js} from './chrome.mjs'
import {evaluate} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
import {measurements} from '../suitCases7.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
function signature(s){
 const p=s.p
 return [s.role.id,s.run.specialty,s.run.sector,s.kind,s.kills,s.shots,s.hits,Math.round(s.dealt),Math.round(s.received),Math.round(p.hp*100),Math.round(s.t*60),s.done||s.complete]
}
const stand=async active=>{
 const {measurements}=await import('./tests/suitCases7.js')
 const {refresh}=await import('./src/ui.js')
 const {go,stage,g}=qa
 const mount=s=>{
  if(active==='shared')s.markerDirection=s.toward
  go('home');g.sim=s;go('battle')
 }
 const final=[]
 const total=measurements(active?mount:null,active?()=>refresh(g,stage):null,s=>final.push(window.endState7(s)))
 return {total,final}
}
try{
 await go('?qa')
 await evaluate(setupControlled)
 await js('window.endState7='+signature.toString()+';true')
 const alone=await evaluate(stand,false)
 const screen=await evaluate(stand,true)
 const shared=await evaluate(stand,'shared')
 const count=r=>r.final.filter((v,j)=>JSON.stringify(v)!==JSON.stringify(alone.final[j])).length
 console.log('Same Chrome, final outcomes differing from HUD off. Separate routes',count(screen),'shared routes',count(shared))
 if(count(screen))console.log('First difference',screen.final.find((v,i)=>JSON.stringify(v)!==JSON.stringify(alone.final[i])))
 assert.equal(alone.final.length,80)
 assert.deepEqual(screen,alone)
 const final=[]
 const local=measurements(null,null,s=>final.push(signature(s)))
 const diffs=final.flatMap((row,i)=>JSON.stringify(row)===JSON.stringify(alone.final[i])?[]:[{node:row,chrome:alone.final[i]}])
 console.log('PASS all',final.length,'fights match with or without HUD in Chrome')
 console.log('Node vs Chrome',diffs.length,'summary differences, Node overlap',local.sums.overlap,'Chrome',alone.total.sums.overlap)
 writeFileSync('readback.json',JSON.stringify({chrome:alone.total,node:local,diffs,withHUD:screen.total,shared:shared.total,different:{isolated:count(screen),shared:count(shared)}},null,1))
}finally{await close()}
