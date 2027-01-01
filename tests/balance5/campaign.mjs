import {engine,flight} from './flight.mjs'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [path,job='grid',count='1',first='1',resume]=process.argv.slice(2)
assert.ok(path&&+count>0&&+first>0,'node campaign.mjs <game> <grid|economy|levels|weapons> [count] [first] [resume.jsonl]')
const game=await engine(path)
const plans={
 grid:[[0,5,10],['supply','breach']],
 economy:[[0,5,10],['shelf','supply','keep','recycle']],
 levels:[[1,2,3,4,6,7,8,9],['supply']],
 weapons:[[0],['supply']],
 sample:[[0,10],['supply','breach']],
 outfitSample:[[0,10],['supply','breach']],
 outfit:[[0,5,10],['supply','breach']],
 builds:[[5,10],['plain','pulse','guard','first','second','transfer','trial']],
 protocols:[[5],Array.from({length:16},(_,i)=>String(i))],
 duties:[[5],Object.keys(game.duties||{})],
 reuse:[[0,10],['leave','scrap','reclaim']],
}
assert.ok(plans[job],job)
if(!game.modern)assert.ok(['grid','economy','levels','weapons','sample'].includes(job))
const [levels,policies]=plans[job]
const list=game.roles.map(q=>[q.id,q.weapon])
const builds=job==='weapons'?game.roles.flatMap(q=>game.weapons.map(w=>[q.id,w.id])):list
const prefix={outfitSample:'ПРОБА',builds:'СБОРКА',protocols:'БЕЗДНА',duties:'НАРЯД',reuse:'ПЕРЕПЛАВКА',economy:'ОБМЕН',sample:'ПРОБА',weapons:'ОРБИТА',levels:'УРОВЕНЬ'}[job]||'ВЫХОД'
const ids=new Set(resume&&existsSync(resume)?readFileSync(resume,'utf8').trim().split('\n').filter(Boolean).map(row=>JSON.parse(row).id):[])
for(let i=+first;i<+first+(+count);i++){
 const seed=prefix+'-'+String(i).padStart(3,'0')
 for(const level of levels)for(const [role,initial]of builds)for(const policy of policies){
  const gun=job==='duties'&&policy==='tuner'?'rifle':initial
  const id=[game.tag,job,seed,level,role,gun,policy].join('/')
  if(ids.has(id))continue
  try{
   const result=flight(game,{id,job,seed,level,role,gun,policy})
   console.log(JSON.stringify(result))
  }catch(error){console.error('Interrupted trial',id);throw error}
 }
}
