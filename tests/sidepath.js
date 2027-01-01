import {tick} from '../src/sim.js'
import {nearSite} from '../src/discovery.js'
import {dist} from '../src/room.js'
function visit(s,q,range=1.42){
 for(let j=0;j<3200&&!s.done&&dist(s.p,q)>range;j++)tick(s,s.toward(s.p,q))
 for(let i=0;i<17;i++)tick(s,{})
 if(dist(s.p,q)>range+.24)throw Error('Approach to '+q.kind+' '+s.world.id+' '+[q.x,q.z,s.p.x,s.p.z])
 if(!q.kind)return
 if(nearSite(s)!==q)throw Error('Not at '+q.kind)
 tick(s,{tapUse:true,use:true})
 for(let i=0;i<68;i++)tick(s,{})
 if(!q.used&&q.kind!=='lift')throw Error('Inactive '+q.kind)
}
export function search(s,route){
 const w=s.world,get=k=>w.sites.find(q=>q.kind===k)
 if(s.run.depth===2){
  const beacon=get('beacon')
  if(beacon&&!beacon.used)visit(s,beacon)
 }
 if(s.run.depth!==3)return
 if(get('cache').locked)visit(s,get('relay'))
 visit(s,get('cache'))
 const u=w.depot
 if(u){
  for(const n of u.sequence){
   if(u.open)break
   visit(s,u.pads[n-1],.38)
  }
  if(!u.open)throw Error('Sealed after sequence')
  visit(s,u.panels[route.ordinal%2])
 }
 visit(s,w.echo);visit(s,w.express)
}
