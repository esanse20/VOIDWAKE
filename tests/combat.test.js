import {start} from '../src/run.js'
import {darkCase} from './matterCases9.js'
import {isolated as isolateRoom,approach,allMarks} from './relocate.js'
import {modCase} from './rigCases.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {encounter,tick,inside} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
import {dist} from '../src/room.js'
import {by,modules,roles,weapons} from '../data/gear.js'
import {pilot} from './pilot.js'

const dt=1/60
function scene({role='vanguard',weapon=by(roles,role).weapon,mods=[],task='clear',depth=0,
  sector=0,difficulty=0,kind='battle',seed='duel',charge=0}={}){
  return encounter({seed,role,weapon,mods,sector,depth,difficulty,charge,rule:0,
    hp:by(roles,role).hp,node:{id:sector+'-'+depth,kind,task,depth}})
}
// Пустой исходный зал и неподвижные цели нужны только для замера отдельных эффектов.
function arena(opts={}){
  const s=scene({weapon:'rail',...opts})
  s.rand=()=>.79
  s.obstacles.length=s.spawns.length=0
  s.wave=s.waves
  // На кольцевой палубе центральный пролёт открыт в шахту.
  s.p.x=s.world?.ring?6:0
  s.p.z=3;isolateRoom(s)
  assert.ok(!s.blocked(s.p,s.p.r))
  return s
}
function target(s,d=2,x=s.p.x,hp=10000){
  const e=Object.assign(makeEnemy('hound',x,s.p.z-d),{hp,max:hp,stun:1e4,speed:0,cd:99})
  s.enemies.push(e)
  return e
}
function advance(s,n=1,input={}){for(let k=0;k<n;k++)tick(s,input,dt)}
const near=(x,v,tol=1e-6)=>assert.ok(Math.abs(x-v)<=tol+1e-10,`получено ${x}, ожидалось ${v} ± ${tol}`)
const loss=e=>e.max-e.hp
function fire(s,alt=false){
  tick(s,alt?{alt:true}:{fire:true})
  if(s.weapon.arc)advance(s,Math.ceil(.34*s.p.atkDur/dt))
}
function isolated(id,options){
  const s=arena({mods:[id],...options}),e=target(s)
  return [s,e,s.p]
}
function ray(id,{roll=.7,d=2,res=false,hp,weapon='rail',stun=1e4,energy}={}){
  const s=arena({mods:[id],weapon,charge:res?100:0}),e=target(s,d)
  e.stun=stun
  s.rand=()=>roll
  if(hp)s.p.hp=hp
  if(energy)s.p.energy=energy
  if(res)tick(s,{res:true})
  fire(s)
  return loss(e)
}
function evade(s,e){
  tick(s,{x:1,dash:true})
  s.hurt(e,9)
  advance(s,13)
  tick(s,{aim:e})
}

