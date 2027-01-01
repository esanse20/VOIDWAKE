// 4.0 map census and paired runs actually reaching the rare recycling event.
// Candidate selection uses only the layout and the deterministic first ruin,
// never a win, a hero's health, a replacement item or a battle outcome.
import {engine,flight} from './flight.mjs'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [path,job='census',count='3000',resume]=process.argv.slice(2)
assert.ok(path&&+count>=100,['node foundry.mjs <4.0> <census|pairs> [count] [resume.jsonl]'])
const game=await engine(path)
assert.equal(game.tag,'4.0')
const {graph}=await game.lib('src/map')
const choices=[]
const census={}
for(let level=0;level<=10;level++){
 const row=census[level]={maps:0,locations:0,anyRuins:0,firstMelter:0}
 const picked=[0,0]
 for(let i=1;i<=+count;i++){
  const seed='ПЛАВКА-'+String(i).padStart(4,'0')
  let used=false
  for(let season=0;season<5;season++){
   const map=graph(seed,season,level)
   row.maps++
   const ruins=map.flat().filter(x=>x.kind==='ruin')
   row.locations+=ruins.length
   if(used||!ruins.length)continue
   used=true
   row.anyRuins++
   const ruin=ruins[0]
   assert.equal(ruin.depth,1)
   assert.ok(map[0].every(n=>n.next.includes(ruin.id)))
   const q=game.start(seed,'titan','hammer',level)
   Object.assign(q,{sector:season,depth:1,path:[map[0][0].id],cleared:season*8+1})
   game.enter(q,ruin.id,false)
   const {options}=game.by(game.events,q.event)
   if(!options.some(o=>o[1].recycle))continue
   row.firstMelter++
   const band=Number(season>1)
   if(picked[band]>=3||![0,5].includes(level))continue
   picked[band]++
   choices.push({seed,level,sector:season+1,event:q.event})
  }
 }
 if(level>=6)assert.equal(row.locations,0)
}
if(job==='census'){
 console.log(JSON.stringify({version:game.tag,codes:+count,census,choices},null,2))
}else{
 assert.equal(job,'pairs')
 assert.equal(choices.length,12)
 const done=new Set(resume&&existsSync(resume)?readFileSync(resume,'utf8').trim().split('\n').filter(Boolean).map(row=>JSON.parse(row).id):[])
 for(const {seed,level,sector,event}of choices)for(const {id:role,weapon:gun}of game.roles)for(const policy of ['keep','recycle']){
  const id=[game.tag,'foundry',seed,level,role,gun,policy].join('/')
  if(done.has(id))continue
  const result=flight(game,{id,job:'foundry',seed,level,role,gun,policy})
  if(result.cleared>=(sector-1)*8+2)assert.ok(result.economy.events.some(([i,e])=>i===(sector-1)*8+2&&e===event))
  console.log(JSON.stringify(result))
 }
}
