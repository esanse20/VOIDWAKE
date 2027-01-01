// Locate representative frames in a normal simulation for threats.mjs.
// Does not alter the scene, recorded inputs, health, timing or AI.
import {start} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {pilot} from './pilot.js'
const mods=['edge','plate','rapid','wing','guard','claw','fang','renew','pulse','mirror']
const configurations=[
 ['fan',1,'petals'],['opening',1,'petals'],['seam',4,'horizon'],['seamAfter',4,'horizon'],
 ['echo',3,'echo'],['escort',2,'escort'],['cross',1,'cross'],['pack',1,'pack'],['prism',3,'escort','prism'],['relay',4,'pack','relay'],['drift',3,'cross','drift']
]
for(const [id,sector,rule,mutation]of configurations){
 if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
 const boss=['petals','horizon','echo'].includes(rule),kind=boss?'boss':'elite'
 const node=boss?{id:'7-0',depth:7,task:'boss',kind,trial:rule}:{id:'3-2',depth:3,task:'clear',kind,formation:rule,mutation}
 let best=[]
 for(let j=+(process.env.FIRST||1);j<=+(process.env.LAST||(id==='relay'?320:boss?7:12));j++){
  const r=start('ЗАМЕР-'+j,'sniper','rifle',0,{})
  Object.assign(r,{stage:'battle',sector,depth:node.depth,node,mods:mods.slice(),difficulty:10,charge:0})
  if(id==='relay')r.infected=true
  const s=encounter(r)
  let row
  for(let n=1;n<=(boss?6100:1350)&&!s.done;n++){
   const input=pilot(s);input.res=true
   tick(s,input)
   if(n%3)continue
   const alive=s.enemies.filter(e=>e.hp>0&&!e.death&&!e.watch)
   const b=alive.find(e=>e.boss)
   if(boss&&b?.phase!==3||s.p.death)continue
   const hit={fan:!!b?.opening&&!b.opening.ready,opening:!!b?.opening?.ready,seam:!!b?.seam&&!b.seam.ready,seamAfter:!!b?.seam?.ready,echo:!!b?.imprint,
    escort:alive.some(e=>e.guarding),pack:alive.some(e=>e.decoy?.end>s.t),cross:alive.some(e=>e.paired),
    prism:alive.some(e=>e.augment==='prism'),drift:alive.some(e=>e.landing),relay:alive.some(e=>e.arcEnd)}
   if(!hit[id])continue
   const visible=alive.filter(e=>Math.hypot(s.p.x-e.x,s.p.z-e.z)<7.8).length
   if(id==='relay'&&alive.length<6)continue
   const score=alive.length+visible*3+s.warns.length*(id==='relay'?30:2)+Math.min(1,s.warns.reduce((x,y)=>x+y.time,0))+(boss&&b.wind>.18?4:0)
   if(!row||row[0]<score)row=[+score.toFixed(2),j,n,s.warns.length,alive.length,visible]
  }
  if(row)best.push(row)
 }
 best.sort((a,b)=>b[0]-a[0])
 console.log(id,JSON.stringify(best.slice(0,7)))
}
