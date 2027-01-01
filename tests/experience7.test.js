import test from 'node:test'
import assert from 'node:assert/strict'
import {start,finish,enter,options} from '../src/run.js'
import {fresh,parse} from '../src/save.js'
import {encounter,tick} from '../src/sim.js'
import {observe} from '../src/discovery.js'
import {matches,history,report} from '../src/reports.js'
import {largeMap} from '../src/navigator.js'
import {flightHint} from '../src/flightHints.js'
import {doorBlock,nextDoor,other,doorInfo} from '../src/compartments.js'
import {rebind} from '../src/controls.js'
import {embark} from '../src/academy.js'
import {indexDiscoveries} from '../src/receipts7.js'
import {approachFight} from './firstContact7.js'
import {beasts} from '../data/beasts.js'
import {fragments} from '../data/transmissions.js'
import {roles} from '../data/gear.js'
function prepare(v=fresh(),seed='ВЕГА-1',actor=roles[0]){
 const r=v.run=start(seed,actor.id,actor.weapon)
 assert.ok(embark(v,r))
 enter(r,options(r).find(n=>n.kind==='battle').id)
 const s=encounter(r)
 s.tutorial=true
 return s
}
for(const actor of roles)test('Первый контакт по событию и переназначенные кнопки · '+actor.name,()=>{
 const s=prepare(fresh(),'ЮНГА',actor),a=fresh().settings
 rebind(a,'up','KeyG');rebind(a,'skill','KeyB');rebind(a,'res','KeyU');rebind(a,'dash','ShiftLeft')
 const message=()=>flightHint(s,a)
 for(let i=0;i<1800;i++)tick(s)
 assert.match(message(),/GASD/)
 assert.ok(!s.enemies.length)
 approachFight(s)
 assert.match(message(),/ЛКМ/)
 if(s.weapon.arc)assert.doesNotMatch(message(),/на ходу/)
 else{
  assert.match(message(),/на ходу/)
  assert.match(flightHint(s,{...a,auto:true}),/Автоприцел .*на ходу/)
 }
 s.t+=6;s.hits=1
 assert.match(message(),/\[B\]/)
 s.usedSkill=true;s.warns.push({})
 assert.match(message(),/Shift Left/)
 s.p.charge=100
 assert.match(message(),/\[U\]/)
 s.warns.push({},{})
 assert.equal(message(),'')
 s.warns.length=0
 a.tutorial=false
 assert.equal(message(),'')
 a.tutorial=true;s.tutorial=false
 assert.equal(message(),'')
})
test('Одна фраза до и после первого порога, без приглашения вернуться к закрывающейся двери',()=>{
 const s=prepare(),h=s.world.complex,a=fresh().settings
 let lines=new Set(),shown=new Set(),steps=0
 for(let n=0;n<380&&!s.enemies.length;n++){
  const to=h.current.ports.find(d=>!other(d,h.current).visited)
  if(!to)break
  tick(s,{x:(to.x-s.p.x)*.5,z:-1})
  if(!h.changes&&s.nearestLock){
   lines.add(flightHint(s,a))
   shown.add(doorInfo(s))
   steps++
  }
  if(h.changes===1&&!s.enemies.length&&s.nearestLock?.passages&&s.p.vz<-1&&s.p.z<s.nearestLock.z-.15){
   assert.equal(doorInfo(s),'')
   assert.match(flightHint(s,a),/открывается сама/)
   assert.ok(steps>=10)
   assert.equal(lines.size,1);assert.equal(shown.size,1)
   return
  }
 }
 assert.fail('Не удалось пройти первую дверь')
})
test('Цвет и подпись выхода учитывают фактическую блокировку. Не используется устаревший флаг спящего отсека',()=>{
 const s=prepare(),h=s.world.complex
 const dest=h.at(s.door)
 const gate=dest.ports[0],current=other(gate,dest)
 assert.equal(doorBlock(s,gate),'Отразите волны')
 Object.assign(s.p,current.tiles[0]);observe(s)
 s.world.tiles.forEach(t=>{if(!t.hidden)t.seen=true})
 assert.equal(nextDoor(s,s.door),undefined)
 assert.match(largeMap(s),/Отразите волны/)
 s.complete=true
 assert.equal(doorBlock(s,gate),'')
 assert.ok(nextDoor(s,s.door))
 assert.match(largeMap(s),/К шлюзу/)
})
test('Сканер не раскрывает имена и позиции объектов за закрытыми переборками',()=>{
 let hidden=0
 for(let k=0;k<50;k++){
  const s=prepare(fresh(),'ШТОРМ-'+k),w=s.world
  for(const t of w.tiles)if(!t.hidden)t.seen=true
  for(const q of w.sites)if(!w.complex.at(q).visited){q.name='НЕРАЗВЕДАНО';hidden++}
  const map=largeMap(s)
  assert.doesNotMatch(map,/НЕРАЗВЕДАНО/)
  for(const [j,t] of w.tiles.entries())if(t.hidden)assert.ok(!map.includes('data-pin="'+j+'"'))
 }
 assert.ok(hidden>100)
})
test('Итог включает только первые открытия кодекса и выдерживает перезапуск',()=>{
 const v=fresh(),s=prepare(v),r=s.run
 const before=beasts[0].id,now=beasts[1].id
 v.codex.push('f'+before)
 r.mods.push('rapid','focus');r.log.push([fragments[1][0],'прочитано']);r.seen.push(before,now)
 indexDiscoveries(v,r)
 const copy=parse(JSON.stringify(v))
 indexDiscoveries(copy,copy.run)
 assert.deepEqual(copy.run.fresh7,['echo.1','mrapid','mfocus','f'+now])
 const run=copy.run
 Object.assign(run,{stage:'death',source:'Фонарь',hp:0})
 run.stats.links.volley=4
 const d=finish(copy,run)
 assert.deepEqual(d.receipt7.pages,r.fresh7)
 const view=recTab=>report({v:copy,c:{recTab},result:d,page:'report'})
 assert.match(view('summary'),/Короткая очередь ×4/)
 for(const [count,display]of [[1,'1 / 2'],[2,'2 / 2'],[5,'5 · цель 2']]){
  const result={...d,contract:'bridge',progress:count,fulfilled:count>=2}
  for(const recTab of ['summary','path']){
   const html=report({v:copy,c:{recTab},result,page:'report'})
   assert.ok(html.includes('След смены')&&html.includes(display))
  }
 }
 assert.ok(view('profile').includes(beasts[1].name))
 assert.ok(!view('profile').includes(beasts[0].name))
 const file=JSON.stringify(copy)
 assert.deepEqual(parse(file),JSON.parse(file))
 for(const key of ['mfocus','fнет','<input>','echo.6']){
  const broken=JSON.parse(file);broken.history[0].receipt7.pages.push(key)
  assert.throws(()=>parse(JSON.stringify(broken)))
 }
 const b=prepare(copy,'СНОВА')
 Object.assign(b.run,{mods:['rapid','focus'],seen:[before,now]})
 indexDiscoveries(copy,b.run)
 assert.ok(!b.run.fresh7?.length)
})
test('Сочетание четырёх фильтров сохраняет исходные номера и различает нулевую сложность и все уровни',()=>{
 const v=fresh()
 const x=prepare(v)
 Object.assign(x.run,{stage:'death',source:'Фонарь',hp:0})
 const base=finish(v,x.run)
 const c={filter:'normal',logRole:'vanguard',logLevel:'0',logResult:'lost'}
 v.history=[{...base,win:true},{...base,difficulty:1},{...base,source:'Прервано вручную'},{...base,role:'cryo'},{...base,mode:'daily'},base]
 assert.deepEqual(v.history.map(d=>matches(d,c)),[false,false,false,false,false,true])
 assert.deepEqual([...history({v,c}).matchAll(/data-a="inspect:(\d+)"/g)].map(q=>q[1]),['5'])
 assert.ok(matches(v.history[2],{...c,logResult:'retired'}))
 assert.ok(matches(v.history[1],{...c,logLevel:''}))
 assert.match(history({v,c:{...c,logLevel:'8'}}),/Нет таких вылетов/)
})
