// Generate only from an unmodified 2.1 directory. Nothing is written to that directory.
// Encounter outcomes here are synthetic to force all checkpoint branches.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
if(!process.argv[2])throw Error('Pass the 2.1 game directory')
const base=pathToFileURL(resolve(process.argv[2])+'/')
const get=file=>import(new URL(file,base))
const {fresh,parse}=await get('src/save.js')
const {start,resolve:finishRoom,enter,advance,options,take,chooseEvent}=await get('src/run.js')
const {room}=await get('src/room.js')
const {events}=await get('data/events.js')
assert.equal(fresh().version,2)
const cases=new Map()
function grab(v,id){
 if(cases.has(id))return
 const raw=JSON.stringify(v)
 const run=parse(raw).run
 const loc=['battle','event','shop','repair'].includes(run.stage)?room(run):null
 const w=loc?.world
 cases.set(id,{id,profile:JSON.parse(raw),deck:loc?{
  entry:[loc.start.x,loc.start.z],door:[loc.door.x,loc.door.z],layout:loc.layout,plan:w?.id??null,
  tiles:w?.tiles.map(t=>[t.x,t.y,t.z,t.gx,t.gz])||[]
 }:null})
}
const kinds=new Set()
for(let i=1;i<=200;i++){
 const v=fresh(),r=v.run=start('ПРОФИЛЬ-'+i,'sniper','rifle',i%11)
 v.settings.keys.skill='KeyX'
 while(r.stage==='map'){
  if(r.depth>0)grab(v,'map')
  const available=options(r)
  const n=available[(i+r.depth+r.sector)%available.length]
  enter(r,n.id)
  if(r.stage==='battle'){
   grab(v,'combat-'+n.task)
   const lost=n.task==='escort'||n.task==='defend'
   finishRoom({run:r,sector:r.sector,kind:n.kind,task:n.task,p:{hp:r.hp,charge:78},seen:new Set(),kills:3,
    perfect:1,accuracy:63,received:1,dealt:700,t:24,done:lost?'failed':'reward'})
   if(r.stage==='victory')grab(v,'core')
   else if(r.stage==='failed'){grab(v,'failed-'+n.task);advance(r)}
   else{
    grab(v,'reward-'+n.kind)
    take(r,r.offers[0])
   }
  }else{
   const code=r.stage==='event'?'event-'+r.event:r.stage
   grab(v,code+'-entry');r.visited=true;grab(v,code+'-terminal')
   if(r.stage==='event'){
    kinds.add(r.event)
    if(!chooseEvent(r,0)&&!chooseEvent(r,1))advance(r)
   }else advance(r)
  }
 }
 if(i>=12&&kinds.size===events.length)break
}
assert.equal(kinds.size,events.length)
console.log(JSON.stringify([...cases.values()]))
