// Standalone generator stress: matched hands without moving any actors or
// claiming campaign completions. No lasting save is written.
import {engine} from './flight.mjs'
import assert from 'node:assert/strict'
const [path,n='1200']=process.argv.slice(2)
assert.ok(path&&+n>0,'node rejections.mjs <game> [seed count]')
const A=await engine(path)
const names=['tech','tools','plate','wake','pact-haste','gun-rail','care']
const table={}
for(const key of names)table[key]=Object.fromEntries([0,1,2,3,5].map(k=>[k,{hands:0,seen:0,retained:0,new:0}]))
const check=offers=>{
 assert.ok(offers.length&&offers.length<=3)
 assert.equal(offers.length,new Set(offers).size)
 assert.ok(offers.every(A.offerID))
}
const hand=r=>A.pack(r,A.choices(r,'reward',4,false))
let swaps=0,rotated=0,declined=0,offered=0,changes=0
for(let i=0;i<+n;i++)for(const role of A.roles){
 const seed='ОТКАЗ-'+i
 const level=[0,5,10][i%3]
 const r=A.start(seed,role.id,role.weapon,level)
 // Same neutral, synthetic non-boss contexts in both games. Vary lane and
 // risk-neutral card band, and avoid a mandatory first-room hand.
 r.sector=(Math.floor(i/3)+1)%5;r.depth=1+Math.floor(i/15)%6
 const lane=Math.floor(i/90)%3
 r.cleared=r.sector*8+r.depth
 r.node={kind:'battle',task:'clear',depth:r.depth,lane,id:r.depth+'-'+lane}
 r.stage='reward';r.parts=12
 const baseHP=r.hp
 for(const name of names){
  r.hp=name==='care'?baseHP*.3:baseHP
  let baseline
  for(const key of [0,1,2,3,5]){
   r.declined=key?{[name]:key}:{}
   const current=hand(r)
   check(current)
   if(!key)baseline=current
   const offered=current.includes(name),shown=baseline.includes(name),cell=table[name][key]
   cell.hands++;cell.seen+=+offered;cell.retained+=+(shown&&offered);cell.new+=+(!shown&&offered)
   if(!A.modern)assert.deepEqual(current,baseline)
   if(i%71===0)assert.deepEqual(hand(r),current,'draw consumes mutable state')
  }
 }
 r.hp=baseHP;r.declined={};r.offers=hand(r)
 // Here only real transitions are used to record the decline counters.
 const before=[...r.offers]
 offered+=before.length
 if(A.reroll(r)){
  swaps++
  check(r.offers)
  assert.ok(!r.offers.some(x=>before.includes(x)))
  rotated+=before.filter(id=>r.declined?.[id]>0).length
 }
 const next=[...r.offers]
 const rotation={...r.declined}
 if(A.take(r,null)){
  declined+=next.length
  changes+=next.filter(id=>(r.declined?.[id]||0)>(rotation[id]||0)).length
 }
}
console.log(JSON.stringify({version:A.tag,codes:+n,hands:+n*A.roles.length,table,
  transitions:{swaps,offered,rotated,declined,changes}},null,2))
