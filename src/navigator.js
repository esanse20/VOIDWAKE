import {doorBlock,itinerary,destination,present} from './compartments.js'
import {traceStatus} from './traces7.js'
import {threadHelp} from './depots.js'
import {missionPlan,missionTarget} from './missions.js'
import {sectors,missions,types} from '../data/world.js'
import {ico} from './icons.js'
import {signals} from '../data/transmissions.js'

// The map is a read-only projection of the level. Personal pins live only for this visit.
const local=new WeakMap()
let survey
function memo(s){
 if(!local.has(s))local.set(s,{pin:null})
 return local.get(s)
}
const html=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=n=>String(n).padStart(2,'0')
const degree=180/Math.PI, yaw=.41, c=Math.cos(yaw), d=Math.sin(yaw)
const round=n=>Math.round(n*10)/10
const floors=[['#244169','#81bfff','Нижний'],['#1b585a','#7fefda','Основной'],['#735134','#ffca87','Верхний']]
const deck=t=>t.y>0?2:t.y<0?0:1
const shade=t=>t.style==='secret'?['#5d426e','#eeabff']:floors[deck(t)]
const elevation=t=>t.style==='ramp'?'↑↓':(t.y>0?'+':'')+Math.round(t.y/3)
const level=t=>t.style==='ramp'?'Переход':'Ярус '+elevation(t)
const open=t=>!!t&&(t.visited||t.seen&&(!t.cell||t.cell.visited||!t.hidden))
const directions=[[1,0],[0,1],[-1,0],[0,-1]]
function neighbors(w,t){
 return directions.map(([i,j])=>w.tileAt(t.x+i*w.size,t.z+j*w.size))
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function objective(s){
 if(s.complete)return s.door
 if(s.mission)return missionTarget(s)
 if(s.task==='survive'&&s.world?.complex?.current?.k!=='core')return s.world?.complex?.rooms.find(c=>c.k==='core')?.tiles[0]
 if(s.target)return s.target
 let best=null,delta=Infinity
 for(const o of s.items||[]){
  if(o.used)continue
  const cost=distance(o,s.p)+(present(s,o)?0:20)
  if(cost<delta){delta=cost;best=o}
 }
 if(best)return best
 if(!s.spawns?.length&&!s.enemies?.some(e=>e.hp>0))return destination(s)
}
function localPath(s,goal){
 const {p}=s,r=p.r||.42
 if(s.walkPath)return s.walkPath(p,goal,r)
 // Rectangular boss rooms have no deck tiles. Route via tangent points
 // around the same circular colliders used by the guardian hall.
 if(!s.lineOfSight||s.lineOfSight(p,goal,r))return [goal]
 const candidates=[goal]
 for(const o of s.obstacles)for(let j=0;j<20;j++){
  const a=j*Math.PI/10,R=(o.r+r)/Math.cos(Math.PI/20)+.01
  const q={x:o.x+Math.sin(a)*R,z:o.z+Math.cos(a)*R}
  if(!s.blocked(q,r))candidates.push(q)
 }
 const prev=new Map([[p,[]]]),queue=[p]
 for(const a of queue)for(const b of candidates){
  if(prev.has(b)||!s.lineOfSight(a,b,r))continue
  const route=prev.get(a).concat(b)
  if(b===goal)return route
  prev.set(b,route);queue.push(b)
 }
 return null
}
function approach(s,point){
 const r=s.p.r||.42
 if(!s.blocked(point,r))return localPath(s,point)
 // A fixture occupies the centre of its tile. Walk up to the operating side.
 const candidates=[]
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,q={x:point.x+Math.sin(a)*1.32,z:point.z+Math.cos(a)*1.32}
  if(!s.blocked(q,r)&&present(s,q))candidates.push(q)
 }
 for(const q of candidates.sort((a,b)=>distance(s.p,a)-distance(s.p,b))){
  const path=localPath(s,q)
  if(path)return path
 }
 return null
}
export function chartLeg(s,point,pin=false){
 const h=s.world?.complex,avoid=new Set(),p=s.p
 const empty=label=>({pin,path:[],label})
 if(!point)return empty(['clear','precision','hunt'].includes(s.task)?'Зачистите зал':'')
 const tile=s.world&&at(s,point)
 if(s.world&&(!tile||tile.hidden&&!tile.visited&&!tile.cell?.visited||pin&&!open(tile)))return empty('Путь не разведан')
 for(;;){
  const chain=itinerary(s,point,{avoid})
  if(!chain){
   const reason=h?.current.ports.map(d=>doorBlock(s,d)).find(Boolean)
   return empty(reason?'Шлюз закрыт · '+reason:'Нет прохода к цели')
  }
  const {gate,lift}=chain[0]||{}
  let to=lift||point
  if(gate){
   const sign=h.current===gate.a?-1:1
   to={x:gate.x+sign*gate.di*.06,z:gate.z+sign*gate.dj*.06}
  }
  if(!gate&&!lift&&distance(p,point)<(pin?1.43:1.55))return empty(pin?'Вы у метки':'')
  const path=gate?localPath(s,to):approach(s,to)
  if(!path){
   if(gate||lift){avoid.add(gate||lift);continue}
   return empty('Проход перекрыт')
  }
  let label=gate?'Пройдите через шлюз':lift?'Воспользуйтесь лифтом':pin?'К вашей метке':s.complete?'К выходному шлюзу':s.peaceful?'К терминалу':''
  const ramp=path.map(q=>s.world&&at(s,q)).find(t=>t?.style==='ramp')
  if(!lift&&ramp&&Math.abs(s.world.floor(to.x,to.z)-s.world.floor(p.x,p.z))>.5)label=s.world.floor(to.x,to.z)>s.world.floor(p.x,p.z)?'Поднимитесь по трапу':'Спуститесь по трапу'
  if(pin&&(lift||gate||ramp))label='Метка · '+label
  return {pin,path,gate,lift,label,legs:chain.length}
 }
}
export function guidance(s){
 const state=memo(s),h=s.world?.complex,p=s.p
 const pin=!!state.pin,point=pin?state.exact||state.pin:objective(s)
 const key=[h?.changes,h?.doors.length,s.complete,s.world?.depot?.open,s.task,!!pin,s.obstacles?.length].join('/')
 const last=state.last
 if(last&&last.key===key&&last.point===point&&last.grid===s.walkPath&&
   s.t>=last.time&&s.t-last.time<.14&&distance(last,p)<.64&&
   (!point||Math.hypot(point.x-last.tx,point.z-last.tz)<.33)&&
   (!last.track.path.length||!s.lineOfSight||s.lineOfSight(p,last.track.path[0],p.r))){
    const path=last.track.path
    while(path.length>1&&s.lineOfSight(p,path[1],p.r))path.shift()
    return last.track
 }
 const track=chartLeg(s,point,pin)
 state.last={track,point,grid:s.walkPath,key,x:p.x,z:p.z,time:s.t,tx:point?.x,tz:point?.z}
 return track
}
// Keep visible marks on this side of the door. A held key or an
// accessible steering command needs a forward target across the seam:
// steering toward its mathematical centre can reverse on the next tick.
export function steeringPoint(s,nav){
 const {path,gate}=nav,near=path[0]
 if(!gate||path.length!==1||distance(s.p,near)>=.65||doorBlock(s,gate))return near
 const side=s.world.complex.current===gate.a?1:-1
 const far={x:gate.x+gate.di*side*.54,z:gate.z+gate.dj*side*.54}
 return s.blocked(far,s.p.r||.42)?near:far
}
export function lights(s,track=guidance(s)){
 const dots=[]
 let from=s.p,next=.91
 for(const q of track.path){
  const len=distance(from,q),a=Math.atan2(q.x-from.x,q.z-from.z)
  if(!len)continue
  while(next<len&&dots.length<5){
   const o={x:from.x+Math.sin(a)*next,z:from.z+Math.cos(a)*next,a}
   if(present(s,o)&&!s.blocked(o,s.p.r||.42))dots.push(o)
   next+=.8
  }
  if(dots.length===5)break
  next-=len;from=q
 }
 return dots
}
// Keep the game's camera axes on the chart. Displace the projected floor and
// compute every corner on its own plane so the ends of ramps meet both decks.
const project=(x,z,y)=>[x*c-z*d,(x*d+z*c)*.83-y*.56]
function corners(t,r){
 return [[r,-r],[r,r],[-r,r],[-r,-r]].map(([x,z])=>project(t.x+x,t.z+z,t.y+x*t.gx+z*t.gz))
}
// The scanner may draw a passage. Only a seen entrance on this side
// and a non-secret destination qualify for a seal on the plan.
function portals(s){
 const w=s.world,h=w.complex
 if(!h?.current)return []
 const list=[]
 for(const gate of h.doors){
  const u=w.tileAt(gate.x-3*gate.di,gate.z-3*gate.dj)
  const v=w.tileAt(gate.x+3*gate.di,gate.z+3*gate.dj)
  if(!open(u)||!open(v)||(!u.cell.visited&&!v.cell.visited))continue
  const to=u.cell===h.current?v:v.cell===h.current?u:null
  const sign=to?String.fromCharCode(65+list.filter(o=>o.to).length):''
  list.push({gate,to,sign,block:doorBlock(s,gate)})
 }
 return list
}
// Keep marker coordinates and the doors from itinerary(). Interior tile seams
// disappear on the compact display, leaving only architectural boundaries.
function bulkheads(s,tiles,polys,point){
 const w=s.world,h=w.complex
 let shell='',edges='',doors=''
 const gateSet=new Set(tiles)
 for(const [i,t]of tiles.entries()){
  const adjacent=neighbors(w,t),active=t.cell===h?.current,known=t.visited||t.cell?.visited
  for(let n=0;n<4;n++){
   const other=adjacent[n],walk=other&&w.adjacent(t,other)
   if(walk&&gateSet.has(other)&&t.cell===other.cell)continue
   const a=polys[i][n],b=polys[i][(n+1)%4]
   const edge=u=>point([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u])
   const gate=walk&&other.cell!==t.cell&&t.cell?.ports.find(d=>d.a===other.cell||d.b===other.cell?Math.hypot((t.x+other.x)/2-d.x,(t.z+other.z)/2-d.z)<.2:false)
   const passage=gate&&(gateSet.has(other)||!other.hidden&&t.visited)
   const path=passage?'M'+edge(0)+'L'+edge(.25)+'M'+edge(.75)+'L'+edge(1):'M'+edge(0)+'L'+edge(1)
   const line=active?'#a1f4ec':known?'#9eb5cd':'#5c7288'
   shell+='<path d="'+path+'" stroke="#020916" stroke-width="4.25"/>'
   edges+='<path d="'+path+'" stroke="'+line+'" stroke-width="'+(active?1.5:1)+'"/>'
   if(!passage||!active&&other.cell===h.current||!known)continue
   const block=doorBlock(s,gate),[x,y]=edge(.5)
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*degree
   doors+='<g data-gate="'+(block?'locked':'open')+'" transform="translate('+x+' '+y+') rotate('+angle+')"><path d="M-5 0H5" stroke="#041220" stroke-width="5"/>'+
    (block?'<path stroke="#ff976f" stroke-width="2.2" d="M-4-3L4 3M-4 3L4-3"/>':'<path stroke="#ffe0a2" stroke-width="1.85" d="M-4-3V3M4-3V3"/>')+'</g>'
  }
 }
 return '<g fill="none" stroke-linecap="round">'+shell+edges+doors+'</g>'
}
function rails(s,loc,big){
 let out=''
 for(const {gate,to,sign,block}of portals(s)){
  if(!big&&!to)continue
  const ink=block?'#ff9576':to?'#83ffe4':'#93b7c4'
  const [x,y]=loc(gate)
  const a=round(Math.atan2(.83*(gate.di*c-gate.dj*d),-gate.dj*c-gate.di*d)*degree)
  const w=big?(to?15:9):4
  const label=big&&to?`<circle r="9" stroke="${ink}" fill="#071624"/><text y="4.3" text-anchor="middle" fill="${ink}" font-size="12" font-weight="bold">${sign}</text>`:''
  out+=`<g transform="translate(${x},${y})" aria-hidden="true"><g transform="rotate(${a})"><path d="M-${w} 0H${w}" stroke="#09121a" stroke-width="${big?7:4}"/><path d="M-${w} 0H${w}" stroke="${ink}" stroke-width="${big?3:2}" ${block?'stroke-dasharray="3 2"':''}/></g>${label}</g>`
 }
 return out
}
function locationName(w,cell){
 const same=w.complex.rooms.filter(c=>c.visited&&c.title===cell.title)
 return same.length>1?cell.title+' · '+num(w.complex.rooms.indexOf(cell)+1):cell.title
}
function shortcuts(s){
 const {world:w}=s,h=w.complex,state=memo(s)
 const nearby=portals(s).filter(q=>q.to),exit=s.complete&&guidance(s).gate
 const buttons=state.targets=[]
 function jump(point,tag,title,note,block=''){
   const i=buttons.push({point,title})-1
   const on=state.pin===at(s,point)&&state.exact===point
   return `<button type="button" class="jump7" data-return="${i}" title="${html(title)}" aria-pressed="${on}" ${block?'disabled':''}>${tag}<span>${html(title)}</span><i>${html(on?'Метка':block||note)}</i></button>`
 }
 const out=nearby.map(({gate,to,sign,block})=>jump(to,`<b>${sign}</b>`,to.cell.visited?locationName(w,to.cell):'Неизвестный отсек',gate===exit?'К шлюзу':to.cell.visited?'Были':'Доступен',block)).join('')
 const goals=active(s).filter(([,id])=>id!=='done').map(([obj,id])=>{
   const tile=at(s,obj)
   const title=obj.name||icons[id][2]
   const reason=id==='door'&&!s.complete?'После задачи':''
   return jump(obj,'<span>'+swatch(id)+'</span>',title,level(tile),reason)
 }).join('')
 const back=h?.rooms.filter(cell=>cell.visited&&cell!==h.current).map(cell=>{
   const tile=cell.tiles.find(t=>t.visited)||cell.tiles.find(open)
   return tile?jump(tile,'<b>←</b>',locationName(w,cell),level(tile)):''
 }).join('')
 return (out?'<small>Выходы отсюда</small>'+out:'')+
   (goals?'<small>Найдено на палубе</small>'+goals:'')+
   (back?'<small>Пройденные отсеки</small>'+back:'')||
   '<p>Здесь появятся выходы и найденные объекты.</p>'
}
function toPoint(s,t,state){
 return state.exact&&state.pin===t&&Math.hypot(s.p.x-state.exact.x,s.p.z-state.exact.z)>1.45
}

