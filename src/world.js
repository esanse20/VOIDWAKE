import {expansion} from './arena8.js'
import {deploy} from './annex.js'
import {random,pick} from './map.js'
const regions=[
 ['Распределитель','Стеклянный рукав','Контур дезинфекции','Блок наблюдения','Отсек нулевых проб','Карантинный пост','Спасательный док'],
 ['Колодец буровой','Гребень ледника','Станция оттайки','Озёрный разрез','Подлёдная линза','Сейсмостанция','Верхняя штольня'],
 ['Сердцевина сада','Сплетение корней','Споровая галерея','Теплица прилива','Ночная оранжерея','Станция прививки','Венчик'],
 ['Цех противовесов','Монорельс','Нулевой конвейер','Магнитный пресс','Тайная плавильня','Сортировочная','Мост к элеватору'],
 ['Двор эха','Дорога паломника','Обратный горизонт','Предел вещества','Зал без времени','Последняя орбита','Верхний предел']
]
const plans=['Двойной мост','Открытый траверс','Каскад','Встречные пролёты','Смотровая дуга','Ломаный хребет','Три пролёта','Водосброс','Тамбур смены','Боковой затвор','Двойная спираль','Хвост кометы']
const ports={shop:'Грузовая биржа',repair:'Медицинский блок',signal:'Антенное поле',anomaly:'Камера разлома',cache:'Контейнерная',ruin:'Фонотека'}
export const planCount=plans.length
function crossing(r,id){
 // A separate roll leaves the ordering of all the original generator's choices intact.
 const {node:n}=r
 if(r.classicDecks)return id
 const dice=random([r.seed,r.sector,n.id,'approach'])
 if(r.roam)return Math.floor(dice()*planCount)
 if(!n.task){
  if(n.kind==='shop'||n.kind==='repair')return dice()<.68?8:dice()<.6?9:0
  if(n.kind==='anomaly'||n.kind==='signal')return dice()<.57?pick(dice,[10,11]):id
  return dice()<.53?pick(dice,[8,9,10]):id
 }
 return dice()<.32?pick(dice,[9,10,11]):id
}
const records=[
 ['Дежурный запер шлюз изнутри. За стеклом маячили восемь фонарей, хотя на смену заступили семеро.','У пробирки семь сорванных пломб. Восьмая всё ещё тёплая.','Голос в служебном канале просил не называть его по имени. Имя уже было на моём пропуске.','Пустой скафандр дошёл до камеры сам. Внутри шлема билась капля крови.'],
 ['Здесь лёд старше станции. В керне сохранился отпечаток наших будущих подошв.','Стук под настилом совпал с моим пульсом. Я задержал дыхание. Он ускорился.','Вчера подняли первую пробу. На стенке контейнера уже была дата завтрашней смены.','Эхолот рисует под нами вторую вышку. Она уходит на три километра вниз.'],
 ['Мы посадили семь семян. За ночь выросло восемь одинаковых кабин диспетчера.','Когда отключили воздух, сад продолжил дышать за нас.','Цветы открылись на звук аварийной сирены. С тех пор мы ходим молча.','Корни повторяют схему шлюзов. Побег за спиной уже тянется к выходу.'],
 ['Рельсы привезли с орбиты. На каждом выбит номер одного и того же вагона.','Пресс остановили вручную. В матрице лежала деталь, похожая на человеческое ухо.','Машины строили спасательные шлюзы. Все они открылись в одну крошечную кладовую.','Справа идёт линия упаковки. В пустых ящиках слышно море.'],
 ['Я увидел всех семерых с той стороны. Они прикладывали ладони к стеклу. Восьмая ладонь была моей.','Здесь нет секунд. Чтобы дождаться рассвета, придётся вернуть хотя бы одну.','Я ответил на свой зов. Из динамика посыпалась соль.','Последняя запись не закончена. Человек в ней всё ещё подбирает слово.']
]
export const heightOn=(t,x,z)=>t.y+t.gx*(x-t.x)+t.gz*(z-t.z)
export function adjacent(a,b){
 if(!a||!b||Math.abs(a.i-b.i)+Math.abs(a.j-b.j)!==1)return false
 if(a.i!==b.i?(a.gz||b.gz):(a.gx||b.gx))return false
 const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
 return heightOn(a,x,z)===heightOn(b,x,z)
}
export function generateWorld(r,obstacles,layout){
 const {node:n,sector}=r,rand=random([r.seed,n.id,sector,'passages'])
 const first=!n.depth&&!sector&&!r.roam,peaceful=!n.task,rescue=n.kind==='rescue'
 const planned=r.roam&&r.seed==='ЭОС-7'
 const id=planned?[0,5,4,3,7][sector]:first?(n.kind==='battle'?0:2):crossing(r,Math.floor(rand()*8))
 const mirror=rand()<.5?1:-1,sign=first?1:rand()<.5?1:-1,H=3*sign
 const names=regions[sector],tiles=[],sites=[],lookup=new Map()
 const at=(i,j)=>lookup.get(i*200+j)
 const tileAt=(x,z)=>at(Math.floor((x+3)/6),Math.floor((z+3)/6))
 const floor=(x,z)=>{let t=tileAt(x,z);return t?heightOn(t,x,z):0}
 function add(i,j,y=0,style='hall',zone=0,hidden=false,gx=0,gz=0){
  i*=mirror;gx*=mirror
  const key=i+','+j
  if(at(i,j))throw Error('Повтор координат '+key)
  const t={i,j,key,x:i*6,z:j*6,y,gx,gz,zone:names[zone],style,hidden,seen:false,visited:false}
  tiles.push(t);lookup.set(i*200+j,t);return t
 }
 const rampX=(i,j,from,to,k=1)=>add(i,j,(from+to)/2,'ramp',k,false,(to-from)/6,0)
 const rampN=(i,j,from,to,k=1)=>add(i,j,(from+to)/2,'ramp',k,false,0,(from-to)/6)
 const walk=(i,j,y,k=1)=>add(i,j,y,'bridge',k)
 const room=(i,j,y,k=3)=>add(i,j,y,'room',k)
 const hidden=(i,j,y)=>add(i,j,y,'secret',4,true)
 const point=(t,dx=0,dz=0)=>({x:t.x+dx*mirror,z:t.z+dz})
 const site=(t,kind,name,dx=0,dz=0)=>{const a={...point(t,dx,dz),name,kind,used:false,text:''};sites.push(a);return a}
 const ring=!rescue&&!first&&(layout===1||peaceful&&id%2===1)
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  if(ring&&i===0&&j===0)continue
  add(i,j,0,'hall')
 }
 if(ring){
  for(let k=obstacles.length-1;k>=0;k--)if(Math.abs(obstacles[k].x)<4.25&&Math.abs(obstacles[k].z)<4.25)obstacles.splice(k,1)
 }
 // Twelve hand-built northern crossings. Each can face either way and rise or fall.
 let exit,lookout,landing,spur
 const gate=(i,j,y)=>add(i,j,y,'exit',6)
 if(id===0||id===6){
  const level=id===0?H:-H
  for(const a of [-1,1]){rampN(a,-2,0,level);walk(a,-3,level)}
  landing=room(0,-3,level,5)
  lookout=at(-mirror,-3)
  if(id===6){
   rampN(0,-4,level,level*2);exit=gate(0,-5,level*2)
   room(1,-4,level,3);spur=hidden(2,-4,level)
  }else exit=gate(0,-4,level)
 }else if(id===1||id===5){
  const a=id===1?-1:1
  rampN(-a,-2,0,H);landing=room(-a,-3,H,5)
  for(const k of [0,a])walk(k,-3,H)
  if(id===5){
   rampX(-2,-3,2*H,H);lookout=room(-3,-3,2*H)
   exit=gate(-3,-4,2*H)
  }else{
   lookout=room(2,-3,H);exit=gate(2,-4,H)
   spur=hidden(3,-3,H)
  }
 }else if(id===2||id===7){
  for(const a of [-1,1]){
   rampN(a,-2,0,a*H)
   walk(a,-3,a*H)
   rampN(a,-4,a*H,0)
   room(a,-5,0,5)
  }
  landing=room(0,-5,0,5);exit=gate(id===7?-1:0,-6,0)
  lookout=at(mirror,-3)
  if(id===7){walk(2,-3,H,2);spur=hidden(3,-3,H)}
 }else if(id===3){
  rampN(0,-2,0,-H);landing=room(0,-3,-H,5)
  rampX(-1,-3,0,-H);lookout=room(-2,-3,0)
  rampX(1,-3,-H,0);room(2,-3,0)
  for(let i=-2;i<=2;i++)walk(i,-4,0)
  exit=gate(0,-5,0)
 }else if(id===8){
  // A fast walk to the service counter, with an elevated loop back to the relay.
  rampN(0,-2,0,H,5);exit=gate(0,-3,H)
  rampN(-1,-2,0,H,5);landing=room(-1,-3,H,5)
  lookout=room(1,-3,H,5);spur=hidden(-2,-3,H)
  walk(2,-3,H);room(3,-3,H,2);walk(3,-2,H,2)
 }else if(id===9){
  // One level shortcut and a lower lock. The upper gallery leads back to the far wing.
  rampN(-1,-2,0,-H);room(-1,-3,-H,3)
  rampX(0,-3,-H,0);walk(1,-2,0);room(1,-3,0,5)
  rampX(2,-3,0,H);lookout=room(3,-3,H,2);walk(3,-2,H,2)
  landing=room(1,-4,0,5);exit=gate(1,-5,0)
  spur=hidden(3,-4,H)
  walk(-2,-3,-H);room(-3,-3,-H,3);walk(-3,-2,-H)
 }else if(id===10){
  // Descend to the bottom of a well, then choose which of the two spiral arms to climb.
  rampN(0,-2,0,-H);landing=room(0,-3,-H,5)
  for(const a of [-1,1]){
    rampX(a,-3,a<0?0:-H,a<0?-H:0)
    room(2*a,-3,0,3);rampN(2*a,-4,0,H)
    room(2*a,-5,H,5);walk(a,-5,H)
  }
  lookout=at(-2*mirror,-5);exit=gate(0,-5,H);spur=hidden(3,-3,0)
 }else if(id===11){
  // Two opposed traverses meet one floor below the hall. A side ramp drops twice as far.
  rampN(-1,-2,0,-H);room(-1,-3,-H,5)
  rampX(-2,-3,-2*H,-H);lookout=room(-3,-3,-2*H,3)
  spur=hidden(-4,-3,-2*H)
  walk(-1,-4,-H);landing=room(-1,-5,-H,5);exit=gate(-1,-6,-H)
  rampN(1,-2,0,H);walk(1,-3,H);rampN(1,-4,H,0)
  room(1,-5,0,5);rampX(0,-5,-H,0)
  walk(2,-3,H,2);room(3,-3,H,2);walk(3,-2,H,2)
 }else{
  rampN(-1,-2,0,H);landing=room(-1,-3,H,5)
  rampN(1,-2,0,H);lookout=room(1,-3,H)
  for(let i=-1;i<=1;i++)walk(i,-4,H)
  rampN(0,-5,H,H*2);exit=gate(0,-6,H*2)
  spur=hidden(-2,-3,H)
 }
 const east=rand()>.42||first
 const span=expansion(r,ring,east,id)
 if(span)for(const dir of [-1,1]){
  const rows=dir===1?span.east:span.west
  for(const j of rows)add(2*dir,j)
 }
 const shelf=span?.tier?-sign*2:0
 if(shelf){
  // Separate ramps and a full-width inner wall form a second attack
  // route around the machinery. Neither ramp has an open lateral edge.
  for(const j of [-1,1])add(-2,j,shelf/2,'ramp',0,false,-shelf/6,0).coreRamp=true
  for(const j of [-1,0,1])add(-3,j,shelf)
 }
 const approach=span?.south?1:0
 if(approach)for(const i of [-1,0,1])add(i,2)
 const portShift=shelf?2:span?.west.length?1:0,starShift=span?.east.length?1:0
 const offset=i=>i<0?i-portShift:i+starShift
 const sideAdd=(i,...data)=>add(offset(i),...data)
 const sideRampX=(i,...data)=>rampX(offset(i),...data)
 const sideRampN=(i,...data)=>rampN(offset(i),...data)
 const sideRoom=(i,...data)=>room(offset(i),...data)
 const sideHidden=(i,...data)=>hidden(offset(i),...data)
 const sideWalk=(i,...data)=>walk(offset(i),...data)
 // Side pass connects to the hall twice. Dead ends lead to hidden alcoves.
 sideRampX(2,-1,0,H,2);const fork=sideRoom(3,-1,H,2)
 const deck=sideWalk(3,0,H,2)
 if(east){sideRoom(3,1,H,2);sideRampX(2,1,0,H,2)}
 const side=sideHidden(4,east?1:0,H)
 if(rand()>.46){const sideChamber=sideHidden(5,side.j,H);site(sideChamber,'supply','Забытый контейнер',1.45,-1.03)}
 const west=rand()>.5?-1:1
 // Four kinds of side branches, from shallow pockets to a second buried floor.
 // Both the starting elbow and the return ramp remain usable in either direction.
 const wing=planned?[1,2,0,3,2][sector]:first?1:Math.floor(rand()*4)
 sideRampX(-2,0,-H,shelf,3)
 const bay=sideRoom(-3,0,-H,3)
 let tunnel,den
 if(wing===2){
  sideRampX(-4,0,-H*2,-H,3)
  tunnel=sideAdd(-5,0,-H*2,'corridor',3)
  sideAdd(-5,west,-H*2,'corridor',3)
  den=sideHidden(-5,west*2,-H*2);sideHidden(-4,west*2,-H*2)
 }else if(wing===3){
  tunnel=sideAdd(-4,0,-H,'corridor',3)
  sideRoom(-5,0,-H);sideRampN(-5,1,0,-H,3)
  den=sideHidden(-5,2,0);sideHidden(-4,2,0)
  sideAdd(-3,2,0,'corridor',3);sideRampN(-3,1,0,-H,3)
 }else{
  tunnel=sideAdd(-3,west,-H,'corridor',3)
  den=sideHidden(-4,west,-H)
  if(wing===1){
   sideHidden(-5,west,-H);sideHidden(-5,0,-H)
   sideAdd(-5,-west,-H,'corridor',3)
   sideWalk(-4,-west,-H,3);sideRoom(-3,-west,-H,3)
  }else if(rand()>.5)sideHidden(-4,0,-H)
 }
 // A different approach to the centre, sometimes below the central island.
 const startLane=rand()>.5?1:-1
 let start={x:rescue?-1.38:0,z:layout===1?4:3.85}
 let entry
 if(!rescue&&(first||peaceful||id%3!==0)){
  const lane=first?0:startLane,level=first?3:(id%2?H:-H)
  rampN(lane,2+approach,level,0,6)
  entry=room(lane,3+approach,level,6)
  if(first||id%2){
   const b=first?startLane:0
   walk(b,3+approach,level,6);room(first?-b:-lane,3+approach,level,6)
   if(!first)rampN(-lane,2+approach,level,0,6)
  }
  start=point(entry,0,.4)
 }else if(!rescue){
  add(0,2+approach,0,'corridor',6);entry=room(0,3+approach,0,6);start=point(entry)
 }
 const port=peaceful&&!r.roam?ports[n.kind]:null
 exit.zone=port||'Выходной шлюз'
 if(port){
  for(const t of tiles){
    if(t===exit||t.hidden||t.style!=='room'||!adjacent(exit,t))continue
    t.zone=port
  }
 }
 const door=point(exit,0,-1.4),terminal=point(exit,0,-.7)
 const secret=(r.roam||first||rand()<.52)?point(den):null
 const recorder=site(spur||(!secret?den:bay),'record','Голос из смены',-.91,1.52)
 recorder.text=records[sector][(n.depth+Math.floor(rand()*4))%4]
 const lock=r.roam||first||rand()<.62
 if(lock)site(fork,'relay','Реле хранилища',1.25,-.85)
 const cache=site(side,'cache',lock?'Сейф с блокировкой':'Тайник смены',.54,-1.67)
 cache.locked=lock
 site(tunnel,rand()>.51?'med':'supply','Резерв смены',-1.6,.15)
 if(!secret&&spur)site(den,'supply','Комплект техника')
 const scan=site(entry||at(0,1),'beacon','Сканер палубы',entry?-1.62:1.75,entry?.48:.22)
 // Lift pair bypasses a detour. The main exit is reachable by foot in every plan.
 const top=site(lookout,'lift','Фазовый лифт',-1.34,.9)
 const bottom=site(deck,'lift','Фазовый лифт',.7,0)
 top.to={x:bottom.x,z:bottom.z};bottom.to={x:top.x,z:top.z}
 // Empty side platforms can hide an extra log or a repair kit. A scenic
 // detour is never required to reach a normal terminal.
 const ledges=tiles.filter(t=>t.j===3+approach&&t!==entry)
 if(ledges.length){
   const log=site(pick(rand,ledges),'record','Бортовой журнал',.2,1.7)
   log.text=records[sector][(records[sector].indexOf(recorder.text)+2)%4]
 }
 const goals=[point(bay,.86,-.42),point(fork,-.95,.49),point(landing,.9,0)]
 const lanes=[point(fork),point(bay),point(landing)]
 const world={id,wing,port,name:plans[id],tiles,tileAt,adjacent,floor,sites,size:6,goals,lanes,exit,entry,ring,sign,mirror,scan}
 if(span)world.expansion={...span,portShift,starShift}
 world.deploy=()=>deploy(world,sector,side,add,site)
 return {world,door,terminal,secret,start}
}
