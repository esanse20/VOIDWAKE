// Same pilot policy on either build, stock gear, no extra resources.
// Durations in simulated fixed steps. Approach to a hatch and a forced
// stop at its seal are separate observations. No rendering in this test.
import {holdPosition} from './threshold7.js'
import {resolve as abs} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=path=>import(process.argv[2]?pathToFileURL(abs(process.argv[2],path)):new URL('../'+path,import.meta.url))
const {start,enter,resolve,options,advance}=await load('src/run.js')
const {encounter,tick}=await load('src/sim.js'),{bank}=await load('src/discovery.js')
const {roles}=await load('data/gear.js'),{provision}=await load('src/provisions.js')
const {deliberate,prepareRoute,peaceful,selectCard,chooseNode}=await load('tests/choices.js')
function pass(role,seed){
 const r=start(seed,role.id,role.weapon)
 const m={seed,role:role.id,nodes:0,steps:0,live:0,calm:0,near:0,blocked:0,stall:0,cold:0,return:0,opens:0,back:0,longest:0,dash:0,flips:0,classes:[0,0,0,0,0,0]}
 while(r.cleared<40){
  prepareRoute(r)
  if(r.contour.grid<1)provision(r,'grid')
  if(r.depth===7)provision(r,'guard')
  enter(r,chooseNode(r,options(r))[0])
  const s=encounter(r)
  const h=s.world?.complex,p=s.p
  let stall=0
  for(let f=0;!s.done&&f<60*230;f++){
   const input=deliberate(s),i=process.env.SLALOM?input:holdPosition(s,input),d=s.nearestLock
   m.steps++
   if(s.enemies.some(e=>e.hp>0)||s.spawns.length||s.warns.length)m.live++
   else if(s.peaceful||s.complete)m.calm++
   let toward=false,normal,prev
   if(d){
    normal=d.di?'x':'z'
    prev=p[normal]
    const axis=Math.abs(prev-d[normal])
    if(axis<=2){
     m.near++
     if(d.jammed||d.requires)m.blocked++
     else toward=axis<=p.r+.08&&Math.abs(p[d.di?'z':'x']-d[d.di?'z':'x'])<=3.01&&d.q<.98&&(i[normal]||0)*Math.sign(d[normal]-prev)>.22
    }
   }
   const dash=p.dash
   const near=h?.current.ports
   for(const v of near||[]){v.prev7=v.q;v.last7=v.passages}
   tick(s,i)
   for(const v of near||[]){
    if(v.prev7===0&&v.q>0)m[v.last7?'back':'opens']++
    if(v.last7!==v.passages){if(f-v.frame7<15){
      m.flips++
      if(process.env.TRACE)console.error('FLIP',role.id,r.node.id,r.sector,s.task,s.complete?'done':'live',v.id,f,v.frame7,i.aim?.type,s.enemies.length,h.current.k,normal,i.x?.toFixed(1),i.z?.toFixed(1),p.x.toFixed(2),p.z.toFixed(2))
     }
     v.frame7=f}
   }
   if(toward&&Math.abs(p[normal]-prev)<.006){m.stall++;m.longest=Math.max(m.longest,++stall)}
   else stall=0
   if(dash&&d&&Math.sign(d[normal]-prev)!==Math.sign(d[normal]-p[normal]))m.dash++
  }
  for(const d of h?.doors||[]){
   if(!d.passages)continue
   m.classes[d.kind]+=d.passages
   m.cold++;m.return+=d.passages-1
  }
  if(!s.done||s.done==='death'){m.error=[s.done||'timeout',r.node.id,s.task,p.x,p.z];break}
  bank(s);m.nodes++
  if(s.done==='terminal'){r.visited=true;r.time+=s.t;peaceful(r,true)}
  else{resolve(s);if(r.stage==='reward')selectCard(r);else if(r.stage==='failed')advance(r)}
 }
 return m
}
for(const seed of process.argv.slice(3).length?process.argv.slice(3):['ПОЛЮС-19'])
 for(const role of roles.filter(o=>!process.env.ROLE||o.id===process.env.ROLE))console.log(JSON.stringify(pass(role,seed)))