function chart(s,big){
 const w=s.world,tiles=w.tiles.filter(t=>open(t)||t===at(s,s.p))
 const polys=tiles.map(t=>corners(t,w.size/2))
 const points=polys.flat(),xs=points.map(a=>a[0]),ys=points.map(a=>a[1])
 const x=Math.min(...xs),X=Math.max(...xs),y=Math.min(...ys),Y=Math.max(...ys)
 const scale=big?Math.min(17,798/Math.max(1,X-x),425/Math.max(1,Y-y)):3.68
 const cx=big?440-(X+x)*scale/2:0,cy=big?246-(Y+y)*scale/2:0
 const point=([a,b])=>[round(cx+a*scale),round(cy+b*scale)]
 const loc=v=>point(project(v.x,v.z,w.floor(v.x,v.z)||0))
 let plates='',walls='',zones='',interactive='',under='',decals=''
 const marks=big?active(s):[]
 const names=new Set()
 const activeTile=memo(s).pin||w.tileAt(s.p.x,s.p.z)
 const offset=big?6:1.75
 const hatch=big?'inspectFull':'inspectMini'
 plates+=`<defs><pattern id="${hatch}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V7" stroke="#abd3e1" opacity=".19" stroke-width="2"/></pattern></defs>`
 if(big)plates+=`<defs>
   <linearGradient id="lumen" x2=".28" y2="1"><stop stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000612" stop-opacity=".28"/></linearGradient>
   <pattern id="rimMesh" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><path d="M.8 0V13" stroke="#05131b" opacity=".8" stroke-width="2.3"/></pattern>
 </defs>`
 tiles.forEach((t,k)=>{
  const polygon=polys[k].map(point),[fill,line]=shade(t),next=neighbors(w,t)
  const poly=polygon.join(' '),at=loc(t),ramp=t.gx||t.gz
  if(!big){
   const current=!!t.cell&&t.cell===w.complex?.current,visited=t.visited||t.cell?.visited
   const ink=current?(t.style==='corridor'?'#225059':'#23616a'):visited?'#263c54':'#122334'
   plates+='<polygon points="'+poly+'" fill="'+ink+'" stroke="'+ink+'" stroke-width=".76"/>'
  }else plates+=`<polygon points="${poly}" fill="${fill}" fill-opacity="${t.visited?1:.39}" stroke="#0f252d" stroke-width="${big?1:.5}"/>`
  if(big){
    plates+=`<polygon points="${poly}" fill="url(#lumen)"/>`
    if(scale>7&&t.visited){
     const inner=corners(t,w.size*.435).map(point)
     decals+=`<path d="M${inner.join('L')}Z" stroke="${line}" fill="none" stroke-opacity=".27" stroke-width=".92" stroke-dasharray="4.3 2.5"/>`
    }
  }
  if(!t.visited)plates+=`<polygon points="${poly}" fill="url(#${hatch})"/>`
  if(big)for(let n=0;n<4;n++){
   const other=next[n],canWalk=other&&w.adjacent(t,other)
   if(canWalk&&open(other))continue
   const gap=canWalk&&!other.hidden
   if(!gap&&big){
    const p0=polygon[n],p1=polygon[(n+1)%4]
    const path=`M${p0}L${p1}v${offset}L${p0[0]} ${p0[1]+offset}Z`
    under+=`<path d="${path}" fill="${fill}" stroke="${line}" stroke-width=".7" stroke-opacity=".6"/><path d="${path}" fill="url(#rimMesh)"/>`
   }
   walls+=`<path d="M${polygon[n]}L${polygon[(n+1)%4]}" stroke="${gap?'#7594a2':t.visited?line:'#5b838d'}" stroke-width="${big?2:1.05}" ${gap?'stroke-dasharray="3,3"':''}/>`
  }
  if(ramp){
   const angle=Math.atan2(.83*(t.gx*d+t.gz*c),t.gx*c-t.gz*d)*degree
   zones+=`<g transform="translate(${at}) rotate(${round(angle)}) scale(${big?Math.min(1.3,scale/5):.65})" stroke="${t.visited?'#fff5b9':'#8cb7c0'}" stroke-width="1.8" fill="none"><path d="M-5-5L0 0L-5 5M1-5L6 0L1 5"/></g>`
  }
  if(big){
   const here=marks.filter(([o])=>w.tileAt(o.x,o.z)===t)
   const title=[html(t.cell&&!t.cell.visited?'Неизвестный отсек':t.zone)+' · '+level(t),...here.map(([o,id])=>html(o.name||icons[id][2]))].join('\n')
   interactive+=`<polygon data-pin="${w.tiles.indexOf(t)}" tabindex="${t===activeTile?0:-1}" role="button" aria-pressed="${memo(s).pin===t}" aria-label="${title}" fill="transparent" points="${poly}"><title>${title}</title></polygon>`
   // One small floor number per connected zone is enough.
   if(!ramp&&t.y&&t.visited&&!names.has(t.zone)&&!here.length&&t!==w.tileAt(s.p.x,s.p.z)&&t!==w.entry){
    names.add(t.zone)
    if(scale>5.6)zones+=`<text x="${at[0]}" y="${at[1]+4}" text-anchor="middle" fill="${line}" font-size="12">${t.y>0?'+':''}${Math.round(t.y/3)}</text>`
   }
  }
 })
 for(const ob of s.obstacles){
  if(big&&!ob.fixture&&exists(s,ob)){
   const [x,y]=loc(ob)
   zones+=`<ellipse cx="${x}" cy="${y}" rx="${round(scale*ob.r)}" ry="${round(scale*.83*ob.r)}" fill="#08131c" stroke="#bce6e557" stroke-width=".8"/>`
  }
 }
 const depth=big?`<g transform="translate(0 ${offset})" opacity=".23">${walls}</g>${under}`:''
 return {loc,scale,base:depth+plates+decals+(big?walls+zones+rails(s,loc,big):zones+bulkheads(s,tiles,polys,point)),interactive}
}

