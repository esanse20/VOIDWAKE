// The combat area was separated from the entrance in 6.0. Running
// the clock at the console now proves safety, not a damage response.
import {tick} from '../src/sim.js'
import {destination} from '../src/compartments.js'
export function approachFight(s){
 const h=s.world?.complex
 for(let n=0;n<2400&&!s.enemies.some(e=>!e.death&&e.hp>0)&&!s.done;n++){
  const to=destination(s)||h?.rooms.find(c=>c.k==='core')?.tiles[0]
  tick(s,to?s.toward(s.p,to):{})
 }
 if(!s.enemies.length||s.done||h&&!h.changes)throw Error('Did not reach live enemies')
}
export function loseFight(s){
 approachFight(s)
 for(let i=0;i<60*180&&!s.done;i++)tick(s,{})
 if(!s.p.death||s.done!=='death'||!s.harm.at(-1)?.hp)throw Error('No recorded lethal hit')
}
