// Sequential, not a resampling of payouts. Every pilot owns only the
// default gear until actual earnings can pay for an upgrade or suit.
import assert from 'node:assert/strict'
import {roles,by} from '../data/gear.js'
import {nodes} from '../data/academy.js'
import {labCost} from '../src/components.js'
import {embark,learn,canLearn,assign,tuition} from '../src/academy.js'
import {start,finish,enter,resolve,options} from '../src/run.js'
import {fresh,parse} from '../src/save.js'
import {encounter,tick} from '../src/sim.js'
import {trip} from './cohort7.mjs'
const total=nodes.reduce((n,k)=>n+k.cost,0)
const suits=roles.filter(r=>!fresh().roles.includes(r.id))
const costs=suits.reduce((n,r)=>n+labCost(r.id),0)
const paid=v=>v.roles.reduce((n,id)=>n+(fresh().roles.includes(id)?0:labCost(id)),0)
function buyPilot(v){
 const role=suits.find(r=>!v.roles.includes(r.id)&&v.data>=labCost(r.id))
 if(!role)return false
 v.data-=labCost(role.id)
 v.roles.push(role.id)
 if(!v.weapons.includes(role.weapon))v.weapons.push(role.weapon)
 return true
}
function purchases(v,approach){
 const research=()=>{
  const q=canLearn(v).sort((a,b)=>a.cost-b.cost)[0]
  if(!q)return false
  assert.ok(learn(v,q.id));return true
 }
 if(approach===0){while(research()){}}
 if(approach===1){while(buyPilot(v)){}}
 if(approach===2){research();buyPilot(v)}
 while(research()){}
 while(buyPilot(v)){}
 if(!v.training.mode&&v.training.owned.includes('sealant'))assert.ok(assign(v,'sealant'))
}
function career(index,strategy){
 let v=fresh(),minutes=0,account=0,firstNode,firstSuit,fullCrew,allNodes
 for(let turn=0;turn<12&&!(firstSuit&&allNodes&&fullCrew);turn++){
  const role=by(roles,v.roles[(turn+index)%v.roles.length])
  const level=v.wins?(turn+index)%4:0
  const r=trip({trial:(turn+3*index)%12,role,level,strategy,trained:!!v.training.owned.length,profile:v})
  assert.equal(v.data,r.earn+v.history[0].receipt7.before)
  minutes+=r.time/60;account+=r.earn
  purchases(v,index)
  assert.equal(v.data+tuition(v)+paid(v),account)
  v=parse(JSON.stringify(v))
  const stage={turn:turn+1,minutes:Math.round(minutes*10)/10}
  if(v.training.owned.length)firstNode??=stage
  if(v.roles.length>3)firstSuit??=stage
  if(v.training.owned.length===nodes.length)allNodes??=stage
  if(v.roles.length===roles.length)fullCrew??=stage
 }
 assert.equal(v.training.owned.length,25)
 assert.equal(v.roles.length,10)
 return {strategy,spending:['training','crew','alternate'][index],firstNode,firstSuit,allNodes,fullCrew,account,spent:tuition(v)+paid(v),total:v.total,wins:v.wins,earnings:v.history.map(x=>x.gain).reverse()}
}
console.log(JSON.stringify({total,costs}))
for(const [i,t]of ['cadet','tactical','salvage'].entries())console.log(JSON.stringify(career(i,t)))

