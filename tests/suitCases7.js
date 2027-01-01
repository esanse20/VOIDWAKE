// Count conflicts between the four specialist readouts and the old priority
// rule under reproducible inputs. This is simulation time, never a FPS sample.
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {roles} from '../data/gear.js'
import {matching} from '../data/styles.js'
import {deliberate} from './choices.js'
import {displayPilot} from '../src/pilot6.js'
export function measurements(mount,read,finish){
 const results=[]
 for(const role of roles.filter(r=>['cryo','marrow','diver','beacon'].includes(r.id))){
  for(const style of matching(role.id)){
   const rec={role:role.id,style:style.id,rooms:0,samples:0,resource:0,overlap:0,changed:0,loaded:0,peak:0,longest:0,pair:0}
   for(const sector of [0,1,2,3,4])for(const kind of ['battle','boss']){
    const depth=kind==='boss'?7:4
    const r=start('ПРИБОР-79',role.id,role.weapon,0,{specialty:style.id})
    Object.assign(r,{stage:'battle',sector,depth,mods:['phase','plate','guard','motor','renew'],node:{kind,depth,id:depth+'-0',task:kind==='boss'?'boss':'clear'}})
    const s=encounter(r),p=s.p,m=s.pack6
    if(style.id!==m.style)throw Error('Missing style '+style.id)
    mount?.(s)
    let hidden=0
    for(let i=0;i<60*192&&!s.done&&!s.complete;i++){
     const prev=m.level
     tick(s,deliberate(s))
     if(s.complete)break
     const n=Number(!!p.slow)+Number(!!p.primed)+Number(p.iframes>.5)
     rec.samples++
     if(displayPilot(s)){
      rec.resource++
      if(n){
       rec.overlap++;hidden++
       read?.(s)
       if(n>1)rec.pair++
       if(m.level)rec.loaded++
       if(prev!==m.level)rec.changed++
       if(m.level===m.cap)rec.peak++
       rec.longest=Math.max(hidden,rec.longest)
      }else hidden=0
     }
    }
    if(!s.done&&!s.complete)throw Error('Stalled encounter '+role.id)
    finish?.(s)
    rec.rooms++
   }
   results.push(rec)
  }
 }
 const sums=Object.fromEntries(Object.keys(results[0]).slice(2,-2).map(k=>[k,results.reduce((a,b)=>a+b[k],0)]))
 return {sums,maxTicks:Math.max(...results.map(x=>x.longest)),simHz:60,results}
}
