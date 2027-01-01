// Summarize the reproducible suite without having to rerun 300+ expeditions.
// Optional argument: directory containing JSONL files with the same names.
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=process.argv[2]||fileURLToPath(new URL('./results/3.0',import.meta.url))
const read=key=>readFileSync(resolve(root,key+'.jsonl'),'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line))
const sum=(list,f)=>list.reduce((v,r)=>v+Number(f(r)),0)
const round=x=>Number(x.toFixed(2))
const mean=(rows,f=x=>x)=>rows.length?round(sum(rows,f)/rows.length):null
const groups=(rows,key)=>Object.entries(Object.groupBy(rows,key))
const wins=(list,f)=>list.filter(f).length+'/'+list.length

function measure(name){
 const [probe,...data]=read(name)
 const rooms=data.flatMap(r=>r.rows)
 for(const r of rooms){
  assert.equal(r.ttk.length,r.kills)
  assert.equal(r.engaged.length,r.kills)
  assert.equal(r.species.length,r.kills)
 }
 const drops=rooms.filter(r=>r.offers?.length)
 console.log(name,{
  wins:wins(data,x=>x.won),rooms:rooms.length,kills:sum(rooms,r=>r.kills),
  spawn:mean(rooms.flatMap(r=>r.ttk)),firstHit:mean(rooms.flatMap(r=>r.engaged)),
  seconds:mean(data,r=>r.time),credits:mean(data,r=>r.credits),parts:mean(data,r=>r.parts),
  equipped:mean(data,r=>r.mods.length),drops:drops.length,secondsPerDrop:round(sum(data,r=>r.time)/drops.length),
  firstDrop:mean(data.map(d=>d.rows.find(x=>x.offers)?.time).filter(Number.isFinite)),
  candidates:probe.seen,matching:probe.tags,missingBlueprintsExcluded:probe.frequency.length,
  rarities:groups(probe.frequency,q=>q.rarity).map(([k,a])=>[k,sum(a,x=>x.times)])
 })
 console.table(groups(rooms,r=>r.sector+1).map(([sector,g])=>({
  sector,room:mean(g,r=>r.seconds),battle:mean(g.filter(q=>q.kind==='battle'),r=>r.seconds),
  boss:mean(g.filter(q=>q.kind==='boss'),r=>r.seconds),incoming:mean(g,r=>r.incoming)
 })))
 if(name==='measure'){
  console.table(probe.guns.map(g=>({weapon:g.name,normal:g.normal.dps,mixed:g.secondary.dps,far:g.distant.dps,group:g.group.dps})))
  console.table(probe.synergies)
 }
}
for(const t of ['measure-before','measure'])measure(t)
const pairs=read('paired')
const kit=(label,group)=>({
 role:label,n:group.length,wonA:wins(group,g=>g.first.result==='reward'),wonB:wins(group,g=>g.selected.result==='reward'),
 timeA:mean(group,g=>g.first.seconds),timeB:mean(group,g=>g.selected.seconds),
 damageA:mean(group,g=>g.first.hurt),damageB:mean(group,g=>g.selected.hurt),
 fasterB:sum(group,g=>g.first.seconds>g.selected.seconds)
})
console.log('A = first available, B = selected')
console.table([...groups(pairs,g=>g.role).map(([id,g])=>kit(id,g)),kit('all',pairs)])
function experiments(name){
 const a=read(name)
 const winsFor=list=>wins(list,r=>r.report.win)
 const deaths=a.filter(q=>!q.report.win),won=a.filter(q=>q.report.win)
 console.log(name,{
  victories:winsFor(a),secondsWon:mean(won,q=>q.report.time),lastGuardian:mean(won,q=>q.rooms.at(-1).t),
  visited:sum(a,r=>r.rooms.length),risks:sum(a,r=>r.rooms.filter(x=>x.risk).length),
  orders:sum(a,r=>r.orders.length),causes:groups(deaths,r=>r.report.source).map(([s,g])=>[s,g.length]).sort((l,r)=>r[1]-l[1]).slice(0,5)
 })
 if(a[0].level===10)console.table(groups(a,q=>q.gun).map(([weapon,g])=>({
  weapon,role:g[0].role,victories:winsFor(g),cleared:mean(g,q=>q.report.cleared)
 })))
}
for(const name of ['easy','cross','red','hard','forge'])experiments(name)

if(existsSync(resolve(root,'rescue-pairs.jsonl'))){
 const paired=read('rescue-pairs')
 console.log('Rescue pairs · A = no transfer, B = transfer available')
 console.table(groups(paired,v=>v.task).flatMap(([task,rows])=>[null,0,5,10].map(level=>{
  const set=rows.filter(v=>level===null||v.level===level)
  const used=set.filter(v=>v.powered.transfer)
  for(const v of set)if(!v.powered.transfer)assert.deepEqual(v.base,v.powered)
  const success=v=>v.result==='success'
  return {task,level:level??'all',pairs:set.length,used:used.length,
   winA:sum(set,v=>success(v.base)),winB:sum(set,v=>success(v.powered)),
   saved:sum(set,v=>!success(v.base)&&success(v.powered)),lost:sum(set,v=>success(v.base)&&!success(v.powered)),
   hullA:mean(set,v=>v.base.hull),hullB:mean(set,v=>v.powered.hull),
   cost:mean(used,v=>v.powered.transfer.cost),benefit:mean(used,v=>v.powered.transfer.amount),
   timeDiff:mean(used,v=>v.powered.sec-v.base.sec)}
 })))
}
if(existsSync(resolve(root,'matchups.jsonl'))){
 const rows=read('matchups')
 for(const v of rows){
  assert.deepEqual(v.mods,rows[0].mods)
  assert.equal(v.silent.skill,0)
 }
 console.log('Last guardian, difficulty 10 · with and without skill')
 console.table(groups(rows,r=>r.gun+' '+r.role).map(([name,a])=>{
  const wins=a.filter(v=>v.active.win)
  return {name,n:a.length,withQ:wins.length,withoutQ:sum(a,v=>v.silent.win),
   fasterQ:sum(a,v=>v.active.win&&v.silent.win&&v.active.seconds<v.silent.seconds),
   survivingHP:mean(wins,v=>v.active.hp),winSec:mean(wins,v=>v.active.seconds),
   casts:mean(a,v=>v.active.skill),rescued:sum(a,v=>v.active.win&&!v.silent.win),
   reversed:sum(a,v=>!v.active.win&&v.silent.win)}
 }))
}

// Audit full-speed expeditions separately from the step-driven simulations.
// Each observation is the last input sample before the game leaves the room.
// The in-game report is authoritative for actions that occur after that sample.
function expeditionLog(name){
 const file=resolve(root,name+'.log')
 if(!existsSync(file))return null
 const lines=readFileSync(file,'utf8').trim().split(/\r?\n/)
 const rooms=lines.filter(x=>x.startsWith('{')).map(v=>JSON.parse(v))
 const report=lines.find(x=>x.startsWith('REPORT '))?.match(/^REPORT (\d+) (\d+) (.+)$/)
 assert.ok(report,name+' has no final report')
 const [,wall,reads,raw]=report
 const r=JSON.parse(raw)
 assert.ok(lines.includes('PASS sector two checkpoint reload'))
 assert.ok(lines.at(-1).startsWith('PASS real time expedition'))
 assert.ok(r.win&&r.bosses===5&&r.cleared===40)
 assert.equal(rooms.length,r.cleared)
 assert.equal(sum(rooms,q=>q.n),Number(reads))
 assert.ok(rooms.every((q,i)=>q.at===i+1&&q.sector===Math.floor(i/8)&&!q.lost))
 assert.deepEqual(rooms.filter(q=>q.room==='boss').map(q=>q.at),[8,16,24,32,40])
 const stations=rooms.filter(q=>q.field?.echo&&q.field?.bridge&&q.field?.returned)
 if(name==='signals'){
  assert.deepEqual(stations.map(q=>q.sector),[0,1,2,3,4])
  assert.equal(new Set(r.echoes).size,5)
  assert.equal(r.ending,3)
 }
 const player=lines.find(l=>l.startsWith('MANUAL '))
 if(player){
  const [,moves,hits,shots,quick]=player.split(' ').map(Number)
  assert.ok(moves>100)
  assert.deepEqual([hits,shots,quick],[r.stats.hits,r.stats.shots,r.stats.quick])
 }
 return {name,code:r.seed,wall:Number(wall),game:r.time,kills:r.kills,evades:r.stats.perfect,
  resonance:r.stats.resonances,reloads:r.stats.quick,gun:r.weapon,signals:r.echoes.length,
  returned:stations.length,transfers:sum(rooms,q=>!!q.field?.powered),saved:r.rescued,ending:r.ending+1}
}
const flights=['live','mouse','summit','summit-final','signals'].map(expeditionLog).filter(Boolean)
if(flights.length){
 console.log('Chrome · real-time runs · times in seconds, endings numbered from 1')
 console.table(flights)
}
