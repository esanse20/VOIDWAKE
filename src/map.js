import {forks} from '../data/expedition.js'
import {balance} from '../data/world.js'
export function random(seed){
 let x=0x811c9dc5
 for(const c of String(seed)) x=Math.imul(x^c.charCodeAt(0),16777619)
 return ()=>{x=(x+0x6d2b79f5)|0;let z=Math.imul(x^(x>>>15),1|x);z^=z+Math.imul(z^(z>>>7),61|z);return ((z^(z>>>14))>>>0)/4294967296}
}
export const pick=(rand,list)=>list[Math.floor(rand()*list.length)]
export function classicGraph(seed,sector,difficulty=0){
 const rng=random([seed,sector,'map',difficulty])
 const cols=[]
 for(let i=0;i<balance.columns;i++){
  const combat=pick(rng,['battle','battle','station','rescue','battle','elite'])
  let row=i===0?['battle',sector?'elite':'station']:i===7?['boss']:i===6?['repair','mini','shop']:i===3?['shop','elite','repair']:i===2?['signal','station','battle']:i===5?['anomaly','rescue','elite']:[combat,pick(rng,['cache','ruin','signal','anomaly']),'mini']
  if(i===4)row=[combat,'battle',pick(rng,['rescue','mini','station'])]
  if(difficulty>=6&&(i===1||i===4))row[1]='elite'
  if(rng()<.5)row.reverse()
  cols.push(row.map((kind,j)=>{
   const task=({battle:i===0&&!sector?'clear':pick(rng,['clear','precision','survive','clear']),elite:'clear',mini:'hunt',boss:'boss',rescue:pick(rng,['defend','escort']),station:pick(rng,['destroy','escape','lasers','collect'])})[kind]
   return {id:i+'-'+j,kind,task,depth:i,lane:j,next:[],x:80+i*154,y:(j-(row.length-1)/2)*148+205+Math.round(rng()*30-15)}
  }))
 }
 for(let i=0;i<cols.length-1;i++)for(const n of cols[i])n.next=cols[i+1].filter(m=>Math.abs(m.y-n.y)<244||m.kind==='boss').map(m=>m.id)
 return cols
}

