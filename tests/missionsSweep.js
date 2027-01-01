// node tests/missionsSweep.js [geometry seeds] [combat seeds] [difficulty]
// A walkability probe for EVERY socket and a separate normal-input run.
// Combat never shares the reachability probe's actor or movement cache.
import assert from 'node:assert/strict'
import {roles} from '../data/gear.js'
import {missions} from '../data/missions.js'
import {start,resolve} from '../src/run.js'
import {dist} from '../src/room.js'
import {encounter,tick} from '../src/sim.js'
import {missionProfile,missionHud} from '../src/missions.js'
import {pilot} from './pilot.js'

const [geometry,fights,difficulty]=[1024,48,0].map((v,j)=>Number(process.argv[2+j]??v))
for(const n of [geometry,fights,difficulty])assert.ok(Number.isInteger(n)&&n>=0)
assert.ok(difficulty<=10)
const tasks=Object.keys(missions)
const reach={seedCount:geometry,rooms:0,walks:0,metres:0,minSiteGap:Infinity}
const variants={},plans=new Set(),wings=new Set(),layouts=new Set(),decks=new Set(),sectors=new Set()
function build(n,task,shift,probe){
 const role=roles[n%roles.length],seed=(probe?'СТЫКОВКА-':'ПОЛЁТ-')+n
 const run=start(seed,role.id,role.weapon,difficulty,{protocols:shift?['shift']:[]})
 run.depth=1+n%5;run.sector=Math.floor(n/5)%5
 run.node={id:run.depth+'-'+n%3,kind:'station',task,depth:run.depth}
 run.stage='battle'
 Object.assign(run.contour,{spores:n%4,grid:n%5-2,cells:n%6})
 // Alternate a starter loadout and one explicit six-module fixture.
 if(!probe&&Math.floor(n/6)%2)run.mods=['edge','flow','claw','plate','rapid','motor']
 return encounter(run)
}
function walk(s,from,goal,r=.42){
 const q={x:from.x,z:from.z,r}
 // The production steering code anticipates turns up to 20 cm per stride.
 let n=0
 while(dist(q,goal)>.51&&n++<1000){
  const u=s.toward(q,goal),x=q.x,z=q.z
  s.move(q,u.x*.157,u.z*.157)
  assert.ok(Math.hypot(x-q.x,z-q.z)<=.15701,'non-physical step')
  assert.ok(Math.abs(s.world.floor(q.x,q.z)-s.world.floor(x,z))<.16,'deck jump')
 }
 assert.ok(n<1000&&s.lineOfSight(q,goal,.02),'no route '+JSON.stringify([from,goal,q,n]))
 reach.walks++;reach.metres+=n*.157
}
function geometryCase(n,task){
 const shift=!!(n%2),s=build(n,task,shift,true),m=s.mission,w=s.world
 assert.ok(m&&m.shift===shift)
 const v=variants[task]??=new Set()
 v.add(m.variant)
 plans.add(w.id);wings.add(w.wing);layouts.add(s.layout);decks.add(w.sign);sectors.add(s.sector)
 assert.equal(missionProfile(s.run).variant,m.variant)
 assert.equal(new Set(s.items.map(o=>o.x+' '+o.z)).size,s.items.length)
 const origin=m.source||s.start
 if(m.source)walk(s,s.start,m.source)
 for(const q of s.items){
  const t=w.tileAt(q.x,q.z)
  assert.ok(t&&!t.hidden&&!s.blocked(q,q.r||.7))
  const d=Math.min(...w.sites.map(o=>dist(o,q)))
  assert.ok(d>1.9,'site collision')
  reach.minSiteGap=Math.min(reach.minSiteGap,d)
  if(q===m.source||q===m.dock)continue
  walk(s,origin,q)
  walk(s,q,s.door)
  if(task==='grid'&&shift)walk(s,q,origin)
  if(task==='evac')walk(s,q,s.door,.39)
 }
 reach.rooms++
}
for(let n=0;n<geometry;n++)for(const task of tasks)try{
 geometryCase(n,task)
}catch(e){
 console.error('geometry',JSON.stringify({seed:'СТЫКОВКА-'+n,task}))
 throw e
}
if(geometry)console.log(JSON.stringify({geometry:{...reach,metres:Math.round(reach.metres),minSiteGap:+reach.minSiteGap.toFixed(2),plans:[...plans].sort((a,b)=>a-b),wings:wings.size,layouts:layouts.size,deckSigns:decks.size,sectors:sectors.size,variants:Object.fromEntries(tasks.map(k=>[k,variants[k].size]))}}))

const results={},battles={seedCount:fights,difficulty,rooms:0,reward:0,failed:0,death:0,stuck:0}
const examples=[],byRole={},casualties=[]
for(let n=0;n<fights;n++)for(const task of tasks)for(const shift of [false,true]){
 const s=build(n,task,shift,false),m=s.mission,key=task+(shift?'+':'')
 const stat=results[key]??={reward:0,failed:0,death:0,stuck:0,times:[]}
 const run=s.run
 let latest
 for(let k=0;k<155*60&&!s.done;k++){
  if(k%60===0&&!s.complete&&!s.p.death){
   latest=missionHud(s)
   assert.ok(latest?.dest&&latest.title&&latest.count&&latest.hint)
  }
  tick(s,pilot(s))
 }
 const outcome=s.done||'stuck'
 assert.ok(Object.hasOwn(stat,outcome))
 stat[outcome]++;battles[outcome]++;battles.rooms++
 const profile=byRole[run.role]??={rooms:0,reward:0,death:0,failed:0,stuck:0}
 profile.rooms++;profile[outcome]++
 if(outcome==='death'&&casualties.length<120){
  casualties.push({seed:run.seed,task,shift,role:run.role,weapon:run.weapon,modules:run.mods.length,sector:s.sector,stage:m.stage,source:s.source,at:+s.t.toFixed(2)})
 }
 if(outcome==='reward'){
  assert.equal(s.steps,m.total)
  assert.equal(m.result,'success')
  stat.times.push(s.t)
 }else if(outcome!=='death'&&examples.length<8){
  examples.push({seed:run.seed,task,shift,role:run.role,plan:s.world.id,wing:s.world.wing,outcome,reason:m.reason,pos:[s.p.x,s.p.z],hint:latest?.hint})
 }
 if(s.done){
  resolve(s)
  assert.equal(run.stage,s.done)
 }
}
for(const stat of Object.values(results)){
 const t=stat.times.sort((a,b)=>a-b)
 delete stat.times
 if(t.length){
  stat.medianSeconds=+t[Math.floor(t.length*.5)].toFixed(2)
  stat.slowestSeconds=+t.at(-1).toFixed(2)
 }
}
if(fights)console.log(JSON.stringify({battles,results,byRole,casualties,examples}))
assert.equal(battles.stuck,0)
