import {encounter,tick} from '../src/sim.js'
import {start} from '../src/run.js'
import {localize} from '../src/compartments.js'
import {deliberate} from './choices.js'
for(let i=0;i<15;i++){
 const r=start('ПИК-'+i,'titan','hammer',0,{})
 Object.assign(r,{stage:'battle',sector:4,depth:3,node:{id:'3-0',kind:'elite',depth:3,task:'clear'},mods:[],difficulty:0,charge:100,infected:true})
 const s=encounter(r,()=>{}),h=s.world.complex
 const core=h.rooms.find(c=>c.k==='core')
 const step=h.current.ports.find(o=>o.a===core||o.b===core)
 if(!step)continue
 const sign=step.a===core?1:-1
 Object.assign(s.p,{x:step.x+step.di*sign*2.7,z:step.z+step.dj*sign*2.7})
 localize(s);s.resetCamera=true
 let total=0,peak=0,f=0
 for(;f<390&&!s.done;f++){
  const input=h.current!==core?{x:-sign*step.di,z:-sign*step.dj}:total<90?{x:.22*Math.sin(s.t),z:-.15}:deliberate(s)
  if(h.current===core)total++
  if(total===91)Object.assign(input,{skill:true,res:true,alt:true,fire:true})
  tick(s,input)
  peak=Math.max(peak,s.enemies.filter(e=>!e.death&&e.hp>0).length)
 }
 console.log(i,step.passages,peak,total,f,s.p.hp,s.shots,s.kills)
}
