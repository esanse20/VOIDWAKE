// The studio borrows only deterministic constructors. No game entry point,
// saved slot, input queue, enemy AI or timer is running here.
import {trip} from '../src/scout.js'
import {start,route} from '../src/run.js'
import {random} from '../src/map.js'
import {encounter} from '../src/sim.js'
import {planCount} from '../src/world.js'
import {types,sectors} from '../data/world.js'
import {roles} from '../data/gear.js'

export const decks=sectors.map(([name,desc],sector)=>({id:String(sector),name,desc,sector}))
const examples=new Map()
export function samples(sector){
 if(examples.has(sector))return examples.get(sector)
 // Preserve names and the seed-to-layout relation of the installed generator.
 const batch=new Map()
 for(let n=0;n<1000&&batch.size<planCount;n++){
  const seed='ПЛАН-'+n
  const i=Math.floor(random([seed,sector,'roam-'+sector,'approach'])()*planCount)
  if(batch.has(i))continue
  const {world}=encounter(trip(sector,seed))
  batch.set(world.id,{id:seed,name:world.name})
 }
 const list=Array.from(batch).sort((a,b)=>a[0]-b[0]).map(([,entry])=>entry)
 examples.set(sector,list)
 return list
}

export function rooms(sector,seed,level){
 const r=start(seed,'vanguard','blade',level)
 r.sector=sector
 return [{id:'roam',name:'Свободный обход'},...route(r).flat().map(node=>({
    id:node.id,name:`${node.depth+1}.${node.lane+1}  ·  ${types[node.kind][0]}`,node
 })),{id:'vault',name:'Хранилище',node:{kind:'vault',id:'vault',depth:0}}]
}

function safePoint(s,o,offset=.0){
 if(!offset&&!s.blocked(o,s.p.r))return {x:o.x,z:o.z}
 for(const r of [offset||1.45,1.9,1,2.4,3.2]){
  for(let j=0;j<20;j++){
   const a=(j%2?1:-1)*Math.ceil(j/2)*Math.PI/10
   const x=o.x+r*Math.sin(a),z=o.z+r*Math.cos(a)
   if(!s.blocked({x,z},s.p.r))return {x,z}
  }
 }
 return {x:s.start.x,z:s.start.z}
}

function stageOnly(r){
 const s=encounter(r)
 s.spawns.length=0;s.enemies.length=0;s.resetCamera=true
 s.t=4
 return s
}

export function openDeck(item,c){
 const i=item.sector,list=rooms(i,c.seed,+c.level)
 const place=list.find(a=>a.id===c.room)||list[0]
 c.room=place.id
 const r=place.node?start(c.seed,'vanguard','blade',+c.level):trip(i,c.seed)
 if(place.node)Object.assign(r,{sector:i,node:place.node,depth:place.node.depth})
 const s=stageOnly(r),w=s.world
 const marks=[]
 const put=(id,name,o,offset)=>{if(o)marks.push({id,name,...safePoint(s,o,offset)})}
 put('start','Точка входа',s.start)
 if(w){
  if(c.wing)w.deploy()
  const zones=new Set()
  for(const t of w.tiles){
   if(t.hidden||zones.has(t.zone)||t.style==='ramp')continue
   put('z'+zones.size,t.zone,t)
   zones.add(t.zone)
  }
  let n=1
  for(const ramp of w.tiles.filter(t=>!t.hidden&&t.style==='ramp'))put('r'+n,'Переход '+n++,ramp)
  for(const [j,obj] of w.sites.entries())if(obj.kind!=='echo')put('s'+j,obj.name,obj,1.7)
  if(w.echo)put('echo',w.echo.name,w.echo,1.8)
 }else put('center','Центр зала',{x:0,z:0})
 if(s.peaceful)put('terminal','Терминал',s.terminal,2)
 put('door','Шлюз',s.door,1.8)
 const title=w?.name||place.name.split('·').at(-1).trim()
 const field={s,title,list,marks}
 focus(field,c)
 return field
}
export function focus(field,c){
 const pos=field.marks.find(m=>m.id===c.point)||field.marks[0]
 c.point=pos.id
 const s=field.s
 Object.assign(s.p,{x:pos.x,z:pos.z})
 s.here=s.world?.tileAt(pos.x,pos.z)
 s.resetCamera=true
}

const shots=[
 ['spark','Щит',.94,0x76ecff],['critical','Критический удар',1.24,0xffd475],
 ['shatter','Раскол льда',1.82,0x99ecff],['blast','Взрыв',2.24,0xff7643],
 ['wave','Защитная волна',3.8,0x65ffe5],['slash','Взмах клинка',2.86,0x59ffed],
 ['echo','След удара',2.86,0xffc06d],['beam','Пробивающий луч',.13,0x89ecff]
]
const patterns=[['line','Луч',6.8],['ring','Кольцо',2.45],['circle','Удар',2.7],['cone','Сектор',4.2]]
export const effects=[
 ...roles.map(role=>({id:'res-'+role.id,name:role.name,group:'Резонанс',role,desc:role.trait})),
 ...shots.map(([kind,name,r,ink])=>({id:kind,name,group:'Контакт',kind,r,ink,desc:'Показана одна вспышка. На паузе перемещайте ползунок с шагом в один игровой такт.'})),
 ...patterns.map(([kind,name,r])=>({id:kind,name,group:'Угроза',pattern:kind,r,desc:'Сплошной край отмечает границу атаки. Отсчёт движется к этой границе и сбрасывается без урона.'}))
]

export function lightTable(item,c){
 const role=item.role||roles[0]
 const r=start('СТУДИЯ',role.id,role.weapon)
 r.sector=+c.region
 r.node=route(r).flat().find(n=>n.kind==='boss')
 r.depth=r.node.depth
 const s=stageOnly(r)
 Object.assign(s.p,{x:0,z:0,a:0})
 if(item.pattern){
  const axial=['line','cone'].includes(item.pattern)
  s.warns.push({kind:item.pattern,x:0,z:axial?-2.55:0,r:item.r,a:0,arc:1.75,width:1.05,delay:1.4,time:1.4,color:0xff492b})
 }
 return {s}
}
export function playField(field,item,time){
 const {s}=field
 s.t=4+time
 if(item.role)s.p.res=7-time%7
 if(item.pattern)s.warns[0].time=1.4-time%1.4
 if(!item.kind)return
 // Rebuild an effect at its exact age, so scrubbing backwards is reversible.
 s.effects.length=0
 const {kind,r,ink}=item,arc=kind==='slash'||kind==='echo'
 s.fx(kind,0,arc||kind==='wave'?0:1.23,r,ink,{a:0,arc:2.48,heavy:false,X:1.6,Z:4.7})
 const v=s.effects[0]
 v.time=v.ttl-time%.8
 if(v.time<=0)s.effects.length=0
}
