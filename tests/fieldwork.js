// Optional real-time pilot for the fifth radio message. The active game
// and its simulation are read-only here. Only issue ordinary control inputs.
import {dist} from '../src/room.js'
import {nearSite} from '../src/discovery.js'
import {transferOffer} from '../src/rescue.js'

export function fieldSurvey(s,actions,trip){
 const {world:w,p,target:q}=s
 if(q&&!s.complete&&!s.leaving&&!p.death&&!q.powered){
  if(!actions.dash&&dist(p,q)>1.78)Object.assign(actions,s.toward(p,q))
  const help=transferOffer(s)
  if(!actions.dash&&!nearSite(s)&&help?.ready&&(help.docking||help.amount>=40)){
   actions.tapUse=true
  }
 }
 if(!w||s.run.depth!==0||!s.complete&&!s.peaceful||s.leaving||p.death)return actions
 if(s.lift){
  if(w.express&&s.lift.moved&&dist(p,w.express.to)<1.1)trip.returned=true
  return {}
 }
 if(trip.returned)return p.interact?{}:actions
 // Follow the physical connection to the last beacon, including the new
 // span after the cache. An available detour may not have a power relay.
 const site=w.sites.find(v=>v.kind==='relay'&&!v.used)
  ||w.sites.find(v=>v.kind==='cache'&&!v.used)
  ||(!w.echo?.used?w.echo:w.express)
 if(!site)throw Error('Missing station after opening the safe')
 const d=dist(p,site)
 if(d>1.46||nearSite(s)!==site)return s.toward(p,site)
 return {tapUse:!p.dash&&!p.interact&&!s.pressed}
}

export function telemetry(s,trip){
 const w=s.world
 if(s.target)return {powered:!!s.target.powered,docked:!!s.target.docked,hull:Math.ceil(s.target.hp)}
 if(!w||s.run.depth!==0)return
 return {relay:w.sites.find(q=>q.kind==='relay')?.used??null,bridge:!!w.echo,
  echo:!!w.echo?.used,returned:!!trip.returned,secrets:s.discovery.secrets,visited:w.visits}
}

// Rotate the intended world direction into the camera plane and use only
// physical WASD directions. Retain the rounding error across decisions.
export function steering(yaw){
 const co=Math.cos(yaw),si=Math.sin(yaw)
 let ex=0,ez=0
 return function move(i){
  const d=Math.hypot(i.x||0,i.z||0)
  if(d<=.005)return [0,0]
  const x=(i.x*co-i.z*si)/d+ex,z=(i.z*co+i.x*si)/d+ez
  const a=Math.round(Math.atan2(x,z)*4/Math.PI)*Math.PI/4
  const ox=Math.sin(a),oz=Math.cos(a)
  ex=(x-ox)*.89;ez=(z-oz)*.89
  return [Math.round(ox),Math.round(oz)]
 }
}
