// Same twelve seeds, both training states, three starting kits. The sole
// toggle removes a scripted pause on the line of fire. Movement can still
// round to zero. Decisions, later maps and purchases can subsequently diverge.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {trip} from './cohort7.mjs'
import {roles} from '../data/gear.js'
const record=process.argv.includes('--record')
const base=new URL('./results/7.0/',import.meta.url)
const get=k=>gunzipSync(readFileSync(new URL(k+'.jsonl.gz',base))).toString().trim().split('\n').map(line=>JSON.parse(line))
const stops=get('novice'),mobile=record?[]:get('stride')
const ids=['vanguard','sniper','cryo']
const seeds=[...new Set(stops.map(v=>v.seed))]
assert.equal(seeds.length,12)
const key=x=>[x.role,x.seed,x.trained].join('/')
assert.equal(new Set(stops.map(key)).size,72)
assert.equal(stops.length,72)
for(const [i,s] of stops.entries()){
 assert.ok(s.level===0&&s.strategy==='apprentice'&&ids.includes(s.role))
 const role=roles.find(a=>a.id===s.role)
 if(record)mobile.push(trip({trial:seeds.indexOf(s.seed),role,level:s.level,strategy:s.strategy,trained:s.trained,walkingAim:true}))
 const m=mobile[i]
 for(const k of ['role','seed','level','weapon','style','strategy','trained','mode'])assert.equal(s[k],m[k])
}
const summary=group=>{
 const n=fn=>group.filter(fn).length
 const avg=fn=>+(group.reduce((a,b)=>a+fn(b),0)/group.length).toFixed(2)
 return {n:group.length,won:n(t=>t.won),cleared:avg(r=>r.cleared),first:n(t=>t.bosses>0),
   reachedIV:n(t=>t.stops.length>=32),beatIV:n(t=>t.bosses>=4),heartDeaths:n(t=>t.source==='Сердце мёртвой планеты')}
}
const compare=which=>{
 const hits=stops.flatMap((v,i)=>which(v)?[i]:[])
 const count=fn=>hits.filter(i=>fn(stops[i],mobile[i])).length
 return {
  pause:summary(hits.map(i=>stops[i])),moving:summary(hits.map(i=>mobile[i])),
  gained:count((a,b)=>!a.won&&b.won),lost:count((a,b)=>a.won&&!b.won),
  both:count((a,b)=>a.won&&b.won),neither:count((a,b)=>!a.won&&!b.won)
 }
}
const result={all:compare(()=>true),kits:Object.fromEntries(ids.map(id=>[id,compare(v=>v.role===id)])),untrained:compare(v=>!v.trained),trained:compare(v=>v.trained)}
if(record){
 writeFileSync(new URL('stride.jsonl.gz',base),gzipSync(mobile.map(v=>JSON.stringify(v)+'\n').join('')))
 writeFileSync(new URL('stride.json',base),JSON.stringify(result,null,1)+'\n')
}else assert.deepEqual(result,JSON.parse(readFileSync(new URL('stride.json',base))))
console.log(JSON.stringify(result))
console.log('PASS',stops.length,'paired starting-kit trials')
