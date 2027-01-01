// Follow-up expeditions from the six earned campaigns. The controller
// supplies intent only. live-run.mjs records whether each room used
// keyboard and mouse or the fixed-step simulation.
import {choose} from './boarding5.js'
import {dist} from '../src/room.js'
import {nearSite} from '../src/discovery.js'
const cast={
 titan:[3,'breakwater','abyss','salvage','bbssb',1],
 ghost:[4,'splice','medic','outage','bssbs',0],
 engineer:[2,'crewman','bridge','shift','bxxxs',1],
 conduit:[5,'string','route','hounds','bbsbb',0]
}
export function relief(role){
 const [ordinal,style,contract,rule,path,level]=cast[role]
 return {role,ordinal,style,contract,rule,level,seed:'РЕЙС-'+(37+ordinal*3),
  branches:Array.from(path,k=>({b:'bold',s:'safe',x:'shortcut'})[k]),depot:role==='engineer',research:true,
  risky:role==='ghost',ending:role==='engineer'?3:role==='conduit'?2:0}
}
export function plan(g,crew){
 const actions=choose(g,crew)
 return {actions,at:g.r.cleared+1,page:g.page}
}
export function survey(s,base,trip){
 const w=s.world,{p,run:r}=s
 if(!w||(!s.complete&&!s.peaceful)||s.leaving||p.death||![2,3].includes(r.depth))return base
 if(s.lift){
  if(w.express&&s.lift.moved&&dist(p,w.express.to)<1.1)trip.returned=true
  return {}
 }
 if(trip.returned)return p.interact?{}:base
 const site=k=>w.sites.find(q=>q.kind===k&&!q.used)
 const use=q=>{
  if(!q)throw Error('Missing station site at '+r.cleared)
  if(dist(p,q)>1.4||nearSite(s)!==q)return s.toward(p,q)
  return {tapUse:!p.dash&&!p.interact&&!s.pressed}
 }
 if(r.depth===2){
  const q=site('beacon')
  return q?use(q):base
 }
 if(site('cache')){
  if(site('cache').locked){
   if(r.sector%2===0&&site('relay'))return use(site('relay'))
   if(r.sector%2===1&&p.energy<28)return {}
  }
  return use(site('cache'))
 }
 const u=w.depot
 if(u&&!u.open)return s.toward(p,u.pads[u.sequence[u.progress]-1])
 if(u&&!u.taken)return use(u.panels[r.sector%2])
 return use(!w.echo?.used?w.echo:w.express)
}
export function facts(s,trip){
 const w=s.world
 return {effects:{...s.rig?.events},trial:s.run.node.trial,formation:s.run.node.formation,
  mutation:s.run.node.mutation,branch:s.run.node.branch,style:s.run.specialty,
  plates:w?.depot?.progress,choice:s.discovery?.depot?.name,lift:!!trip.returned}
}
