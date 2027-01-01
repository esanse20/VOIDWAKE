// A middle case between a perfect streak and the arithmetic estimate.
// Each of nine profiles starts empty. No resampling, gifts or scripted deaths.
// Include the four blueprints and progressive changes in control policy.
import assert from 'node:assert/strict'
import {trip} from './cohort7.mjs'
import {roles,by} from '../data/gear.js'
import {research} from '../data/world.js'
import {nodes} from '../data/academy.js'
import {labCost} from '../src/components.js'
import {learn,assign,tuition,canLearn} from '../src/academy.js'
import {fresh} from '../src/save.js'
import {unpackProfile} from '../src/profileTransfer.js'
const reserve=new Set(fresh().roles)
const track=(v,all,id)=>all.find(q=>!v.includes(q.id||q)&&(!id||id(q)))
function spend(v){
 const bought=[]
 function next(){
  const item=canLearn(v).sort((a,b)=>a.cost-b.cost)[0]
  if(!item)return false
  assert.ok(learn(v,item.id));bought.push(item.id);return true
 }
 if(!v.training.owned.length)next()
 const blueprint=track(v.unlocked,research)
 if(blueprint&&v.data>=4){v.data-=4;v.unlocked.push(blueprint);bought.push(blueprint)}
 // Limit the player to one new class at each visit to the hangar.
 const crew=track(v.roles,roles,q=>labCost(q.id)<=v.data)
 if(crew){
  v.data-=labCost(crew.id);v.roles.push(crew.id)
  v.weapons=[...new Set(v.weapons.concat(crew.weapon))]
  bought.push(crew.id)
 }
 while(next()){}
 if(!v.training.mode&&v.training.owned.includes('sealant'))assert.ok(assign(v,'sealant'))
 return bought
}
function mixed(index){
 let v=fresh(),seconds=0,prior=0,progress={},turns=[]
 const roster=['vanguard','sniper','cryo']
 for(let j=0;j<20&&!progress.all;j++){
  const choice=j<4?roster[(index+j)%3]:v.roles[(j+index)%v.roles.length]
  const strategy=j<4?'apprentice':j<7?'cadet':j%3===0?'rush':j%3===1?'tactical':'salvage'
  const role=by(roles,choice),level=Math.min(3,Math.max(0,v.wins-1))
  const result=trip({trial:(j+index)%12,role,level,strategy,profile:v,trained:!!v.training.owned.length})
  const {seed,time,source,won,earn,cleared}=result
  prior+=earn;seconds+=time
  assert.equal(v.data,earn+v.history[0].receipt7.before)
  const bought=spend(v)
  const costs=tuition(v)+v.unlocked.length*4+v.roles.reduce((a,id)=>a+(reserve.has(id)?0:labCost(id)),0)
  assert.equal(costs+v.data,prior)
  const copy=unpackProfile(JSON.stringify(v)).v
  assert.deepEqual(copy,JSON.parse(JSON.stringify(v)))
  v=copy
  const n=v.training.owned.length,stage={attempt:j+1,seconds}
  turns.push({seed,time,source,won,earn,cleared,bought,role:choice,strategy,level,nodes:n,pilots:v.roles.length,blueprints:v.unlocked.length,spent:costs,balance:v.data})
  if(n)progress.first??=stage
  if(v.roles.length>3)progress.suit??=stage
  if(n>=13)progress.half??=stage
  if(n===25)progress.tree??=stage
  if(v.roles.length===10&&n===25&&v.unlocked.length===research.length)progress.all=stage
 }
 assert.equal(v.total,turns.length)
 assert.equal(nodes.length,25)
 assert.equal(v.roles.length,10)
 assert.equal(v.training.owned.length,25)
 assert.equal(turns.at(-1).spent,350)
 assert.ok(progress.all)
 return {index,attempts:v.total,wins:v.wins,seconds,progress,turns}
}
const size=+(process.argv[2]||9)
for(let i=0;i<size;i++)console.log(JSON.stringify(mixed(i)))
