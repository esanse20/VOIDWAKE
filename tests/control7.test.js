import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fixed,step,shot,skill,dash} from './rigCases.js'
import {makeEnemy} from '../src/ai.js'
import {tick} from '../src/sim.js'
import {fanAdvice} from '../src/combatHud.js'
import {roles,weapons} from '../data/gear.js'
import {archivedDrive} from './archivedDrive.js'
import {drive,readyText} from '../src/handling.js'
import {flinchAt,kickAt,contact,matter,recoil} from '../src/contact.js'
import {displayPilot} from '../src/pilot6.js'
import {localSound,voiceLimit} from '../src/audio.js'

for(const role of roles)test('Первый шаг, разворот и остановка · '+role.name,()=>{
 const [s,p]=fixed([],role.id,'',role.weapon)
 const old={p:{x:0,z:0,vx:0,vz:0},move(p,x,z){p.x+=x;p.z+=z}}
 const start=archivedDrive(old,1,0,s.speed,1/60)
 tick(s,{x:1,aim:{x:0,z:-5},tapFire:true})
 assert.ok(p.x>start*1.35&&p.x<s.speed/60)
 assert.ok(Math.abs(Math.cos(p.a)+1)<.01)
 assert.equal(s.shots,1)
 step(s,35,{x:1})
 tick(s,{x:-1})
 assert.ok(p.vx<0)
 step(s,9)
 assert.equal(p.vx,0)
})
test('Касание стены обнуляет только нормаль, сохраняет скольжение',()=>{
 const p={x:0,z:0,vx:0,vz:0},s={p,move(p,x,z){p.x+=Math.min(0,x);p.z+=z}}
 for(let i=0;i<30;i++)drive(s,.6,.8,6,1/60)
 assert.equal(p.vx,0);assert.ok(p.z>2);assert.ok(p.vz>4.7)
 drive(s,-1,0,6,1/60)
 assert.ok(p.x<0)
})
test('Смотритель · живой ввод на границе залпа, 9 зарядов в обеих финальных фазах',()=>{
 for(const dark9 of [false,true])
 for(const counter of [false,true]){
  const [s,p]=fixed(),e=makeEnemy('sentinel',0,1.22)
  s.dark9=dark9
  Object.assign(e,{phase:3,hp:e.max*.29,age:1,cd:0,a:0,cycle:dark9?5:4})
  s.enemies=[e]
  tick(s,{})
  assert.equal(e.action,'gun')
  assert.equal(e.salvo[0].count,9)
  assert.match(fanAdvice(p,e),/Рывок за спину/)
  assert.ok(e.wind>.87)
  step(s,54)
  tick(s,counter?{dash:true,z:-1,tapFire:true,aim:e}:{})
  step(s,27,{aim:e})
  if(counter){
   assert.equal(s.received,0);assert.equal(s.perfect,1);assert.ok(p.z<e.z)
   assert.equal(s.shots,1);assert.ok(s.dealt>0)
  }else assert.ok(s.received>0)
 }
})
test('Упреждённый рывок переносит Q, резонанс и один клик через посадку',()=>{
 for(const wait of [0,.013,.056,.104]){
  const [s,p,e]=fixed()
  p.dashCd=wait;p.attack=.2;p.atkDur=.37;p.charge=100
  tick(s,{dash:true,x:1,skill:true,res:true,tapFire:true})
  step(s,7)
  assert.ok(p.dash>0)
  assert.equal(readyText(s,'skill')[1],'queued')
  step(s,38,{aim:e})
  assert.equal(s.shots,1)
  assert.ok(s.usedSkill&&p.cd>0&&p.res>0)
  assert.equal(s.stats.resonances,1)
 }
})
test('Смена команды и отмена замаха, просроченный клик не залипает',()=>{
 const [s,p,e]=fixed([],undefined,'','hammer')
 tick(s,{tapAlt:true,aim:e})
 assert.ok(p.pending);dash(s);assert.ok(!p.pending)
 tick(s,{tapAlt:true});tick(s,{tapFire:true})
 step(s,14,{aim:e})
 assert.equal(s.shots,2);assert.equal(p.heavy,false)
 tick(s,{tapFire:true});step(s,57)
 assert.equal(s.shots,2)
 p.energy=3
 assert.match(readyText(s,'skill')[0],/25 эн/)
})
test('Выстрел при остановке кадра и короткий клик у конца анимации',()=>{
 const [s,p,e]=fixed()
 p.attack=.104;p.atkDur=.67;s.stop=.04
 tick(s,{tapFire:true,aim:e})
 step(s,13,{aim:e})
 assert.equal(s.shots,1)
 assert.equal(s.hits,1)
 step(s,63,{aim:e});assert.equal(s.shots,1)
})
for(const id of ['plasma','scatter','rifle'])test('Точный сброс с расходом одного усиления · '+id,()=>{
 const [s,p,e]=fixed([],undefined,'',id,3.8)
 const k=s.kit
 k.used=s.weapon.cell-1
 tick(s,{reload:true})
 assert.ok(k.loading>0)
 step(s,Math.floor(s.weapon.reload*30))
 tick(s,{reload:true})
 assert.ok(k.boost);assert.equal(k.used,0)
 shot(s,id==='plasma')
 assert.equal(k.boost,false);assert.equal(s.stats.quick,1)
 if(id==='plasma')assert.equal(p.heat,.6)
 if(id==='scatter')assert.ok(p.packed&&s.bullets.length===7)
 if(id==='rifle')assert.ok(p.piercingLoad)
 shot(s)
 assert.ok(!k.boost&&!k.reserve&&!p.packed&&!p.piercingLoad)
 if(id==='plasma')assert.equal(p.heat,0)
})
for(const w of weapons)test('Момент контакта и отдачи · '+w.name,()=>{
 const [s,p,e]=fixed([],undefined,'',w.id,1.5)
 tick(s,{tapFire:true,aim:e})
 if(w.arc){assert.equal(s.dealt,0);assert.ok(!s.kick7)}
 else assert.ok(s.kick7&&kickAt(s)>0)
 for(let i=0;i<35&&!s.dealt;i++)tick(s,{aim:e})
 assert.ok(s.dealt>0&&e.struck)
 assert.equal(e.struck.at,s.t)
 if(w.arc)assert.equal(s.kick7.t,s.t)
 assert.ok(flinchAt(e,s.t+.046)>.1)
 assert.equal(flinchAt(e,s.t+.29),0)
 assert.equal(recoil[w.id].duration,s.kick7.duration)
})
test('Направление попадания, материал и объединение дроби',()=>{
 const [s,p,e]=fixed()
 for(const [type,tag] of [['hound','fiber'],['hive','spore'],['sentinel','metal'],['shell','plate']]){
  assert.equal(matter({type},s.t),tag)
  assert.equal(matter({type,frozen:2},s.t),'ice')
 }
 for(let i=0;i<7;i++)contact(s,e,true,i===3,false,4,{vx:1,vz:0})
 assert.equal(s.calls.filter(t=>t==='hit').length,1)
 assert.equal(e.struck.a,Math.PI/2)
 assert.equal(s.effects.at(-1).material,'fiber')
})
test('Отдаление, панорама и резерв звука для угроз',()=>{
 const c={x:0,z:0}
 const a=localSound({x:-2,z:0},c),b=localSound({x:10,z:0},c)
 assert.ok(a.pan<0&&b.pan>0&&a.gain>b.gain)
 assert.equal(localSound(null,c),undefined)
 assert.ok(voiceLimit('step')<voiceLimit('rifle')&&voiceLimit('rifle')<voiceLimit('warn'))
})
test('Водолаз набирает напор рывком только за фактический путь',()=>{
 const [s,p]=fixed([],'diver')
 dash(s);step(s,15)
 assert.ok(Math.abs(s.pack6.step-p.x*.68)<1e-8)
 assert.ok(s.pack6.step>2)
 const value=s.pack6.step
 s.move=()=>{};p.dashCd=0;dash(s);step(s,15)
 assert.equal(s.pack6.step,value)
})
test('Биоморф один раз сохраняет почку после точного ухода',()=>{
 const [s,p,e]=fixed([],'marrow')
 s.pack6.level=5;dash(s);s.hurt(e,4,'line')
 assert.ok(s.pack6.graft>s.t)
 step(s,18);p.shield=0;s.hurt(e,6,'line')
 assert.equal(s.pack6.level,4)
 step(s,36);s.hurt(e,4,'line')
 assert.equal(s.pack6.level,2)
})
test('Лёд возвращает время один раз за наст и показывает счётчик',()=>{
 const [s,p,e]=fixed([],'cryo')
 skill(s);shot(s)
 assert.match(displayPilot(s),/1\/3/)
 const start=p.cd
 shot(s);shot(s)
 assert.ok(Math.abs(start-p.cd-.65-2/60)<1e-6)
 const cd=p.cd
 shot(s);shot(s);shot(s)
 assert.ok(Math.abs(cd-p.cd-3/60)<1e-6)
})
test('Связист · возврат только за три спуска на одном канале',()=>{
 for(const style of ['','solo','repeater']){
  const [s,p,e]=fixed([],'beacon',style)
  shot(s);shot(s);shot(s)
  if(style!=='solo')assert.match(displayPilot(s),/Возврат/)
  skill(s)
  const before=s.dealt
  step(s,28)
  assert.equal(s.dealt-before,style==='solo'?0:style==='repeater'?44:23)
 }
})

