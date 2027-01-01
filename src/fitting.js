import {start} from './run.js'
import {makeEnemy} from './ai.js'
import {angle} from './room.js'
import {tick} from './sim.js'

// The trial takes the fitting room choice by value and has no access to the
// profile. The empty circular chamber has no exits to the expedition map.
export function fitting(c,page){
 const r=start('ПРИМЕРКА',c.role,c.weapon,0,{specialty:page==='new'&&!c.daily?c.specialty:''})
 Object.assign(r,{stage:'battle',sandbox:true,trySuit:page,charge:100,node:{kind:'boss',id:'fitting',task:'clear',depth:0}})
 return r
}
export function targets(s){
 s.spawns.length=0;s.wave=s.waves;s.secret=null
 s.p.x=0;s.p.z=2.2
 for(const [id,x,z]of [['hound',0,-.12],['hound',-2.48,-1.91],['orb',2.24,-3.85]]){
  const e=makeEnemy(id,x,z)
  Object.assign(e,{hp:1e6,max:1e6,speed:0,cd:99,stun:99})
  s.enemies.push(e)
 }
 s.sample=1.6
}
export function fitStep(s,i){
 const {p}=s
 for(const e of s.enemies){
  e.stun=99
  if(e.hp<2e5)e.hp=e.max
 }
 if(s.sample<=s.t){
  const e=s.enemies[2]
  s.sample=s.t+2.9
  if(e)s.bullet(e,angle(e,p),4.8,3)
 }
 // A visible, catchable practice shot lets Conduit and Diver try their
 // defensive actions without spending player health or simulating a victory.
 p.hp=s.max
 tick(s,i)
}