// Каждая проверка запускает эффект в бою. Новая запись в данных требует собственного теста.
const effects={
  edge:id=>near(ray(id),66*1.18),
  plate:(id,s,e,p)=>{near(p.shield,58);s.hurt(e,57);near(p.hp,s.max);near(p.shield,1)},
  wing:(id,s,e,p)=>{tick(s,{dash:true});near(p.dashCd,.72);advance(s,44);near(p.dashCd,0)},
  rapid:(id,s,e,p)=>{fire(s);near(p.attack,.67*.86);advance(s,35,{fire:true});assert.equal(s.shots,2)},
  claw:id=>{near(ray(id,{roll:.2}),66*1.7);near(ray(id,{roll:.22}),66)},
  fang:id=>{near(ray(id,{roll:.01}),66*2.35);near(ray(id),66)},
  sweep:id=>{
    near(ray('',{weapon:'blade',d:3.6}),0);near(ray(id,{weapon:'blade',d:3.6}),34)
    for(const weapon of ['rail','rifle']){
      const s=arena({weapon,mods:[id]}),e=target(s,2,.72)
      fire(s);advance(s,10);assert.ok(loss(e)>0)
    }
  },
  shatter:id=>{near(ray(id),66*1.36);near(ray(id,{stun:0}),66)},
  impact:(id,s,e)=>{e.stun=0;fire(s,true);near(e.stun,.85,dt);advance(s,52);near(e.stun,0)},
  lava:(id,s,e)=>{
    fire(s,true);assert.equal(s.zones[0].kind,'lava');near(s.zones[0].time,2,dt)
    assert.ok(loss(e)>132);advance(s,121);assert.equal(s.zones.length,0);assert.ok(loss(e)>164)
  },
  spark:(id,s)=>{s.rand=()=>0;const side=target(s,2,2);fire(s);near(loss(side),15)},
  relay:(id,s)=>{
    const row=[2,4,6].map(x=>target(s,2,x))
    s.direct=4;fire(s)
    for(const e of row)near(loss(e),15)
  },
  coil:(id,s)=>{
    const far=target(s,2,6)
    tick(s,{skill:true});near(loss(far),23*1.8)
  },
  frost:(id,s,e)=>{fire(s);near(e.slow,1.3,dt);advance(s,79);near(e.slow,0)},
  anchor:(id,s,e)=>{
    const side=target(s,2,3.8)
    s.direct=4;fire(s);assert.equal(s.zones[0].kind,'well')
    advance(s,15);assert.ok(dist(side,e)<2.7);assert.ok(loss(side)>0)
  },
  wake:(id,s,e)=>{tick(s,{dash:true});assert.ok(e.slow>0);advance(s,121);assert.equal(s.zones.length,0)},
  needle:(id,s,e)=>{tick(s,{dash:true});advance(s,20);near(loss(e),48)},
  phase:(id,s,e)=>{
    evade(s,e);fire(s);near(loss(e),132)
    advance(s,42);fire(s);near(loss(e),198)
  },
  flow:(id,s,e,p)=>{p.energy=1;tick(s,{dash:true});near(p.energy,17+13*dt);near(s.speed,6*1.08)},
  loop:(id,s,e,p)=>{tick(s,{skill:true});assert.ok(p.cd>0);evade(s,e);near(p.cd,0);near(p.dashCd,0)},
  battery:(id,s,e,p)=>{near(p.energy,135);p.energy=0;advance(s,60);near(p.energy,18)},
  saving:(id,s,e,p)=>{fire(s,true);near(p.energy,84);near(loss(e),132)},
  motor:(id,s,e,p)=>{tick(s,{skill:true});near(p.cd,6.2*.76);advance(s,283);near(p.cd,0)},
  convert:(id,s,e,p)=>{p.shield=0;e.z=-4;tick(s,{skill:true});near(p.shield,18+5.2*dt)},
  pulse:(id,s,e,p)=>{s.hurt(e,8);near(loss(e),40);near(p.shield,28)},
  guard:(id,s,e,p)=>{s.hurt(e,100);near(s.received,86);near(p.hp,s.max-50)},
  renew:(id,s,e,p)=>{
    s.hurt(e,20);near(p.wait,3)
    advance(s,179);near(p.shield,16);advance(s,61);near(p.shield,26.4,.18)
  },
  mirror:(id,s,e,p)=>{
    s.hurt(e,36);near(p.iframes,2.18)
    advance(s,129);s.hurt(e,2);near(p.hp,s.max)
    advance(s,3);s.hurt(e,2);near(p.hp,s.max-2)
  },
  blood:(id,s,e,p)=>{s.kills=3;e.hp=1;p.hp=10;fire(s);near(p.hp,15)},
  drone:(id,s,e)=>{advance(s,20);near(loss(e),13);assert.ok(s.drones[0].orbit)},
  nest:(id,s,e)=>{
    const other=target(s,2,3)
    s.kills=4;e.hp=1;fire(s);near(s.drones[0].time,9,dt)
    advance(s,20);near(loss(other),19)
  },
  link:(id,s,e)=>{e.z=-3;tick(s,{skill:true});near(s.drones[0].time,6,dt);advance(s,20);near(loss(e),13*1.45)},
  auto:(id,s,e,p)=>{p.charge=100;tick(s,{res:true});near(s.drones[0].time,10,dt);advance(s,20);near(loss(e),19)},
  scope:id=>{near(ray(id,{d:6}),66*1.32);near(ray(id,{roll:.12}),66*1.7);near(ray(id,{roll:.14}),66)},
  twin:(id,s)=>{s.shots=2;fire(s);assert.equal(s.bullets.length,2);near(s.bullets[0].vx,-s.bullets[1].vx)},
  bomb:(id,s,e)=>{
    const side=target(s,2,1.6)
    e.hp=1;fire(s);advance(s,8);near(loss(side),0)
    advance(s,3);near(loss(side),26)
  },
  fire:(id,s,e)=>{fire(s);near(loss(e),66*1.48);advance(s,42);fire(s);near(loss(e),66*2.48)},
  mine:(id,s,e)=>{tick(s,{x:1,dash:true});advance(s,34);near(loss(e),0);advance(s,2);near(loss(e),62)},
  spore:(id,s,e)=>{fire(s);assert.ok(e.poison>2.3);advance(s,150);near(loss(e),90,.2)},
  strain:(id,s,e)=>{s.rand=()=>.02;fire(s);advance(s,60);near(loss(e),66*1.7+20,.34)},
  capacitor:(id,s,e,p)=>{evade(s,e);near(p.charge,23*1.35)},
  halo:(id,s,e,p)=>{p.charge=100;tick(s,{res:true});near(p.res,10);advance(s,601);near(p.res,0)},
  prism:(id,s,e,p)=>{
    p.charge=100;tick(s,{res:true});near(loss(e),64)
    advance(s,47);near(loss(e),64);advance(s,2);near(loss(e),128)
  },
  surge:(id,s,e,p)=>{s.hurt(e,10);near(p.charge,0);advance(s,30);s.hurt(e,27);near(p.charge,15)},
  flame:(id,s,e,p)=>{near(ray(id,{res:true}),66*1.6);p.charge=100;tick(s,{res:true});s.hurt(e,10);near(s.received,12)},
  focus:(id,s,e,p)=>{near(ray(id),66*1.15);near(ray(id,{energy:85}),66);p.energy=0;e.hp=1;fire(s);near(p.energy,9+13*dt)},
  ruin:(id,s,e,p)=>{near(p.shield,21);fire(s);near(loss(e),66*1.36)},
  last:(id,s,e,p)=>{
    near(ray(id,{hp:44}),66*1.4);near(ray(id,{hp:45}),66)
    p.hp=44;advance(s,45,{x:1});near(p.vx,6*1.18)
  },
  void:(id,s,e,p)=>{tick(s,{skill:true});near(s.zones[0].time,3,dt);advance(s,48);assert.ok(dist(p,e)<2.5)},
  echo:(id,s,e)=>{s.direct=3;fire(s);advance(s,24);near(loss(e),66);advance(s,2);near(loss(e),132)}
}
for(const {id,name,five,nine} of modules)test('Артефакт · '+name,()=>nine?darkCase(id):five?modCase(id):effects[id](id,...isolated(id)))