const icons={
 player:['#f5fff7','M0-10L7 7L0 4L-7 7Z','Вы'],
 enemy:['#ff6c5a','M0-6L6 5H-6Z','Противник'],
 entry:['#bbddd9','M-6 7V-7H6V7M-8 0H2L-2-4M2 0L-2 4','Вход',true],
 door:['#ffb566','M-6 7V-7H6V7M-4 0H8L4-4M8 0L4 4','Шлюз',true],
 goal:['#ffcd71','M0-8L8 0L0 8L-8 0ZM0-2L2 0L0 2L-2 0Z','Цель',true],
 echo:['#ffce67','M0-9L5 0L0 9L-5 0Z M-8-4L-10 0L-8 4 M8-4L10 0L8 4','Сигнал',true],
 cache:['#efabff','M0-7L7-3V4L0 8L-7 4V-3ZM-7-3L0 1L7-3M0 1V8','Тайник',true],
 secret:['#efabff','M-6 7V-2L0-8L6-2V7M0-3V3M-3 0H3','Архив',true],
 relay:['#f5bdff','M1-8L-6 1H-1L-2 8L6-2H1Z','Питание',true],
 express:['#ffd195','M-7 5L0-4L7 5M-7-8H7','К выходу',true],
 lift:['#b8d7ff','M-6-2L0-8L6-2M-6 2L0 8L6 2','Лифт',true],
 med:['#88ffbf','M-2-7H2V-2H7V2H2V7H-2V2H-7V-2H-2Z','Медстанция',true],
 supply:['#88ffbf','M-7-4H7V6H-7ZM-4-4V-7H4V-4M-7 0H7M0 0V3','Припасы',true],
 record:['#b5e3ff','M-6 7V-7H3L6-4V7ZM-3-2H3M-3 2H1','Запись',true],
 beacon:['#8bffdf','M-6-6Q-11 0-6 6M6-6Q11 0 6 6M-3-3Q-6 0-3 3M3-3Q6 0 3 3M0-1V1','Сканер',true],
 pin:['#efabff','M0 8V-8L8-5L0-2M-4 8H4','Метка',true],
 ramp:['#fff5ba','M-6 0L0-6L6 0M-6 6L0 0L6 6','Подъём',true],
 done:['#b0cdd2','M-5 0L-1 4L6-4','Осмотрено',true]
}
function symbol(id,at,scale=1,angle=0,bg=true){
 const [color,path,,line]=icons[id]
 return `<g transform="translate(${at}) scale(${scale}) rotate(${round(angle)})">${bg&&line?'<circle r="11" fill="#07181f" stroke="'+color+'" stroke-opacity=".48"/>':''}<path d="${path}" stroke="${line?color:'#07181f'}" stroke-width="${id==='player'?1.5:2}" stroke-linejoin="round" stroke-linecap="round" fill="${line?'none':color}"/></g>`
}
const swatch=id=>`<svg width="23" height="23" viewBox="-12 -12 24 24" aria-hidden="true">${symbol(id,[0,0],1,0,false)}</svg>`
const legendItem=id=>`<span>${swatch(id)}${icons[id][2]}</span>`