import {doctrine,deployment} from '../data/fieldcraft.js'
import {modules,by} from '../data/gear.js'
import {linked} from '../data/circuits.js'
import {bullet} from './rigCases.js'
test('Варианты в сборке используют действующие совместимые связи',()=>{
 for(const r of roles)assert.equal(deployment[r.id].length,2)
 for(const w of weapons){
  const paths=doctrine[w.id].paths
  assert.ok(paths.length>=2&&paths.length<=3)
  assert.equal(new Set(paths.map(q=>q.link)).size,paths.length)
  for(const path of paths){
   assert.ok(path.ids.every(id=>by(modules,id)))
   const matches=(mods=path.ids,weapon=w.id)=>linked({mods,weapon,role:'vanguard',edition:7}).some(c=>c.id===path.link)
   assert.ok(matches())
   if(!matches(path.ids,'')){
    // Some combinations require the gun and just one of the proposed modules.
    const main=path.ids.filter(id=>matches([id]))
    assert.equal(main.length,1)
    assert.ok(path.move.includes(w.name)&&path.move.includes(by(modules,main[0]).name))
   }
  }
 }
})
test('Наковальня · Линия обороны на сломанном щите возвращает только видимые пули',()=>{
 const [s,p,e]=fixed(['pulse','mirror'],'titan','','hammer')
 const near=bullet(s,p),far=bullet(s,p,6)
 p.shield=4;s.hurt(e,10,'bullet')
 assert.equal(s.stats.links.guard,1);assert.equal(s.stats.reflected,1)
 assert.equal(near.friend,true);assert.ok(!far.friend)
 tick(s,{tapAlt:true,aim:e});step(s,28,{aim:e})
 assert.ok(p.iframes>1&&s.dealt>0)
})
test('Гром · В долг срабатывает на ударе ПКМ при дефиците, не при полном щите',()=>{
 for(const dry of [true,false]){
  const [s,p,e]=fixed(['hot','dry'],'diver','','scatter')
  p.energy=s.altCost+16
  if(dry){p.shield=0;p.wait=2}
  const before=p.energy
  tick(s,{tapAlt:true,aim:e});step(s,12,{aim:e})
  assert.equal(s.stats.links.arrears||0,dry?1:0)
  assert.ok(s.dealt>0&&p.energy<before)
  assert.equal(p.shield,dry?10:s.shieldMax)
 }
})

