import test from 'node:test'
import assert from 'node:assert/strict'
import {chartLeg,lights,guidance} from '../src/navigator.js'
import {walking} from '../src/walking.js'
import {adjacent} from '../src/world.js'
import {partition,localize,tickDoors} from '../src/compartments.js'
import {start} from '../src/run.js'
import {encounter} from '../src/sim.js'
function layout(coords,obstacles=[],walls=false){
 const tiles=coords.map(([i,j,y=0,style='hall',hidden=false])=>({x:i*6,z:j*6,i,j,y,gx:0,gz:0,style,key:i+','+j,hidden,seen:!hidden,visited:!hidden}))
 const tileAt=(x,z)=>tiles.find(o=>o.i===Math.floor(x/6+.5)&&o.j===Math.floor(z/6+.5))
 const world={tiles,adjacent,size:6,tileAt,sites:[],floor:(x,z)=>tileAt(x,z)?.y||0,mirror:1,id:0}
 const s={world,obstacles,p:{x:0,z:0,r:.42},t:0,items:[],drones:[],spawns:[],enemies:[],task:'clear',run:{node:{kind:'battle'},sector:0,seed:'a',edition:8},sound(){}}
 if(walls){const h=partition(world,s.run);h.hero=s.p;localize(s)}
 return Object.assign(s,walking(world,obstacles))
}
function check(s,to,pin=false){
 const nav=chartLeg(s,to,pin)
 assert.ok(nav.path.length,nav.label)
 let a=s.p
 for(const q of nav.path){
  assert.ok(s.lineOfSight(a,q,s.p.r))
  for(let n=0;n<=40;n++)assert.ok(!s.blocked({x:a.x+(q.x-a.x)*n/40,z:a.z+(q.z-a.z)*n/40},s.p.r))
  a=q
 }
 for(const q of lights(s,nav))assert.ok(!s.blocked(q,s.p.r))
 return nav
}
const east={x:12,z:0}
test('Путь по прямой',()=>assert.equal(check(layout([[0,0],[1,0],[2,0]]),east).path.length,1))
test('Поворот внутри Г-образного коридора',()=>assert.ok(check(layout([[0,0],[1,0],[1,1]]),{x:6,z:6}).path.length>1))
test('Обход колонны с учётом радиуса',()=>assert.ok(check(layout([[0,0],[1,0],[2,0]],[{x:6,z:.4,r:1.75}]),east).path.length>1))
test('Выход перекрыт, проход сбоку остаётся доступен',()=>{
 const s=layout([[0,0],[1,0,0,'room'],[0,1,0,'room']],[],true)
 const h=s.world.complex
 h.at({x:0,z:6}).k='out'
 assert.equal(chartLeg(s,{x:0,z:6}).path.length,0)
 assert.equal(check(s,{x:6,z:0}).gate.x,3)
})
test('Маршрут A → B → C останавливается у первой двери, затем находит вторую',()=>{
 const s=layout([[0,0],[1,0,0,'room'],[2,0]],[],true)
 assert.equal(check(s,east).gate.x,3)
 s.p.x=4;localize(s)
 assert.equal(check(s,east).gate.x,9)
})
test('Этаж с обнаруженным лифтом',()=>{
 const s=layout([[0,0],[2,0,3]],[],true)
 s.world.complex.at(east).visited=true
 const lift={x:1.7,z:0,kind:'lift',to:east}
 s.world.sites.push(lift)
 assert.equal(check(s,east,true).lift,lift)
})
test('Метка на ранее найденном приборе ведёт к доступной стороне',()=>{
 const s=layout([[0,0],[1,0],[2,0]],[{...east,r:.62,fixture:true}])
 const q=check(s,east,true).path.at(-1)
 assert.ok(Math.hypot(q.x-12,q.z)<1.8)
})
test('Закрытый шлюз не предлагается, изменение задачи сразу обновляет путь',()=>{
 const s=layout([[0,0],[1,0,0,'room']],[],true)
 s.items=[{x:6,z:0}];s.door=s.items[0];s.world.complex.at(s.door).k='out'
 assert.match(guidance(s).label,/закрыт/)
 s.complete=true
 assert.equal(guidance(s).gate.x,3)
})
test('Нет пути между ярусами',()=>assert.equal(chartLeg(layout([[0,0],[2,0,3]],[],true),east,true).path.length,0))
test('Скрытая комната исключена до обнаружения',()=>assert.equal(chartLeg(layout([[0,0],[1,0,0,'secret',true]],[],true),{x:6,z:0},true).path.length,0))
test('До двери через настоящие шлюзы во всех секторах',()=>{
 for(let i=0;i<100;i++){
  const r=start('ШЛЮЗ-'+i,'sniper','rifle')
  Object.assign(r,{sector:i%5,depth:3,node:{kind:'battle',task:'clear',depth:3,id:'3-2'}})
  const s=encounter(r);s.complete=true
  let steps=0
  for(;steps<1500&&Math.hypot(s.p.x-s.door.x,s.p.z-s.door.z)>1.55;steps++){
   const nav=guidance(s),q=nav.path[0]
   assert.ok(q,JSON.stringify([i,s.p.x,s.p.z,nav.label]))
   tickDoors(s,1/60)
   const to=nav.gate&&nav.path.length===1&&Math.hypot(q.x-s.p.x,q.z-s.p.z)<.28?nav.gate:q
   const a=Math.atan2(to.x-s.p.x,to.z-s.p.z)
   s.move(s.p,Math.sin(a)*.1,Math.cos(a)*.1);s.t+=1/60;localize(s)
   for(const dot of lights(s))assert.ok(!s.blocked(dot,.42))
  }
  assert.ok(steps<1500,[i,s.p.x,s.p.z])
 }
})
test('Возврат к сканеру после боя с обновлением курса каждые 4 такта без колебаний у порога',async()=>{
 const {tick}=await import('../src/sim.js'),{steeringPoint}=await import('../src/navigator.js')
 const {deliberate}=await import('./choices.js'),{holdPosition}=await import('./threshold7.js')
 const r=start('ВЕГА-1','vanguard','blade',0,{})
 Object.assign(r,{stage:'battle',sector:0,depth:3,node:{kind:'battle',id:'0-0',depth:0,task:'clear'}})
 const s=encounter(r),p=s.p,goal=s.world.scan
 for(let i=0;i<9800&&!s.complete&&!s.done;i++)tick(s,holdPosition(s,deliberate(s)))
 assert.ok(s.complete)
 const dist=()=>Math.hypot(p.x-goal.x,p.z-goal.z)
 assert.ok(dist()>10)
 let to
 for(let i=0;i<2900&&dist()>1.45;i++){
  if(i%4===0)to=steeringPoint(s,chartLeg(s,goal,true))
  assert.ok(to,JSON.stringify([i,dist(),s.world.complex.current.k]))
  tick(s,s.toward(p,to))
 }
 assert.ok(dist()<1.6,[dist(),p.x,p.z])
})
