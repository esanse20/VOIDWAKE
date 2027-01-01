// Vector section of the selected deck and a wiring diagram of the
// existing route. Never query occupants, secret rooms or a future reward.
import {heightOn} from './world.js'
import {room} from './room.js'
import {types} from '../data/world.js'
import {trials} from '../data/threats.js'
import {bosses} from '../data/beasts.js'
import {ico} from './icons.js'
import {num,btn} from './components.js'

const round=x=>Math.round(x*100)/100
const draw=(p)=>'M'+p.map(v=>v.map(round).join(' ')).join('L')+'Z'
export function layout(run,node){
 const {world:w,start}=room({...run,node})
 if(!w)return node.trial==='echo'?[ico('boss2',89),trials.echo.name]:[ico('boss'+run.sector,89),bosses[run.sector].name]
 const project=(x,z,y)=>[x*.742-z*.619,.351*x+.453*z-y*.92]
 const cells=w.tiles.filter(t=>!t.hidden).sort((a,b)=>a.x+a.z-b.x-b.z)
 const at=(t,i,j)=>project(t.x+i,t.z+j,heightOn(t,t.x+i,t.z+j))
 const xy=cells.flatMap(t=>[at(t,-3,-3),at(t,3,-3),at(t,3,3),at(t,-3,3)])
 const left=Math.min(...xy.map(q=>q[0]))-2,top=Math.min(...xy.map(q=>q[1]))-5
 const width=Math.max(...xy.map(q=>q[0]))-left+2,height=Math.max(...xy.map(q=>q[1]))-top+4
 const panels=cells.map(t=>{
   const linked=(a,b)=>{
     const u=w.tileAt(t.x+a,t.z+b)
     return u&&!u.hidden&&w.adjacent(t,u)
   }
   const i=linked(-6,0)?-3:-2.66,j=linked(0,-6)?-3:-2.66
   const u=linked(6,0)?3:2.66,v=linked(0,6)?3:2.66
   const a=at(t,i,j),b=at(t,u,j),c=at(t,u,v),d=at(t,i,v)
   const f=p=>[p[0],p[1]+1.46]
   const face=draw([a,b,c,d])
   return `<path fill="#073044" d="${draw([b,c,d,f(d),f(c),f(b)])}"/>
   <path d="${face}" fill="currentColor" fill-opacity="${t.gx||t.gz?.39:t.y?.82:.61}" stroke="#c3ffff" stroke-width=".104"/>
   ${t.gx||t.gz?`<path d="M${at(t,-t.gx*3,-t.gz*3)}L${at(t,t.gx*3,t.gz*3)}" stroke="white" stroke-width="1"/>`:''}`
 }).join('')
 function flag(t,ink){
  const [x,y]=project(t.x,t.z,w.floor(t.x,t.z))
  return `<g transform="translate(${round(x)} ${round(y)})" fill="${ink}">
    <ellipse rx="2.28" ry="1.45" stroke="#092130" stroke-width=".24"/><path d="M-.41 0V-4.1h.82V0z"/>
    <circle cy="-4.2" r="1.56" stroke="#051621" stroke-width=".46"/></g>`
 }
 return [`<svg class="deckCut" viewBox="${left} ${top} ${width} ${height}" aria-hidden="true">${panels}${flag(w.exit,'#fff')}${flag(start,'#ff9944')}</svg>`,w.name]
}
const position=o=>[92+o.depth*156,Math.round((o.y-205)*.718+189)]
const groups={boss:'boss',mini:'offensive',elite:'offensive',repair:'safe',shop:'safe',signal:'signal',cache:'signal',anomaly:'signal',ruin:'signal'}
const glyph={station:'lab',ruin:'shelf',anomaly:'aperture',rescue:'capsule',mini:'hunt'}
export function drawRoute(r,all,opts,n,zone){
 const branches=[],labels=[]
 const available=new Set(opts.map(q=>q.id)),trail=new Set(r.path)
 const indices=new Map(all.map(q=>[q.id,q]))
 for(const o of all){
  const [x,y]=position(o),active=available.has(o.id),past=trail.has(o.id),chosen=o.id===n.id
  for(const id of o.next){
   const b=indices.get(id),[X,Y]=position(b)
   const live=past&&(trail.has(id)||available.has(id))
   const state=live?'used':chosen?'ahead':'cable'
   const path=`M${x} ${y}h29 C${x+76} ${y} ${X-76} ${Y} ${X-29} ${Y} H${X}`
   const arrow=live||chosen?`<path d="M${X-46} ${Y-5}l6 5-6 5" stroke-width="2.5"/>`:''
   branches.push([live?2:chosen?1:0,`<g class="${state}"><path class="conduit" d="${path}"/>${arrow}</g>`])
  }
  const [kindLabel,,symbol]=types[o.kind]
  const label=o.label||kindLabel
  const grade=groups[o.kind]||''
  const icon=past?'check':o.closed?'lock':o.kind==='boss'?'boss'+(o.trial==='echo'?2:r.sector):glyph[o.kind]||symbol
  labels.push(`<div style="left:${x}px;top:${y}px" class="node ${o.closed?'closed ':''}${active?'active':''} ${chosen?'chosen':''} ${past?'past':''} ${grade}">${btn('node:'+o.id,ico(icon,o.kind==='boss'?36:29),'',!active,label)}<span>${label}</span></div>`)
 }
 const ticks=Array.from({length:8},(_,i)=>`<div style="left:${92+i*156}px" class="column ${i===r.depth?'current':i<r.depth?'done':''}"><b>${num(i+1)}</b></div>`).join('')
 return `<div class="route" style="--zone:${zone}">${ticks}
 <svg viewBox="0 0 1280 360" fill="none" aria-hidden="true">${branches.sort((a,b)=>a[0]-b[0]).map(q=>q[1]).join('')}</svg>
 ${labels.join('')}</div>`
}