for(const w of weapons)for(const alt of [false,true])test('Оружие · '+w.name+(alt?' · ПКМ':' · ЛКМ'),()=>{
  const s=arena({weapon:w.id}),{p}=s,e=target(s),side=target(s,-1.7),ahead=target(s,4)
  tick(s,alt?{alt:true}:{fire:true})
  near(p.atkDur,w.rate*(alt?1.58:1));near(p.energy,alt?76:100)
  assert.equal(s.shots,1)
  if(w.arc){
    const windup=Math.ceil(.34*p.atkDur/dt)
    advance(s,windup-1);near(loss(e),0)
    advance(s);near(loss(e),w.dmg*(alt?1.96:1));assert.equal(loss(side)>0,alt)
    if(w.id==='twins')near(p.z,alt?2:3)
    if(w.id==='hammer')assert.equal(loss(ahead)>0,alt)
    assert.equal(s.stop>0,alt)
  }else if(w.id==='rail'){
    near(loss(e),66*(alt?2:1));near(loss(ahead),loss(e));near(loss(side),0)
  }else{
    const shots={rifle:[1,5],arc:[1,3],gravity:[1,1],bio:[2,6],scatter:[7,1],plasma:[1,1],disc:[1,3]}
    assert.equal(s.bullets.length,shots[w.id][Number(alt)])
    advance(s,12)
    if(w.id==='rifle')near(loss(e),alt?85:17)
    if(w.id==='arc'){near(loss(e),alt?30*3*1.26:30);assert.ok(loss(ahead)>0)}
    if(w.id==='gravity'){
      assert.equal(s.zones[0].kind,'well')
      near(s.zones[0].r,alt?4.8:3.1)
      assert.ok(loss(e)>=w.dmg*(alt?2:1))
      assert.ok(ahead.z>-1)
    }
    if(w.id==='scatter'){assert.ok(loss(e)>=w.dmg*3);if(alt)assert.ok(loss(ahead)>0)}
    if(w.id==='plasma'){assert.equal(s.kit.used,alt?0:1);near(s.stats.sources.direct,w.dmg*(alt?2.1:1));assert.equal(!!e.burn,alt)}
    if(w.id==='disc'){if(alt)advance(s,14);assert.ok(loss(e)>0);if(!alt){advance(s,50);near(loss(e),2*w.dmg)}}
    if(w.id==='bio'){assert.ok(e.poison>2);assert.ok(loss(e)>=16*(alt?6:2))}
  }
  assert.equal(s.hits,1)
})
test('Серия из трёх атак усиливает удар и требует своевременного продолжения',()=>{
  const s=arena({weapon:'blade'}),e=target(s)
  for(const combo of [1,2,3]){
    fire(s);assert.equal(s.p.combo,combo)
    advance(s,17)
  }
  near(loss(e),34*(2+1.52));near(s.p.charge,10)
  advance(s,80);fire(s);assert.equal(s.p.combo,1)
})
test('Рывок отменяет замах. Одно точное уклонение за рывок даже при трёх попаданиях',()=>{
  const s=arena({weapon:'hammer'}),e=target(s)
  tick(s,{fire:true});advance(s,5)
  e.stun=0
  for(let i=0;i<3;i++)s.warn(e,{kind:'circle',x:0,z:s.p.z,r:4,dmg:72,delay:dt})
  tick(s,{dash:true,x:1});advance(s,13)
  assert.equal(s.perfect,1);near(s.p.charge,23);near(s.received,0)
  assert.ok(s.p.x>3.5&&s.p.x<3.8)
  advance(s,20);near(loss(e),0);assert.ok(!s.p.pending)
})
test('Меткость считает атаку один раз, даже с несколькими попаданиями и дополнительными иглами',()=>{
  for(const weapon of weapons){
    const s=arena({weapon:weapon.id,mods:['twin']}),e=target(s)
    for(let i=0;i<3;i++){
      e.z=1;tick(s,{fire:true});advance(s,60)
      assert.equal(s.hits,i+1,weapon.id);assert.equal(s.shots,i+1)
    }
  }
})
test('При промахах меткость округляется вниз и не учитывает попадания спутника',()=>{
  const s=arena({mods:['drone']})
  target(s)
  for(const x of [3,-3,0]){
    tick(s,{fire:true,aim:{x,z:1}});advance(s,45)
  }
  assert.equal(s.hits,1);assert.equal(s.shots,3)
  s.enemies.length=0;exit(s,'reward')
  assert.equal(s.accuracy,33)
})
test('Первичная атака доступна с пустой батареей, перезарядка идёт во время движения',()=>{
  const s=arena(),{p}=s
  target(s)
  p.energy=0;tick(s,{skill:true,alt:true})
  near(p.cd,0);assert.equal(s.shots,0)
  tick(s,{fire:true,skill:true,alt:true});assert.equal(p.heavy,false);assert.equal(s.shots,1)
  advance(s,118,{x:1});near(p.energy,26)
  tick(s,{alt:true});assert.equal(p.heavy,true);near(p.energy,2+13*dt)
  advance(s,600);near(p.energy,100)
})
test('Резонанс расходует полную шкалу и временно блокирует повторную зарядку',()=>{
  const s=arena({charge:99}),e=target(s)
  tick(s,{res:true,fire:true});near(s.p.res,0);near(s.p.charge,100)
  tick(s,{res:true});near(s.p.res,7);near(s.p.charge,0)
  advance(s,60);fire(s);near(s.p.charge,0)
  advance(s,361);fire(s);near(s.p.charge,3);assert.ok(loss(e)>0)
})
test('Метательное оружие не проходит сквозь препятствия. Стены ограничивают бег и рывок',()=>{
  const s=arena({weapon:'rifle'}),e=target(s,5)
  s.obstacles.push({x:0,z:1,r:.8})
  fire(s);advance(s,20);near(loss(e),0)
  tick(s,{dash:true});advance(s,60,{z:-1});near(s.p.z,1+.8+s.p.r)
  // Выбираем край без прохода в соседний коридор. Проверяем, что проём
  // действительно отсутствует, и сбрасываем инерцию предыдущего рывка.
  const z=s.world.tileAt(12,0)?6:0
  assert.ok(!s.world.tileAt(12,z))
  Object.assign(s.p,{x:2,z,vx:0,vz:0})
  advance(s,120,{x:1});near(s.p.x,s.w-s.p.r)
})
test('Нормализация диагонали сохраняет скорость. Персонаж смотрит на цель, пока бежит боком',()=>{
  const s=arena(),e=target(s,6)
  advance(s,30,{x:1,z:1,auto:true})
  near(Math.hypot(s.p.vx,s.p.vz),s.speed,1e-5)
  assert.ok(s.p.vx>0&&Math.sin(s.p.a)<0&&Math.cos(s.p.a)<0)
  assert.equal(s.aim,e)
})
test('Щит восстанавливается после паузы и блокирует повторные попадания на 0,48 с',()=>{
  const s=arena(),e=target(s)
  s.hurt(e,20);near(s.p.wait,4.8);near(s.p.shield,16)
  advance(s,28);s.hurt(e,20);near(s.p.shield,16)
  advance(s,259);near(s.p.shield,16);advance(s,61);near(s.p.shield,21.2,.09)
  s.hurt(e,35);near(s.p.shield,0);near(s.p.hp,114.2,.09)
})
test('Смерть сохраняет имя противника и останавливает бой после анимации',()=>{
  const s=arena(),e=target(s)
  s.hurt(e,300);near(s.p.hp,0);assert.equal(s.source,e.name)
  advance(s,72,{fire:true});assert.ok(!s.done);assert.equal(s.shots,0)
  advance(s,3);assert.equal(s.done,'death')
  const t=s.t;advance(s,10);near(s.t,t)
})
test('Защита, слабое место и уровень опасности изменяют урон',()=>{
  const s=arena({difficulty:5,sector:2}),e=target(s)
  e.protected=1;fire(s);near(loss(e),66*.55)
  advance(s,45);e.protected=0;e.weak=1;fire(s);near(loss(e),66*(.55+1.6))
  s.hurt(e,10);near(s.received,10*(1+.142*5+.122*2))
})
test('Каждая пятая победа оставляет подбираемый ресурс',()=>{
  const s=arena(),e=target(s,4,0,1)
  s.kills=4;s.p.shield=0;s.p.energy=0
  fire(s);assert.equal(s.drops.length,1);near(s.dealt,1)
  s.p.z=e.z;advance(s);assert.equal(s.drops.length,0)
  near(s.p.shield,10+5.2*dt*2);near(s.p.energy,13+13*dt*2)
})