const at=(s,v)=>v?s.world.tileAt(v.x,v.z):null
const exists=(s,v)=>open(at(s,v))&&(!s.world.complex||at(s,v)?.cell?.visited)
function status(s){
 const w=s.world,t=at(s,s.p)||w.tiles[0]
 const plain=w.tiles.filter(v=>!v.hidden&&v.style!=='secret')
 const count=plain.filter(v=>v.visited).length
 const percent=Math.floor(100*count/Math.max(1,plain.length))
 return {t,count,total:plain.length,percent}
}
function active(s){
 const points=s.items.filter(o=>!o.used&&!s.complete).map(o=>[o,'goal'])
 if(!s.peaceful)points.push([s.door,'door'])
 for(const obj of s.world.sites){
  const k=obj.kind
  if(!icons[k])continue
  points.push([obj,obj.express?'express':obj.used&&k!=='lift'?'done':k])
 }
 if(s.secret&&!s.found)points.push([s.secret,'secret'])
 return points.filter(([v])=>exists(s,v))
}
function actors(s,model,big){
 const {loc}=model,{p,world:w}=s,player=loc(p),t=at(s,p),state=memo(s)
 const size=big?1:.61, kinds=new Set(['player','ramp'])
 let body='',transfer=false
 const nav=guidance(s),pass=nav.path
 transfer=!!nav.lift
 let start=player
 for(const dest of pass){
  const next=loc(dest)
  if(!open(at(s,dest)))break
  body+=`<path d="M${start}L${next}" fill="none" stroke="${nav.pin?'#efabff':'#68ffdc'}" stroke-width="${big?2.5:1.55}" stroke-dasharray="${big?'4 6':'2 4'}" stroke-linecap="round"/>`
  start=next
 }
 // Several mission terminals share a landing with an extra pickup. Keep
 // their symbols side by side rather than hiding one under the other.
 const groups=new Map(),marks=active(s)
 if(big&&exists(s,s.start)&&at(s,s.start)!==t)marks.push([s.start,'entry'])
 for(const [obj,id] of marks){
  if(!big&&(id==='done'||!at(s,obj)?.visited&&!at(s,obj)?.cell?.visited))continue
  const tile=at(s,obj)
  if(!groups.has(tile))groups.set(tile,[])
  groups.get(tile).push([obj,id])
 }
 for(const [tile,points] of groups){
  for(const [i,[obj,id]] of points.entries()){
   const xy=loc(points.length>1?tile:obj)
   if(points.length>1){
    const k=(i-(points.length-1)/2)*size*24
    xy[0]+=round(k*c)
    xy[1]+=round(k*d)
   }
   kinds.add(id)
   if(Math.hypot(xy[0]-player[0],xy[1]-player[1])<size*12)continue
   if(id==='goal')body+=`<circle cx="${xy[0]}" cy="${xy[1]}" r="${15*size}" fill="none" stroke="#ffb25d" stroke-width="1" opacity=".65"/>`
   body+=symbol(id,xy,id==='done'?size*.66:size)
  }
 }
 for(const e of s.enemies){
  if(e.death||e.hp<=0||!exists(s,e))continue
  kinds.add('enemy')
  body+=symbol('enemy',loc(e),e.elite?size*1.35:size)
 }
 if(state.pin){
  const [x,y]=loc(state.exact||state.pin)
  body+=`<path d="M${x} ${y-size*11}v${-7*size}" stroke="#efabff" stroke-width="2"/>`
  body+=symbol('pin',[x,y-size*24],size)
 }
 const facing=180+(yaw-p.a)*degree
 body+=`<g transform="translate(${player}) rotate(${round(facing)}) scale(${big?1:.64})">
   <path d="M0 0L-19-33Q0-43 19-33Z" fill="#b9fff0" opacity=".19"/>
   <circle r="13" fill="#07181f" stroke="#90ffea" stroke-width="1.6"/>
   </g>`+symbol('player',player,big?1:.66,facing)
 return {body,kinds,pass,transfer}
}
export function hudMap(s){
 if(!s.world)return ''
 return `<aside class="navMini" aria-label="Мини-карта">
  <div class="navMiniTop"><span></span><b></b></div>
  <div class="navMiniView"><svg viewBox="0 0 210 118" aria-hidden="true"><g><g></g><g></g></g></svg></div>
  <div class="navMiniBottom"><span><kbd>${html(s.mapKey||'M')}</kbd>Карта</span><b></b></div></aside>`
}
const replace=(node,val)=>{if(node.textContent!==val)node.textContent=val}
export function updateMap(s){
 if(!s.world)return
 const mini=document.querySelector('.navMini')
 if(!mini)return
 const state=memo(s)
 if(state.root===mini&&s.t<state.next&&state.cell===s.world.complex?.current)return
 state.cell=s.world.complex?.current
 state.next=s.t+1/20
 const {t,percent}=status(s)
 if(!t)return
 const root=mini.querySelector('svg>g'),w=s.world
 const signature=w.tiles.map(t=>t.visited?'2':open(t)?'1':'0').join('')+'|'+[state.cell?.id,!!s.complete,!!w.depot?.open,w.complex?.changes].join('/')
 if(state.root!==mini||state.signature!==signature){
  state.root=mini
  state.signature=signature
  state.mini=chart(s,false)
  root.firstElementChild.innerHTML=state.mini.base
 }
 const [x,y]=state.mini.loc(s.p)
 root.setAttribute('transform',`translate(${round(105-x)} ${round(59-y)})`)
 const frame=actors(s,state.mini,false)
 root.lastElementChild.innerHTML=frame.body
 replace(mini.querySelector('.navMiniTop span'),t.cell?.title||t.zone||w.name)
 replace(mini.querySelector('.navMiniTop b'),elevation(t))
 const nav=guidance(s),near=nav.path[0]
 // Retain the legacy pin steering API for accessible controls and QA.
 s.navigation=nav.pin&&near?{to:steeringPoint(s,nav),lift:!!nav.lift}:null
 replace(mini.querySelector('.navMiniBottom b'),state.pin?(nav.lift?'К лифту':near?'Метка':'У метки'):percent+'%')

}
function mapView(s){
 const m=chart(s,true),{t}=status(s),state=memo(s),{body,kinds,pass,transfer}=actors(s,m,true)
 const levels=floors.map(([fill,line,title])=>`<span><i style="--fill:${fill};--rim:${line}"></i>${title}</span>`).join('')
 const hint=state.pin
  ?(t===state.pin?(toPoint(s,t,state)?'Объект рядом · следуйте за огнями':'Вы у метки'):pass.length?'Метка · '+html(state.pinTitle||(state.pin.cell&&!state.pin.cell.visited?'Неизвестный отсек':state.pin.cell?.title||state.pin.zone))+' · '+html(guidance(s).label):html(guidance(s).label))
  :'Метка маршрута · щелчок или стрелки и Enter'
 const span=round(5*m.scale)
 const gauge=`<g transform="translate(23 471)" aria-hidden="true" fill="#c6d6de"><path d="M0 -7V0H${span}v-7M${span*.5} 0v-3" stroke="#aac0cd" fill="none" stroke-width="1.5"/><text x="${span+8}" y="0" font-size="15">5 м</text></g>`
 return {plot:`<div class="navScale"><b>${html(t?.cell?locationName(s.world,t.cell):t?.zone||s.world.name)} · ${level(t)}</b>${levels}<span><i class="navHash"></i>Не пройдено</span></div>
  <svg class="navSheet" viewBox="0 0 880 493" aria-label="Карта открытой части отсека">${gauge}${m.base}${body}${m.interactive}</svg>
  <div class="navPlotFoot"><div class="navHelp">${ico('map',22)}${hint}</div>${state.pin?'<button data-unpin>Убрать метку</button>':''}</div>`,kinds}
}
function steps(n){
 const d=n%10
 return n%100>=11&&n%100<=14?'участков':d===1?'участок':d>=2&&d<=4?'участка':'участков'
}
export function largeMap(current){
 const s=current.sim||current
 if(!s.world)return ''
 survey=new WeakRef(s)
 const w=s.world,{percent,count,total}=status(s),{plot,kinds}=mapView(s)
 const notes=w.sites.filter(q=>q.used&&q.text&&exists(s,q))
 const pending=s.discovery?.trace
 const trail=traceStatus(pending?{contour:{trail:pending}}:s.run)
 const collected=signals(s.run).includes(s.sector)
 const locked=w.sites.some(q=>q.kind==='cache'&&q.locked&&exists(s,q))
 const side=w.echo?.used?'Обратный лифт у маяка ведёт к выходу.':w.echo?'Мост открыт. Ищите маяк в зоне «'+w.echo.name+'».':locked?'Подайте питание на реле и откройте сейф. Внутри ключ от моста.':'Откройте сейф в боковом крыле. В нём ключ от моста.'
 const help=threadHelp(s)||(!s.run.roam&&!collected&&(w.echo||w.sites.some(o=>o.kind==='cache'&&exists(s,o)))?side:'Выберите открытую площадку на плане, чтобы поставить метку и проложить путь.')
 const mission=s.run.roam?(!w.echo?'Ищите сейф и потайной архив. В сейфе лежит ключ от моста.':!w.echo.used?'Мост выдвинут. Найдите золотой маяк в зоне «'+w.echo.name+'».':s.found?'Все три секрета найдены. Шлюз ведёт дальше.':'Сигнал принят. Ищите фиолетовое кольцо архива.'):s.complete?'Доберитесь до шлюза':s.peaceful?'Найдите терминал':missionPlan(s)||missions[s.task]||types[s.kind]?.[0]
 const index=memo(s).sheet||'route'
 const tab=(id,label)=>`<button type="button" data-sheet="${id}" aria-pressed="${id===index}">${label}</button>`
 const legend=['player','enemy','goal','door','ramp','entry','lift','express','record','supply','med','cache','echo','beacon','secret','relay','done'].filter(k=>kinds.has(k))
 return `<section class="navChart orbit${s.sector}">
   <header><div><small>${html(sectors[s.sector][0])} &nbsp; / &nbsp; Отсек ${num(s.run.depth+1)}</small><h1>${html(w.name)}</h1></div>
   <div class="row"><span>Пауза</span><button class="navReturn" data-a="back">${ico('back',23)}Вернуться <kbd>${html(s.mapKey||'M')}</kbd></button></div></header>
   <div class="navGrid"><div class="navPlot">${plot}</div>
    <aside class="navInfo">
     <div class="navObjective"><small>${ico('target',22)} Задача</small><strong>${html(mission)}</strong>
     <div class="navProgress"><span>Исследовано ${count} / ${total}</span><i style="--progress:${percent}%"></i>${percent}%</div></div>
     <div class="sheetTabs">${tab('route','Маршрут')}${tab('legend','Знаки')}${tab('log','Записи · '+notes.length)}</div>
     <div class="deckScroll scroll" tabindex="0">
     <div class="jumpList" ${index==='route'?'':'hidden'}>${shortcuts(s)}</div>
     <div class="deckLegend" ${index==='legend'?'':'hidden'}><small>Обозначения</small><div class="navLegend">${legend.map(legendItem).join('')}</div>
       <p>Сплошной контур отмечает посещённые площадки, штриховка — ещё не пройденные. Буквы у дверей соответствуют списку выходов. Красная полоса означает блокировку.</p>
     </div>
     <div class="navNotes" ${index==='log'?'':'hidden'}><small>${ico('ruin',22)} Записи отсека &nbsp; / &nbsp; ${num(notes.length)}</small>
      <div>${trail?`<p>${html(trail)}</p>`:''}<p class="navEmpty">${html(help)}</p>${notes.map(q=>`<strong>${html(q.name)}</strong><p>${html(q.text)}</p>`).join('')}</div>
     </div>
     <p class="returnHint" ${index==='route'?'':'hidden'}>${html(trail||help)}</p></div>
    </aside>
   </div>
  </section>`
}
if(typeof document!=='undefined')document.addEventListener('click',e=>{
 const hit=e.target.closest('.navSheet [data-pin],.navPlot [data-unpin],.navInfo [data-return],.navInfo [data-sheet]')
 if(!hit)return
 const s=survey?.deref()
 if(!s)return
 const chart=hit.closest('.navChart'),el=chart.querySelector('.navPlot'),state=memo(s)
 if(hit.dataset.sheet){
  state.sheet=hit.dataset.sheet
  const body=chart.querySelector('.deckScroll'),tabs=chart.querySelectorAll('[data-sheet]')
  for(const node of tabs)node.setAttribute('aria-pressed',String(node===hit))
  for(const [i,name]of ['route','legend','log'].entries())body.children[i].hidden=name!==state.sheet
  const help=body.querySelector('.returnHint')
  if(help)help.hidden=state.sheet!=='route'
  body.scrollTop=0
  return
 }
 const object=state.targets?.[Number(hit.dataset.return)]
 const tile=object?at(s,object.point):s.world.tiles[Number(hit.dataset.pin)]
 const select=open(tile)&&(state.pin!==tile||object&&state.exact!==object.point)
 state.last=null
 state.pin=select?tile:null
 state.exact=select&&object?object.point:null
 state.pinTitle=select&&object?object.title:''
 el.innerHTML=mapView(s).plot
 state.next=0
 const list=chart.querySelector('.jumpList'),scroll=list.parentElement.scrollTop
 list.innerHTML=shortcuts(s)
 list.parentElement.scrollTop=scroll
 if(object)list.querySelector('[data-return="'+hit.dataset.return+'"]')?.focus({preventScroll:true})
 else if(e.detail===0)el.querySelector('[data-pin][tabindex="0"]')?.focus({preventScroll:true})
})
// One Tab stop for the entire chart. Navigate in projected screen space,
// keeping undiscovered tiles entirely out of the DOM and focus order.
if(typeof document!=='undefined')document.addEventListener('keydown',e=>{
 const poly=e.target.closest?.('.navSheet [data-pin]')
 if(!poly||e.metaKey||e.altKey||e.ctrlKey)return
 if(['Enter','NumpadEnter','Space'].includes(e.code)){
   e.preventDefault();e.stopPropagation()
   if(!e.repeat)poly.dispatchEvent(new MouseEvent('click',{bubbles:true}))
   return
 }
 const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.code]
 if(!step)return
 e.preventDefault();e.stopPropagation()
 const center=p=>{const b=p.getBBox();return [b.x+b.width*.5,b.y+b.height*.5]}
 const [x,y]=center(poly)
 let closest=null,cost=Infinity
 for(const node of poly.closest('svg').querySelectorAll('[data-pin]')){
   if(node===poly)continue
   const [u,v]=center(node)
   const dx=u-x,dy=v-y
   const along=dx*step[0]+dy*step[1],across=Math.abs(dx*step[1]-dy*step[0])
   if(along<1)continue
   const distance=along+across*1.65+across*across/along*.58
   if(distance<cost){closest=node;cost=distance}
 }
 if(closest){
   poly.setAttribute('tabindex','-1')
   closest.setAttribute('tabindex','0')
   closest.focus({preventScroll:true})
 }
})
