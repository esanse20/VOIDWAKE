// Locate busy frames after the move to sealed rooms and the five guard
// halls. Only the tick and the seed change. No objects are added to a fight.
import {readFileSync} from 'node:fs'
import {start} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {pilot} from './pilot.js'
const read=n=>JSON.parse(readFileSync(new URL('./fixtures/'+n+'.json',import.meta.url)))
const groups=process.argv.includes('--read')
for(const [id,p] of read(groups?'marker-rooms':'storm').entries()){
 const best=[]
 for(let j=0;j<+(process.env.LAST||(groups?12:64));j++){
  const seed=j?groups?'ПЛОТНОСТЬ-'+id+'-'+j:'СПЕКТР-'+j:p.seed
  const r=start(seed,p.role,p.weapon,0,{})
  const depth=groups?3:7
  Object.assign(r,{stage:'battle',sector:p.sector,depth,node:p.node??{kind:'boss',id:'7-0',depth,task:'boss'},mods:p.mods.slice(),difficulty:p.level,charge:groups?0:100})
  const s=encounter(r),log=[]
  let peak
  for(let n=1;n<=(groups?2390:4500)&&!s.done;n++){
   const input=n-1<(p.idle||0)?{}:pilot(s)
   input.res=n-1>=(p.delay??0)
   tick(s,input)
   if(groups){
    const hits=s.popups.filter(h=>h.amount>=1&&(h.until-s.t)*4.7>.16)
    const high=hits.filter(h=>h.primary||h.crit).length
    log.push([hits.length,high])
    if(log.length>156)log.shift()
    if(n%4||log.length<156||s.done||s.complete)continue
    const [pop,keys]=log.reduce(([a,b],[x,y])=>[a+x,b+y],[0,0])
    const score=pop+.31*keys
    if(!peak||score>peak.score)peak={seed,n:n-78,score,pop,keys}
   }else{
    if(n<100||!s.p.res||s.warns.length<3||s.done||s.complete)continue
    const phase=s.enemies.find(e=>e.boss)?.phase,alive=s.enemies.filter(e=>e.hp>0).length,
     w=s.warns.length,hard=s.warns.filter(o=>o.owner?.boss).length,z=s.zones.length,b=s.bullets.length,fx=s.effects.length
    if(!phase||hard<2||z<3||fx<10)continue
    const penalty=80*(phase!==p.phase)+58*Math.max(0,p.alive-alive)+55*Math.max(0,p.w-w)+55*Math.max(0,p.hard-hard)+26*Math.max(0,p.z-z)+20*Math.max(0,p.b-b)+15*Math.max(0,p.fx-fx)
    const score=-penalty+Math.min(w,8)*14+Math.min(hard,7)*23+Math.min(z,10)*3+Math.min(b,10)*2+Math.min(fx,45)+Math.min(alive,4)*2+Math.min(fx,15)*3+(phase===p.phase?15:0)+Math.min(s.p.res,.2)*5
    if(!peak||score>peak.score)peak={seed,n,phase,alive,w,hard,z,b,fx,score}
   }
  }
  if(peak)best.push(peak)
 }
 best.sort((a,b)=>b.score-a.score)
 console.log(JSON.stringify({id,best:best.slice(0,7)}))
}
