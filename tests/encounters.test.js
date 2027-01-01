import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encounter,tick} from '../src/sim.js'
import {makeEnemy,updateEnemy} from '../src/ai.js'
import {start} from '../src/run.js'
import {azimuth,stateOf} from '../src/intents.js'
import {bosses,beasts} from '../data/beasts.js'
const steps=(s,n)=>{for(let k=0;k<n;k++)tick(s)}
function arena(){
 const r=start('Перископ')
 r.node={id:'7-0',depth:7,task:'boss',kind:'boss'}
 const s=encounter(r)
 steps(s,65)
 return [s,s.p,s.enemies[0]]
}
test('Точный рывок через луч Смотрителя вскрывает реактор и возвращает 4% прочности',()=>{
 const [s,p,e]=arena()
 s.warn(e,{kind:'line',phase:1,x:e.x,z:e.z,a:0,width:1.55,r:20,delay:.045,dmg:30})
 tick(s,{z:-1,dash:true});steps(s,3)
 assert.equal(s.perfect,1);assert.equal(s.stats.counters,1)
 assert.equal(s.received,0)
 assert.ok(Math.abs(e.hp/e.max-.96)<1e-6&&e.weak>2)
 s.hurt(e,72,'line');assert.equal(s.stats.counters,1)
 assert.ok(s.stats.sources.overload>0)
})
test('Тиски оставляют проход между ударами, смена фазы отменяет старые лучи',()=>{
 const [s,p,e]=arena()
 e.phase=2;e.hp=e.max*.54;e.cd=0;e.cycle=0
 tick(s)
 assert.equal(e.action,'presses')
 const [a,b,c]=s.warns
 assert.equal(s.warns.length,3);assert.ok(b.time-a.time>=.57&&c.time===b.time)
 steps(s,56);assert.ok(s.received>0&&s.warns.length===2)
 const total=s.received
 steps(s,42);assert.equal(s.received,total)
 e.cd=0;e.cycle=0;e.recover=0
 tick(s);assert.equal(s.warns.length,3)
 e.hp=e.max*.31;tick(s);assert.equal(s.warns.length,0);assert.equal(e.phase,3)
})
test('Азимуты прицеливания и залпа совпадают у всех существ и стражей',()=>{
 const [s,p]=arena()
 let rounds=0
 for(const d of [...beasts,...bosses]){
  for(let phase=1;phase<=(d.boss?3:1);phase++){
   for(let cycle=0;cycle<(d.boss?d.patterns[phase-1].length:1);cycle++){
    const e=makeEnemy(d.id,p.x,p.z-1)
    Object.assign(e,{phase,age:1,hp:e.max*(phase===1?.96:phase===2?.56:.19),cycle,cd:0})
    s.enemies=[e];s.bullets=[];s.warns=[];s.spawns=[]
    updateEnemy(s,e,1/60)
    assert.equal(stateOf(e),'wind')
    const directions=e.salvo.flatMap(f=>Array.from({length:f.count},(_,i)=>azimuth(f,i)))
    for(let k=0;k<110&&e.wind;k++)updateEnemy(s,e,1/60)
    assert.equal(s.bullets.length,directions.length)
    for(const [i,v] of s.bullets.entries()){
     const a=directions[i]
     assert.ok(Math.abs(v.vx*Math.cos(a)-v.vz*Math.sin(a))<.0001)
     rounds++
    }
   }
  }
 }
 assert.ok(rounds>130)
})
test('Обломки стража и остановка времени не закрывают выход или награду',()=>{
 const [s,p,e]=arena()
 e.hp=1;tick(s,{skill:true})
 if(!s.complete){p.z=e.z+1.9;tick(s,{alt:true});steps(s,15)}
 assert.ok(s.climax&&s.complete&&s.p.victory)
 assert.equal(s.enemies.filter(e=>!e.death).length,0)
 p.x=s.door.x;p.z=s.door.z;steps(s,9);tick(s,{tapUse:true});steps(s,28)
 assert.equal(s.done,'reward')
})
test('Стрелки и контроллеры пространства не выбирают цель за колонной',()=>{
 for(const id of ['orb','mortar','scribe','leaper','maw','hive']){
  const [s,p]=arena()
  const e=makeEnemy(id,0,0);e.age=1;e.cd=0
  s.obstacles.push({x:0,z:1.46,r:.64})
  s.move=()=>{}
  s.enemies=[e]
  for(let i=0;i<150;i++)updateEnemy(s,e,1/60)
  assert.ok(!e.wind&&!s.warns.length&&!s.bullets.length)
 }
})
test('Контратака у четырёх последующих стражей · единое окно на все дробинки, блокировка повторов',()=>{
 for(let sector=1;sector<=4;sector++){
  const r=start('Ответ','vanguard','scatter')
  r.sector=sector;r.node={kind:'boss',id:'7-0',depth:7,task:'boss'}
  const s=encounter(r),p=s.p
  steps(s,65)
  const e=s.enemies[0];e.cd=99;e.speed=0
  tick(s,{z:-1,dash:true});s.hurt(e,22,'circle')
  assert.ok(e.crack>s.t)
  steps(s,15);tick(s,{aim:e,alt:true});steps(s,22)
  assert.equal(s.stats.ruptures,1)
  assert.ok(Math.abs(s.stats.sources.breach-e.max*.032)<1e-5)
  assert.equal(e.crack,0);assert.ok(e.weak>0&&e.reboot>s.t)
  p.dash=.12;p.evaded=false;s.hurt(e,21,'line')
  assert.equal(e.crack,0)
 }
})
