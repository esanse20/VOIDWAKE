import {note} from './contour.js'
import {other} from './compartments.js'
// One trace can be followed at a time. Neither paper nor plate ever becomes
// a terminal. Crossing the marked floor is the second half of a find.
export const traces={
 medic:{name:'Носилки № 8',mark:'сломанный белый крест',color:0xb8ffe1,
  clue:'На бинте оборванный крест. В следующих отсеках ищите такой след у боковой двери. Встаньте на крест в тупике.',
  prize:'При следующем пробое щита в бою восстановится до 18 здоровья.'},
 coil:{name:'Контур обхода',mark:'парные медные полосы',color:0xffba70,
  clue:'Кабель уходит под две медные полосы. В следующем отсеке следуйте таким насечкам в боковой проход. Встаньте на медную стяжку.',
  prize:'В следующем бою разряд оглушит врагов в 5 м на 1,75 с. Стражи защищены.'}
}
const eligible=r=>r.edition>=7&&r.contour&&!r.roam&&!r.practice&&!r.sandbox&&!r.trySuit
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export function clue7(s,q){
 const r=s.run
 if(!eligible(r)||s.discovery.trace||r.depth>5)return
 const prev=r.contour.trail
 if(prev&&(prev.stage!==3||Math.floor(prev.at/8)===s.sector))return
 const id=q.kind==='record'?'coil':q.kind==='med'||q.name==='Резерв смены'||q.name==='Передача медиков'?'medic':null
 if(!id)return
 const info=traces[id]
 s.discovery.trace={id,stage:1,at:r.cleared}
 s.discovery.log.push([info.name,info.clue])
 s.readout=q.text?q.text+'  /  След · '+info.mark+' · '+(s.mapKey||'M'):info.clue
 s.readUntil=s.t+7.5
}
export function traceStatus(r){
 const a=r.contour?.trail
 if(!a||a.stage===3)return ''
 const t=traces[a.id]
 return t.name+' · '+(a.stage===1?'Ищите у боковой двери '+t.mark+'. Встаньте на такой же след в тупике.':t.prize)
}
export function layTrace(s){
 const r=s.run,w=s.world,h=w?.complex
 if(!h||!eligible(r))return
 const a=r.contour.trail
 if(!a||a.stage===3||a.at>=r.cleared)return
 if(a.stage===2){
  if(!s.peaceful)s.aid7=a.id
  return
 }
 const root=h.rooms.find(q=>q.k==='core')
 const path=new Map([[root,[]]]),list=[root]
 for(const c of list)for(const d of c.ports){
  const n=other(d,c)
  if(path.has(n)||n.k==='out'||n.k==='in')continue
  path.set(n,[...path.get(c),d]);list.push(n)
 }
 const pockets=list.filter(c=>c.k==='pocket')
 // Prefer an unoccupied shallow recess. If only a stocked one exists,
 // use the other end of its plate. Never narrow a door or obstruct a lift.
 const occupied=c=>w.sites.some(q=>h.at(q)===c)||s.secret&&h.at(s.secret)===c
 const score=c=>path.get(c).length+(occupied(c)?4:0)+Math.min(...c.tiles.map(t=>distance(s.start,t)))*.037
 for(const c of pockets.sort((x,y)=>score(x)-score(y))){
  const way=path.get(c)
  let best,value=-Infinity
  for(const t of c.tiles){
   for(const [x,z]of [[0,0],[1.2,0],[0,1.22],[-1.2,0],[0,-1.23]]){
    const p={x:t.x+x,z:t.z+z}
    if(s.blocked(p,.75))continue
    let merit=-distance(p,way.at(-1))*.35
    for(const o of [...w.sites,s.secret])if(o&&distance(p,o)<2.13)merit-=2
    if(merit>value){best=p;value=merit}
   }
  }
  if(best){
   const marks=new Map()
   let p=root
   for(let j=0;j<way.length;j++){
    const dest=other(way[j],p)
    const length=d=>distance(d,way[j+1]||best)+distance(d,way[j-1]||s.start)*.5
    way[j]=p.ports.filter(d=>other(d,p)===dest).sort((a,b)=>length(a)-length(b))[0]
    marks.set(p,way[j]);p=dest
   }
   w.trace={id:a.id,way,marks,point:best,cell:c,heard:new Set(),root}
   return
  }
 }
}
export function findTrace(s){
 const a=s.world?.trace
 if(!a||a.found||s.p.hp<=0||s.leaving)return
 const c=s.world.complex.current
 if(c===a.cell&&distance(s.p,a.point)<1.17){
  const t=traces[a.id]
  a.found=true
  s.discovery.trace={id:a.id,stage:2,at:s.run.cleared}
  s.discovery.data+=2;s.discovery.secrets++
  s.discovery.log.push([t.name,t.prize])
  s.notice=t.name+'  /  +2 данных';s.until=s.t+3.1
  s.readout=t.prize;s.readUntil=s.t+5.9
  s.fx('wave',a.point.x,a.point.z,1.48,t.color)
  s.sound('reward',a.point);return
 }
 for(const d of a.way){
  if(a.marks.get(c)!==d||a.heard.has(d)||distance(s.p,d)>3.92)continue
  a.heard.add(d);s.sound('tapping',d,a.id)
 }
}
// One genuine break or one approach, after the discovery has been banked.
// Never stuns a boss, never shoots through a closed room, never revives.
export function helpFromShift(s,broken=false){
 const id=s.aid7
 if(!id||s.p.hp<=0||s.complete)return
 const p=s.p
 if(id==='medic'){
  if(!broken||s.max<=p.hp)return
  const n=Math.min(18,s.max-p.hp);p.hp+=n
  s.notice='Носилки № 8 · +'+Math.ceil(n)+' здоровья'
 }else{
  if(broken)return
  const group=s.enemies.filter(e=>e.hp>0&&!e.boss&&!e.death&&distance(e,p)<5&&s.lineOfSight(p,e,.034))
  if(!group.length)return
  for(const e of group){
   e.stun=Math.max(e.stun||0,1.75)
   s.fx('beam',p.x,p.z,.12,0xffcb76,{X:e.x,Z:e.z})
  }
  s.notice='Контур обхода · разряд на 1,75 с'
 }
 s.until=s.t+2.42;s.fx('wave',p.x,p.z,id==='medic'?1.5:5,traces[id].color)
 s.sound('active',p);s.aid7=null
 s.discovery.trace={id,stage:3,at:s.run.cleared}
}
export function bankTrace(s){
 const t=s.discovery.trace,r=s.run
 if(!t)return
 r.contour.trail={...t}
 const a=traces[t.id]
 note(r,a.name,t.stage===1?a.clue:t.stage===2?a.prize:'Сработала помощь в бою.')
}