// Preserve the original topology for unfinished 4.0 saves. A v5 graph
// projects route decisions from a small immutable boarding snapshot, so a
// job which repairs a line cannot rewrite its own entrance after a reload.
const freshView={grid:0,spores:0,shelter:0,cells:1,keys:0,flags:[],protocols:[],arm:false}
export function lineView(r){
 const {grid,spores,shelter,cells,keys,flags,arm}=r.contour
 return {grid,spores,shelter,cells,keys,flags:[...flags],protocols:[...r.protocols],arm}
}
export function trialGate(sector,c){
 if(sector===1)return {id:'petals',open:c.spores>0||c.flags.includes('sample')||c.flags.includes('lens'),need:'Следы спор или пропуск из карантина'}
 if(sector===4)return {id:'horizon',open:c.grid>0||c.flags.some(v=>['seam','memory','petals'].includes(v)),need:'Сеть выше нуля, особый страж или настройка шва на развилке'}
}
const formations=['escort','pack','cross'],mutations=['prism','relay','drift']
const jobs=['grid','seal','evac','echoes']
export function graph(seed,sector,difficulty=0,c=freshView){
 const rows=classicGraph(seed,sector,difficulty)
 const rng=random([seed,sector,'river5',difficulty])
 const job=pick(rng,jobs),alt=pick(rng,jobs.filter(x=>x!==job))
 const set=(n,kind,task,reason)=>Object.assign(n,{kind,task},reason?{reason}:{})
 // Preserve first-room training and the original id scheme. Vary which
 // jobs flank the quieter rooms independently of the loot & combat RNG.
 const first=rows[0].find(n=>n.kind!=='battle')
 if(!sector)set(first,'station','grid')
 else if(rng()<.58)set(first,'station',job)
 const mid=rows[2].find(n=>n.kind==='station')
 if(rng()<.74||c.protocols.includes('shift'))set(mid,'station',alt)
 const switcher=rows[1].find(n=>n.kind==='mini')
 if(rng()<.51)set(switcher,'station',job)
 // Old high difficulty replaced the only possible ruins with an elite.
 // Each expedition now has a service yard and a supply stop, kept apart
 // from the ordinary signal, across all eleven levels.
 const offset=(Math.floor(random([seed,'yards'])()*5)+sector)%5
 if(difficulty>=6||offset===0||offset===2){
  const n=rows[1][1]
  set(n,offset===0?'ruin':offset===2?'cache':pick(rng,['elite','ruin','cache','anomaly']),undefined)
  if(n.kind==='elite')n.task='clear'
 }
 const lanes=['safe','bold','shortcut']
 if(rng()<.5)lanes.reverse()
 for(let j=0;j<3;j++){
  const n=rows[4][j],branch=lanes[j]
  const [label,kind,task]=forks[sector][branch]
  n.branch=branch;n.label=label
  set(n,kind,task)
  if(branch==='shortcut'){
   if(c.flags.includes('charted')||c.flags.includes('crew'))n.access='pass'
   else if(c.keys)n.access='keys'
   else if(c.cells>=2)n.access='cells'
   else n.closed='Нужны ключ, две ячейки или пропуск экипажа'
  }
 }
 for(const n of rows[3])n.next=rows[4].map(v=>v.id)
 // Earlier decisions can move a sickbay and change hot rooms. The shop
 // and the guardian remain reachable even if the emergency grid is empty.
 for(const n of rows[3]){
  if(n.kind==='repair'&&c.shelter<0)set(n,'station','evac','Убежище закрыто после потери команды')
  else if(n.kind==='elite'&&c.shelter>0)set(n,'cache',undefined,'Спасённая смена оставила запас')
  else if(n.kind==='elite'&&c.grid<0)set(n,'station','grid','Отключение сети вывело резервную линию на карту')
 }
 const f=rows[5].find(n=>n.kind==='rescue')
 if(c.spores>=2)set(f,'station','seal','Споры заняли шлюз')
 else if(c.grid>=1)set(f,'station','echoes','Питание вернулось на дальние антенны')
 else if(c.grid<0)set(f,'station','grid','Дежурный кабель обесточен')
 for(const n of rows[6]){
  if(n.kind==='mini'&&sector>=2&&!c.flags.includes('memory')){
   if(c.keys>0&&c.flags.includes('charted')){
    set(n,'boss','boss','Запечатанный архив откликнулся на найденный ключ')
    n.trial='echo';n.access='keys';n.label='Часовой'
   }else n.clue='Соберите два сигнала цепочки и оставьте один ключ для дуэли'
  }
 }
 const gate=trialGate(sector,c)
 if(gate&&c.arm&&gate.open)rows[7][0].trial=gate.id
 for(const n of rows.flat()){
  if(!['battle','mini','elite'].includes(n.kind)||(!sector&&n.depth===0))continue
  const p=random([seed,sector,n.id,'squad'])
  const hard=c.protocols.includes('hounds')&&(sector||n.depth>=2)&&n.task==='clear'
  const bloom=c.spores>=2&&!c.flags.includes('filter')&&n.depth!==4
  if(hard||bloom||n.branch==='bold'||p()<.32)n.formation=bloom?'pack':pick(p,formations)
  if(hard||n.kind==='elite'||n.kind==='mini'&&p()<.53)n.mutation=pick(p,mutations)
  if(hard)n.reason='Протокол нулевой дистанции'
  else if(bloom)n.reason='Цветение привлекло загонщиков'
 }
 // At least two options on every intermediate step. Both permanent
 // exits remain open if a conditional shortcut is inaccessible.
 for(let d=0;d<7;d++)for(const n of rows[d]){
  const next=rows[d+1]
  if(next.length===1)continue
  for(const a of next.filter(v=>!v.closed).sort((a,b)=>Math.abs(a.y-n.y)-Math.abs(b.y-n.y))){
   if(n.next.filter(id=>!next.find(v=>v.id===id).closed).length>=2)break
   if(!n.next.includes(a.id))n.next.push(a.id)
  }
  if(d===5)n.next=next.map(a=>a.id)
 }
 return rows
}
export function projected(r){
 if(!r.contour)return classicGraph(r.seed,r.sector,r.difficulty)
 const rows=graph(r.seed,r.sector,r.difficulty,r.contour.ticket||lineView(r))
 if(r.edition>=7){
  // Offer a breather to every lane before escalation and resupply at
  // the end. Connections only ever grow, so a saved path stays legal.
  for(const d of [1,2,4,5]){
   const rest=rows[d+1].filter(n=>['signal','shop','anomaly'].includes(n.kind)&&!n.closed)
   if(!rest.length)continue
   for(const n of rows[d])if(!rest.some(q=>n.next.includes(q.id))){
    n.next.push(rest.slice().sort((a,b)=>Math.abs(a.y-n.y)-Math.abs(b.y-n.y))[0].id)
   }
  }
  // An individual route can keep choosing fights. Vary the objective
  // if it would otherwise be a third consecutive identical skirmish.
  const path=r.contour.track.filter(v=>v.sector===r.sector&&v.depth<r.depth).slice(-2)
  if(rows[r.depth]&&path.length===2&&path[0].task&&path[0].task===path[1].task){
   for(const n of rows[r.depth])if(n.kind==='battle'&&n.task===path[0].task&&!n.branch&&!n.label){
    n.task=n.task==='clear'?(r.sector%2?'survive':'precision'):'clear'
   }
  }
 }
 // Past stops retain their actual type even when a later repair or
 // infection would have changed this position in a fresh projection.
 for(const visit of r.contour.track)if(visit.sector===r.sector&&visit.depth<r.depth){
  const n=rows[visit.depth]?.find(v=>v.id===visit.id)
  if(n){n.kind=visit.kind;n.task=visit.task||undefined;n.label=visit.label;delete n.closed}
 }
 return rows
}