const abilities={
  cryo:(s,p,e)=>{
    near(loss(e),73);assert.equal(s.zones[0].kind,'ice')
    tick(s,{res:true});tick(s,{dash:true,x:1});assert.equal(s.zones.filter(z=>z.kind==='ice').length,2)
  },
  marrow:(s,p,e)=>{
    near(loss(e),76);assert.equal(s.pack6.hunt,0)
    tick(s,{res:true,fire:true});advance(s,13);assert.ok(s.pack6.level>=1&&p.shield>4)
  },
  diver:(s,p,e)=>{
    near(loss(e),82);assert.ok(e.z<0)
    tick(s,{res:true});advance(s,36,{x:1});assert.equal(s.pack6.level,1)
  },
  beacon:(s,p,e)=>{
    near(loss(e),80);assert.equal(s.pack6.wires.length,0)
    tick(s,{res:true,fire:true});advance(s,16);assert.equal(s.pack6.level,1)
    advance(s,53);assert.ok(s.stats.sources.pulse>=24)
  },
  vanguard:(s,p,e)=>{
    near(loss(e),85);near(p.shield,8+5.2*dt)
    e.z=1;tick(s,{res:true});fire(s);assert.ok(s.echo)
    advance(s,12);near(loss(e),85+34*1.68)
  },
  sniper:(s,p,e)=>{
    near(loss(e),166)
    e.z=-4;tick(s,{res:true,fire:true});assert.equal(s.bullets.length,3)
    advance(s,24);near(loss(e),166+17*1.28)
  },
  titan:(s,p,e)=>{
    near(loss(e),110);near(p.iframes,2.6)
    s.hurt(e,20);near(s.received,0)
    tick(s,{res:true});near(loss(e),162)
    advance(s,158);s.hurt(e,20);near(s.received,16.8)
  },
  ghost:(s,p,e)=>{
    near(loss(e),152);near(p.z,-2);near(p.iframes,.54)
    tick(s,{res:true,dash:false});tick(s,{dash:true});near(p.dashCd,.26)
    assert.ok(s.crit>.2)
  },
  engineer:(s,p,e)=>{
    assert.equal(s.drones.length,2)
    assert.ok(s.drones[0].orbit);near(s.drones[1].time,11,dt)
    tick(s,{res:true});advance(s,15);near(loss(e),13+19+13);assert.equal(s.drones.length,3);near(s.drones[2].time,7-16/60);assert.ok(s.drones[0].cd<=.29)
    advance(s,365);tick(s,{skill:true});assert.equal(s.drones.length,4)
    advance(s,280);assert.equal(s.drones.length,2)
  },
  conduit:(s,p,e)=>{
    near(s.zones[0].z,0);near(loss(e),72+7)
    const side=target(s,2,2)
    tick(s,{res:true,fire:true});advance(s,10);assert.ok(loss(side)>=23)
    s.hurt(e,10);near(s.received,11.6)
  }
}
for(const {id,name,weapon} of roles)test('Класс · '+name,()=>{
  const s=arena({role:id,weapon,charge:100}),p=s.p,e=target(s)
  p.shield=0;tick(s,{skill:true});near(p.energy,72);near(p.cd,s.skillMax)
  abilities[id](s,p,e)
})

