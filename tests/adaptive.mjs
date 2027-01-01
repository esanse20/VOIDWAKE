// node tests/adaptive.mjs <level> <seeds> [kits|guns|red|cross] [first-seed] [--forge]
import {roles,weapons,by} from '../data/gear.js'
import {start,resolve,enter,advance,options,finish} from '../src/run.js'
import {fresh,parse} from '../src/save.js'
import {tick,encounter} from '../src/sim.js'
import {deliberate,prepareRoute,chooseNode,selectCard,peaceful} from './choices.js'
const level=+process.argv[2]||0,count=+process.argv[3]||1,mode=process.argv[4]||'kits',first=+process.argv[5]||1
const builds=mode==='cross'?roles.flatMap(q=>weapons.map(w=>[q.id,w.id])):
 mode==='guns'?weapons.map(w=>[roles.find(q=>q.weapon===w.id)?.id||({bio:'conduit',scatter:'ghost',disc:'vanguard',plasma:'sniper',rail:'sniper'})[w.id],w.id]):roles.map(q=>[q.id,q.weapon])
const restrict=process.argv.find(q=>q.startsWith('--only='))?.slice(7).split(',')
for(let n=first;n<first+count;n++)for(const [role,gun] of builds){
 if(restrict&&!restrict.includes(gun))continue
 const save=fresh(),r=save.run=start('ЛАБ-'+n,role,gun,level)
 const rooms=[],rewards=[],orders=[]
 while(r.stage==='map'&&r.cleared<40){
  prepareRoute(r)
  enter(r,...chooseNode(r,options(r),mode==='red'))
  const s=encounter(r),hp=r.hp
  for(let f=0;!s.done&&f<240*60;f++)tick(s,deliberate(s))
  if(!s.done)throw Error(JSON.stringify({n,role,gun,level,room:r.node,at:[s.p.x,s.p.z],targets:s.enemies.map(q=>[q.type,q.x,q.z]),items:s.items,exit:s.door}))
  rooms.push({at:r.cleared+1,kind:r.node.kind,task:r.node.task,t:+s.t.toFixed(2),done:s.done,kills:s.kills,dmg:Math.round(s.dealt),hurt:Math.round(s.received),hp:Math.round(hp),out:Math.round(s.p.hp),credits:r.credits,parts:r.parts,shield:Math.round(s.stats.blocked),risk:r.risk,absorbed:s.stats.absorbed||0})
  if(s.done==='terminal'){
   r.visited=true;r.time+=s.t
   peaceful(r,process.argv.includes('--forge'))
   if(r.forged)orders.push([r.cleared,r.forged])
  }
  else{
   resolve(s)
   if(r.stage==='reward')rewards.push(selectCard(r))
   else if(r.stage==='failed')advance(r)
  }
  if(r.stage==='map')parse(JSON.stringify(save))
 }
 const report=finish(save,r);parse(JSON.stringify(save))
 console.log(JSON.stringify({mode,n,level,role,gun,rewards,orders,report,rooms}))
}
