import {clearLanes} from './arena8.js'
import {random} from './map.js'

// X, Z, collision radius, optional turn in quarter turns. Door axes and the
// north/south handoff for an evacuation capsule stay free. A central shaft
// uses its own set, with room for a large pursuer around the lip.
const stacks=[
 ['Койки вдоль прохода',[-4.5,-5.7,.96],[-4.5,-2.4,.93],[-4.5,2,.97],[-4.5,5.3,.96],[3.25,-3.8,1,1],[5.9,1.3,1,1],[3.2,3.9,.82,1]],
 ['Покинутая столовая',[-5.5,-4.8,1.15],[-2.15,-3.6,.87],[3.9,-4.7,1.27],[5.85,.54,.79],[3.8,4.24,1.24],[-4,3.4,1.02]],
 ['Три ширмы',[-5.55,-4,.94,1],[-3.13,-4,.92,1],[3.59,-1.62,1.05],[3.59,1.15,1.05],[-5.46,3.74,.94,1],[-3.14,3.74,.92,1]]
]
const canisters=[
 ['Обходной рукав',[-5.3,-4.42,1.12],[-3.45,-1.1,.94],[-3.45,3.86,1.02],[2.38,-4.97,1.04],[5.13,0,1.23],[2.95,5.09,.86]],
 ['Два ряда',[-3.48,-4.76,.99],[-3.48,0,.99],[-3.48,4.76,.99],[3.48,-4.76,.99],[3.48,0,.99],[3.48,4.76,.99]],
 ['Сломанная дуга',[-5.5,2.29,1.13],[-4.17,-2.81,1.07],[-.65,-5.23,.86],[4.39,-3.87,1.22],[5.17,1.45,.87]]
]
const freight=[
 ['Погрузочная полоса',[-4.68,-3.52,1.72],[-4.68,3.36,1.51],[4.99,-4.48,1.34],[4.04,2.35,1.84]],
 ['Сброшенный груз',[-5.2,-4.8,1.26],[-2.08,-1.92,1.23],[3.75,.7,1.81],[3.6,4.76,1.15],[-5.46,4.63,1.28]],
 ['Сухой док',[-4.65,.23,1.75],[.37,-4.57,1.88],[4.75,2.8,1.63]]
]
const dynamos=[
 ['Двойной контур',[-4.37,-1.18,1.76],[4.37,1.18,1.76],[-3.39,4.75,1],[3.39,-4.75,1]],
 ['Сдвиг фазы',[-5.43,-3.67,1.25],[.03,-2.68,1.79],[5.49,-3.67,1.25],[4.23,3.94,1.34],[-4.23,3.94,1.34]],
 ['Турбинный зал',[-5.63,3.1,.99],[-5.63,-3.1,.99],[2.85,-3.5,1.66],[3.51,2.54,1.6]]
]
const shafts=[
 ['Обход шахты',[-5.9,-5.9,1.1],[5.87,5.86,1.31],[-5.87,5.86,1.31],[5.9,-5.9,1.1]],
 ['Разрыв мостика',[-5.91,-3.81,.96],[-5.91,3.81,.96],[5.91,0,.92],[3.62,-5.98,.83,1]],
 ['Ремонт обода',[-5.72,4.93,1.22],[-4.73,-5.77,1.13],[5.88,.41,.83],[4.34,5.87,1.02,1],[5.95,-5.15,.84]]
]
export const floorplans=[stacks,dynamos,stacks,canisters,canisters,freight,stacks,dynamos,freight,canisters,stacks,canisters,stacks,freight]
export function configureDeck(r,area,obstacles){
 const w=area.world,h=w.complex
 if(!h||!(r.edition>=7)||r.practice||r.trySuit)return
 const rand=random([r.seed,r.sector,r.node.id,'bulk-cargo'])
 const core=h.rooms.find(a=>a.k==='core')
 const intro=!r.node.depth&&!r.sector&&!r.roam
 if(!intro){
  const pool=w.ring?shafts:floorplans[core.style],index=Math.floor(rand()*pool.length)
  const [name,...parts]=pool[index],sign=rand()>.5?-1:1
  const cabinet={0:'Койки вдоль прохода',2:'Сортировочная',6:'Холодный коридор',10:'Боковые стойки',12:'Укрытие смены'}
  const middle={0:'Покинутая столовая',2:'Четыре палаты',6:'Открытая стойка',10:'Узел связи',12:'Резерв коек'}
  core.plan=pool===stacks?[cabinet[core.style],middle[core.style],'Три перегородки'][index]:name
  core.pattern=index
  obstacles.length=0
  for(const [x,z,r,axis=0]of parts)obstacles.push({x:x*sign,z,r,axis})
 }else core.plan='Приёмный зал'
 clearLanes(w,obstacles)
 // Bolted-down machinery occupies one wall bay. No ramps, secret
 // passages or standpoints behind a console are narrowed by these props.
 for(const c of h.rooms){
  c.variant=Math.floor(rand()*3)
  if(!['port','starboard','spine','in'].includes(c.k)||c.tiles.length<2)continue
  const bays=c.sides.filter(a=>!a.door&&a.tile.style==='room'&&a.tile!==w.entry&&!a.tile.hidden)
  let count=0
  for(const side of bays){
   const {tile:t,di,dj}=side
   if(t.fitted||di>0||dj>0)continue
   const radius=c.style===5?1.04:.81
   const o={x:t.x+di*(3-radius),z:t.z+dj*(3-radius),r:radius,wall:true,axis:di?1:0}
   const reserved=[...w.sites,...w.goals,...w.lanes,area.door,area.start,...obstacles]
   if(reserved.some(q=>Math.hypot(q.x-o.x,q.z-o.z)<radius+(q.r??.76)+1.4))continue
   if(w.goals.some(q=>w.tileAt(q.x,q.z)===t))continue
   t.fitted=true;obstacles.push(o)
   if(++count>=1+(c.tiles.length>6&&c.variant===2))break
  }
 }
 for(const o of obstacles){
  const c=h.at(o)
  if(c){o.style=c.style;o.variant=c.variant;o.pattern=c.pattern}
 }
}