function exit(s,done){
  advance(s)
  assert.ok(s.complete||s.peaceful)
  Object.assign(s.p,s.complete?s.door:s.terminal)
  tick(s,{use:true});assert.ok(s.leaving>0)
  advance(s,20);assert.ok(!s.done)
  advance(s,3);assert.equal(s.done,done)
}
test('Проверка попадания учитывает края полосы, сектора, круга и полого кольца',()=>{
  const area={x:0,z:0,a:Math.PI/2,r:4,width:1,arc:Math.PI/2}
  const hit=(kind,x,z)=>inside({...area,kind},{x,z,r:.42})
  assert.ok(hit('line',3.3,.7));assert.ok(!hit('line',3,.8));assert.ok(!hit('line',-2,0))
  assert.ok(hit('cone',2,1.9));assert.ok(!hit('cone',2,2.7));assert.ok(!hit('cone',5,0))
  assert.ok(hit('ring',0,-4));assert.ok(!hit('ring',0,1));assert.ok(!hit('ring',0,-5))
  assert.ok(hit('circle',0,-4.2));assert.ok(!hit('circle',0,4.3))
})
test('Отметка атаки опасна только после задержки и гаснет при гибели источника',()=>{
  const s=arena(),e=target(s),dead=target(s,4)
  for(const src of [e,dead])s.warn(src,{kind:'circle',x:s.p.x,z:s.p.z,r:1,dmg:12,delay:.5})
  dead.death=.1;e.stun=0
  advance(s,29);assert.equal(s.warns.length,1);near(s.received,0)
  advance(s,2);assert.equal(s.warns.length,0);near(s.received,12)
})
test('Оглушение приостанавливает отсчёт. Смена фазы стража отменяет оставшиеся атаки',()=>{
  const s=arena(),e=target(s)
  const attack={kind:'circle',x:s.p.x,z:s.p.z,r:1,dmg:12,delay:.1,phase:1}
  s.warn(e,attack);advance(s,60);near(s.warns[0].time,.1);near(s.received,0)
  e.stun=0;advance(s,7);near(s.received,12)
  s.warn(e,attack);e.phase=2;advance(s);assert.equal(s.warns.length,0)
})
test('Генератор ограничивает число врагов и показывает точки появления до начала волны',()=>{
  const s=scene()
  approach(s);assert.equal(s.waves,3)
  assert.deepEqual(s.spawns.map(o=>o.type),['hound','orb','hound'])
  for(let i=0;i<30;i++)s.spawn('hound',0,0)
  assert.equal(s.spawns.length,10)
  advance(s,62);assert.equal(s.enemies.length,0)
  advance(s,2);assert.equal(s.enemies.length,10)
  s.spawn('orb',2,3);assert.equal(s.spawns.length,0)
})
test('Охота завершается после усиленной цели во второй волне. Из элитной комнаты сразу выходит лидер',()=>{
  const s=scene({kind:'mini',sector:1,depth:2})
  approach(s);assert.equal(s.waves,2);s.spawns.length=0
  advance(s);approach(s,allMarks(s).find(e=>e.hunt));assert.equal(s.wave,2);assert.ok(s.spawns.some(e=>e.hunt&&e.elite))
  advance(s,64);assert.ok(s.enemies.some(e=>e.hunt&&e.elite))
  assert.ok(allMarks(scene({kind:'elite'})).some(e=>e.elite))
})
for(const [sector,kind,count] of [[0,'circle',1],[1,'circle',1],[2,'circle',3],[3,'line',1],[4,'ring',2]]){
  test('Опасность сектора '+(sector+1)+' · предупреждение и урон с задержкой',()=>{
    const s=arena({sector,depth:2})
    target(s,5);s.hazard=0;advance(s)
    assert.equal(s.warns.length,count);assert.ok(s.warns.every(o=>o.kind===kind))
    const {delay}=s.warns[0]
    if(kind==='ring')s.p.x+=1.5
    advance(s,Math.floor(delay*60)-1);near(s.received,0)
    advance(s,3);assert.ok(s.received>0);assert.equal(s.warns.length,0)
    if(sector===1)assert.ok(s.p.slow>0)
  })
}
for(const task of ['collect','lasers']){
  test('Задание · '+task+' · сбор трёх ячеек, одиночная активация и провал по таймеру',()=>{
    const s=arena({task})
    target(s,4)
    for(const [j,o] of s.items.entries()){
      Object.assign(s.p,{x:o.x,z:o.z})
      tick(s,{use:true});assert.equal(s.steps,j+1);assert.ok(o.used)
      advance(s,35);assert.equal(s.steps,j+1)
    }
    near(s.p.charge,36);exit(s,'reward')
    const late=arena({task});late.t=late.limit;exit(late,'failed')
  })
}
for(const task of ['defend','escort']){
  test('Задание · '+task+' · сохранить или потерять цель',()=>{
    const s=arena({task}),{x,z}=s.target
    advance(s,90)
    assert.equal(dist(s.target,{x,z})>0,task==='escort')
    s.t=s.limit;exit(s,'reward')
    const q=arena({task})
    q.p.z=-4;q.target.hp=5
    const attacker=target(q);attacker.stun=0
    q.warn(attacker,{kind:'circle',x:q.target.x,z:q.target.z,r:.8,dmg:10,delay:dt})
    exit(q,'failed')
  })
}
test('Задание · выживание до истечения времени вызывает новые волны',()=>{
  const s=arena({task:'survive'})
  advance(s);assert.ok(s.spawns.length>0);assert.ok(!s.complete)
  s.t=s.limit;exit(s,'reward');assert.equal(s.spawns.length,0)
})
test('Задание · настоящий ключ открывает выход, пустая ячейка сохраняет задачу',()=>{
  const s=arena({task:'escape'})
  for(const idx of [(s.key+1)%3,s.key]){
    const {x,z}=s.items[idx]
    Object.assign(s.p,{x,z});tick(s,{use:true})
    assert.equal(!!s.complete,idx===s.key);advance(s,34)
  }
  assert.ok(s.items.every(o=>o.used));exit(s,'reward')
})
test('Задание · стрельба с автоприцелом уничтожает каждый генератор ровно один раз',()=>{
  const s=arena({task:'destroy'})
  for(const [j,o] of s.items.entries()){
    Object.assign(s.p,{x:o.x,z:o.z+2})
    tick(s,{auto:true,alt:true});advance(s,65)
    assert.ok(o.used);assert.equal(s.steps,j+1)
  }
  exit(s,'reward')
})
test('Терминал активируется вблизи, мирный зал запрещает стрельбу и урон',()=>{
  const s=scene({kind:'shop',task:null})
  tick(s,{fire:true,alt:true,skill:true,use:true});s.hurt({},999)
  assert.ok(!s.leaving);near(s.p.hp,s.max);near(s.shots,0);near(s.p.energy,100)
  exit(s,'terminal')
})
test('Тайник активируется отдельно от выхода и не срабатывает дважды',()=>{
  const s=arena();target(s)
  s.secret={x:0,z:3};tick(s,{use:true});assert.ok(s.found)
  advance(s,35);tick(s,{use:true});near(s.p.interact,0);assert.ok(!s.complete)
})
test('Гибель стража открывает дверь и гасит опасности, даже если его свита ещё жива',()=>{
  for(let sector=0;sector<5;sector++){
    const s=scene({sector,kind:'boss',task:'boss',weapon:'rail'})
    advance(s,65)
    const boss=s.enemies.find(e=>e.boss)
    assert.ok(boss);boss.hp=1;target(s,2,4)
    s.warn(boss,{kind:'circle',x:0,z:0,r:6,dmg:9,delay:1})
    tick(s,{aim:boss,fire:true})
    assert.ok(s.complete);assert.ok(s.p.victory)
    assert.equal(s.warns.length+s.spawns.length+s.bullets.length,0)
    exit(s,'reward')
  }
})
test('Контрольный бой по коду воспроизводим при одинаковых командах',()=>{
  function run(){
    const s=scene({seed:'repeatable',weapon:'blade'})
    for(let i=0;i<7200&&!s.done;i++)tick(s,pilot(s))
    assert.equal(s.done,'reward');assert.equal(s.wave,3)
    return [s.t,s.p.hp,s.p.shield,s.shots,s.hits,s.received,s.dealt,...s.seen]
  }
  assert.deepEqual(run(),run())
})
test('Совместимость всех 106 модулей при нагрузке в разных секторах',()=>{
  const mods=modules.map(m=>m.id)
  for(const [j,role] of roles.entries()){
    const r=start('ЗАЩИТА-'+j,role.id,role.weapon,5)
    Object.assign(r,{stage:'battle',mods,sector:j%5,depth:3,charge:100,node:{kind:'elite',task:'clear',depth:3,id:j%5+'-3'}})
    const s=encounter(r)
    assert.ok(s.rig.matter)
    for(let k=0;k<3600&&!s.done;k++){
      tick(s,pilot(s))
      const p=s.p
      assert.ok([p.x,p.z,p.hp,p.shield,p.energy,p.charge,s.dealt,s.received].every(Number.isFinite))
      assert.ok(p.hp>=0&&p.hp<=s.max&&p.shield>=0&&p.shield<=s.shieldMax)
      assert.ok(p.energy>=0&&p.energy<=s.energyMax&&p.charge>=0&&p.charge<=100)
      assert.ok(s.hits<=s.shots)
      assert.ok(s.bullets.length<=150&&s.effects.length<=80&&s.warns.length<=42)
      assert.ok(s.queue.length<=30&&s.zones.length<=12&&s.drones.length<=6)
    }
    assert.ok(s.dealt>0)
  }
})
test('Потайной архив • боковая дверь, отдельное помещение, добыча, обратный шлюз',()=>{
 const s=scene({kind:'repair',task:null,depth:3})
 s.secret={x:2,z:2};Object.assign(s.p,{x:2,z:2})
 tick(s,{use:true});assert.ok(s.vault&&s.found)
 const v=encounter({...s.run,inventory:['blade'],node:{kind:'vault',depth:0,id:'vault'}})
 assert.equal(v.layout,7);assert.equal(v.gift.id==='blade',false)
 Object.assign(v.p,{x:v.terminal.x,z:v.terminal.z});tick(v,{use:true})
 assert.ok(v.complete);assert.ok(v.items[0].used)
 Object.assign(v.p,{x:v.door.x,z:v.door.z});tick(v,{use:true});advance(v,30)
 assert.equal(v.done,'return')
})

