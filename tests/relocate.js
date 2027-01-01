import {localize,cleared} from '../src/compartments.js'
// Isolated weapons fixtures teleport the shooter and then place their
// targets. Start with empty reinforcement queues in *all* compartments.
export function isolated(s){
 localize(s)
 cleared(s)
 s.spawns.length=0;s.p.iframes=0
}
export function allMarks(s){
 return [...s.spawns,...(s.world?.complex?.rooms||[]).flatMap(c=>c.parked.spawns||[])]
}
export function approach(s,point=allMarks(s)[0]){
 const c=s.world?.complex?.at(point)
 if(!c||s.world.complex.current===c)return s
 const t=c.tiles.find(t=>!s.blocked(t,.42))||point
 Object.assign(s.p,{x:t.x,z:t.z})
 localize(s)
 s.p.iframes=0
 return s
}
