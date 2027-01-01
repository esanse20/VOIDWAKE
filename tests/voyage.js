import {start,options,enter,resolve,take,advance,chooseEvent,repair,finish,buy,service} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {pilot} from './pilot.js'
import {fresh,parse} from '../src/save.js'
import {roles} from '../data/gear.js'
const level=+process.argv[2]||0,count=+process.argv[3]||1
for(let round=0;round<count;round++)for(const role of roles){
 const save=fresh(),r=save.run=start('ЛАБ-'+(round+1),role.id,role.weapon,level),sectors=[]
 let n=0,f=0
 while(r.stage==='map'&&n++<41){
  repair(r)
  const opts=options(r)
  enter(r,(opts.find(n=>n.kind==='shop')||opts.find(n=>['signal','anomaly','ruin','cache'].includes(n.kind))||opts[0]).id)
  const s=encounter(r)
  for(let step=0;!s.done&&step<60*155;step++)tick(s,pilot(s))
  if(process.env.DEBUG||!s.done)console.log(r.role,r.sector,r.node.task||r.node.kind,s.done,Math.round(s.t),s.kills,Math.round(s.p.hp))
  if(!s.done){console.log(JSON.stringify([s.p.x,s.p.z,s.items,s.door,s.complete,s.enemies.map(e=>[e.type,e.x,e.z,e.hp])]));throw Error('timeout '+r.seed+' '+r.depth)}
  if(s.done==='terminal'){if(r.stage==='event'){if(!chooseEvent(r,0))chooseEvent(r,1)}else{if(r.stage==='shop'){service(r);buy(r,0)}advance(r)}}
  else{
   if(s.found)r.secrets++
   if(s.kind==='boss')sectors.push(Math.round(s.t))
   resolve(s)
   if(r.stage==='reward')take(r,r.offers[0]);else if(r.stage==='failed'){advance(r);f++}
  }
  if(r.stage==='map')parse(JSON.stringify(save))
 }
 const report=finish(save,r);parse(JSON.stringify(save))
 console.log([r.seed,r.role,r.stage,r.sector+1,r.cleared,r.kills,report.time,report.mods.length,f,sectors.join('/')].join(' '))
}