import {pressCode} from '../src/controls.js'
test('До следующего кадра сохраняется последняя кнопка атаки, в том числе переназначенная',()=>{
 const keys={fire:'KeyP',alt:'KeyG'}
 for(const order of [['M0','M2'],['M2','M0'],['KeyG','M0'],['M2','KeyP'],['KeyP','KeyG'],['M0','KeyG']]){
  const queue=new Set(['Space'])
  for(const key of order)assert.ok(pressCode(keys,queue,key))
  assert.deepEqual([...queue],['Space',order.at(-1)])
  assert.equal(pressCode(keys,queue,'KeyQ'),false)
  assert.ok(queue.has('KeyQ')&&queue.has(order.at(-1)))
 }
})
test('Щелчок в конце анимации и при остановке времени запоминает точку, удержание следует за указателем',()=>{
 for(const stop of [0,.04])for(const held of [false,true])for(const alt of [false,true]){
  const [s,p,e]=fixed()
  p.attack=.11;p.atkDur=.7;s.stop=stop
  const mark={x:e.x,z:e.z},cmd=alt?{alt:true,tapAlt:true}:{fire:true,tapFire:true}
  tick(s,{...cmd,pointerTap:true,aim:mark})
  assert.equal(s.shots,0)
  mark.x=4;mark.z=3
  for(let n=0;n<12&&!s.shots;n++)tick(s,{fire:held&&!alt,alt:held&&alt,aim:mark})
  assert.equal(s.shots,1)
  assert.equal(p.heavy,alt)
  assert.equal(s.hits,held?0:1)
  assert.equal(s.buffer.point,undefined)
 }
})
test('Новая команда или истечение окна удаляет прежнюю точку. Повторный выстрел не срабатывает сам',()=>{
 const [s,p,e]=fixed()
 p.attack=.11;p.atkDur=.7
 tick(s,{tapAlt:true,pointerTap:true,aim:e})
 tick(s,{tapFire:true,pointerTap:true,aim:{x:4,z:3}})
 while(!s.shots&&s.t<.3)tick(s,{aim:e})
 assert.equal(s.shots,1);assert.equal(s.hits,0);assert.equal(p.heavy,false)
 tick(s,{tapFire:true,pointerTap:true,aim:e})
 step(s,61,{aim:e})
 assert.equal(s.shots,1)
 assert.equal(s.buffer.point,undefined)
})