test('Потайной архив • за пределами капсулы действие не пропускает получение добычи',()=>{
 const s=scene({kind:'repair',task:null,depth:3})
 const v=encounter({...s.run,inventory:['blade'],node:{kind:'vault',depth:0,id:'vault'}})
 Object.assign(v.p,{x:0,z:v.terminal.z+2.17})
 advance(v,36,{use:true})
 assert.ok(!v.leaving&&!v.done&&!v.complete&&!v.items[0].used)
 v.p.z=v.terminal.z+1.98
 tick(v,{use:true})
 assert.ok(v.complete&&v.items[0].used&&!v.leaving&&!v.done)
 assert.ok(v.notice.includes(v.gift.name))
 advance(v,40,{use:true})
 assert.ok(!v.done&&!v.leaving)
 Object.assign(v.p,{x:v.door.x,z:v.door.z})
 advance(v,30,{use:true})
 assert.equal(v.done,'return')
})


test('9.0 · Полюс достаёт боковую цель, оставляет спину открытой и даёт сразу уйти рывком',()=>{
 const s=arena({weapon:'blade'})
 s.run.edition=9
 const side=target(s,.6,s.p.x+2.9),rear=target(s,-1.7)
 fire(s)
 const arc=s.effects.find(x=>x.edge)
 near(arc.arc,s.weapon.arc);near(arc.r,s.weapon.range)
 near(loss(side),s.weapon.dmg);near(loss(rear),0)
 assert.ok(s.stop>0&&s.stop<=.017)
 tick(s,{dash:true,x:1})
 assert.ok(s.p.dashCd>0&&s.stop<=0)
 near(loss(side),s.weapon.dmg)
})
