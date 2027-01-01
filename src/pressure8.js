import {density9,endgame9} from './patrol9.js'
// The expedition recipe, not the profile version, owns combat. No global
// mutation of the bestiary, so a resumed 7.0 expedition keeps its old rules.
const strike=[1.24,1.27,1.30,1.33,1.35],guardian=[1.24,1.27,1.31,1.28,1.34]
const advance=[1.12,1.15,1.17,1.16,1.19]
export const activeProtocol=r=>r.edition>=8&&!r.trySuit&&!r.practice&&!r.roam
export function force8(s,e){
 if(!s.protocol8||!e?.type)return 1
 // Level 10 already triples some attacks. Keep more of the extra pressure
 // in the crowd and fewer hits pinned to the single-impact ceiling.
 const severity=1-Math.max(0,s.level-6)*.031
 const extra=s.dark9?(e.boss?.063:e.elite?.037:s.sector===0||s.role.id==='sniper'?0:.025):0
 return severity*((e.boss?guardian[s.sector]:(strike[s.sector]+(e.elite?.04:0)))+extra)
}
export function attach8(s,e){
 if(!s.protocol8)return
 e.speed*=e.boss?1.09:advance[s.sector]
 e.cd=e.boss?1.14:.56
}
export function pack8(s,base){
 if(!s.protocol8||!s.director)return base
 if(s.dark9)return density9(s,base)
 if(base===3)return s.kind==='mini'?5:4
 if(s.kind==='elite'||s.run.risk)return base===6?10:base===5?8:6
 return base===6?8:base===5?7:6
}
// Reinforce an existing roster with interceptors, avoid cloning a
// high-priority unit, and vary the approach when the same patrol reappears.
const reserves=[
 ['suit','hound','orb','shell'],
 ['leaper','hound','spider','orb'],
 ['leaper','hound','morph','spider'],
 ['cutter','hound','suit','orb'],
 ['shade','cutter','suit','orb']
]
export function reserve8(s,plan,j){
 const line=reserves[s.sector],types=plan.record.types
 if(s.dark9){
  // An ice patrol already carrying two line casters needs a different
  // reinforcement. A mobile or ballistic threat can be baited around cover.
  if(s.sector===1&&types.filter(t=>['skater','mirror','spider','narwhal'].includes(t)).length>=2)
   return !types.includes('orb')?'orb':!types.includes('hound')?'hound':'leaper'
  // Skirmishers are not ranged support. Preserve a clear shooting role
  // when the new specialists displaced both original ranged slots.
  if(s.sector>=2&&!types.some(t=>['orb','morph','scribe','mortar','thistle','quasar'].includes(t)))
   return ['','','orb','mortar','scribe'][s.sector]
 }
 if(!types.some(t=>['hound','leaper','suit','cutter','shade'].includes(t)))return line[0]
 if(!types.some(t=>['orb','morph','mirror','scribe','mortar'].includes(t)))return ['orb','mirror','morph','mortar','scribe'][s.sector]
 for(let i=0;i<line.length;i++){
  const t=line[(j+s.wave+s.director.index+i)%line.length]
  if(!types.includes(t))return t
 }
 return line[(s.wave+j)%line.length]
}
// Same windup times, new finale sequences. A demand to switch lanes is
// followed by an opportunity to counter. Explicit trials own their order.
const finales={
 sentinel:['wheel','presses','split','cleave','gun','slam','presses'],
 mother:['bloom','petals','veil','brood','frost','bloom'],
 remnant:['rush','leap','pulse','cleave','wheel','rush'],
 heart:['freeze','fault','coast','eruption','wheel','fault'],
 horizon:['record','rift','split','leap','wheel','veil','record']
}
export const sequence8=(s,e,d)=>s.protocol8&&e.phase===3?(s.dark9?endgame9:finales)[e.type]:d.patterns[e.phase-1]
// Before drawing another overlapping floor strike, sample a reachable
// landing with room for the pilot's body. A telegraph already on screen
// is never rotated, retimed or taken away by a subsequent enemy.
export function leaveLane(s,o,inside){
 const p=s.p,h=s.world?.complex
 const overlap=s.warns.filter(a=>!a.owner.death&&Math.abs(a.time-o.delay)<.31)
 if(!overlap.length&&!s.dark9)return true
 const unsafe=q=>inside(o,q)||overlap.some(a=>inside(a,q))
 if(!unsafe(p))return true
 const wind=s.dark9?.26:.15
 const reach=Math.max(.2,(o.delay-wind)*s.speed*(p.slow>0?.55:1)*(s.dark9&&p.attack&&!p.shoot?.72:1))
 // A safe destination across an earlier strike isn't a safe dodge. Check
 // the actual crossing time, with the same radius and locked telegraphs.
 const early=s.dark9?s.warns.filter(a=>!a.owner.death&&a.time>wind&&a.time<=o.delay-.31):null
 const q={r:p.r+.07}
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=Math.sin(a),z=Math.cos(a)
  for(const length of [.53,1,.29,.78]){
   q.x=p.x+reach*x*length;q.z=p.z+reach*z*length
   if(unsafe(q)||s.blocked(q,p.r)||h&&h.at(q)!==h.current)continue
   if(s.lineOfSight&&!s.lineOfSight(p,q,p.r-.001))continue
   if(early?.some(a=>{
    const f=Math.min(1,(a.time-wind)/((o.delay-wind)*length))
    return inside(a,{x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,r:q.r})
   }))continue
   if(s.enemies.some(e=>!e.death&&e.hp>0&&Math.hypot(e.x-q.x,e.z-q.z)<e.r+p.r))continue
   return true
  }
 }
 return false
}
