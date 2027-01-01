import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,route,options,clinicOffers,infirmary,outcome,chooseEvent,maxHP} from '../src/run.js'
import {map,event} from '../src/routeUi.js'
import {events} from '../data/events.js'
import {modules} from '../data/gear.js'
import {room} from '../src/room.js'
import {missions,types} from '../data/world.js'

function preview(r,n){
 const {world,start:spawn}=room({...r,node:n})
 const html=map({r,c:{node:n.id,risk:true}})
 assert.ok(html.includes('data-a="enter"'))
 assert.doesNotMatch(html,/undefined|NaN|Infinity/)
 if(n.kind==='boss'){
   assert.equal(world,undefined)
   return
 }
 // The two pins now use the same height-aware orthographic projection as the deck.
 const pin=({x,z},fill)=>{
   const u=Math.round((x*.742-z*.619)*100)/100
   const v=Math.round((x*.351+z*.453-world.floor(x,z)*.92)*100)/100
   assert.ok(html.includes(`<g transform="translate(${u} ${v})" fill="${fill}"`))
 }
 pin(spawn,'#ff9944')
 pin(world.exit,'#fff')
 assert.equal((html.match(/<path fill="#073044"/g)||[]).length,world.tiles.filter(t=>!t.hidden).length)
 assert.ok(world.tileAt(spawn.x,spawn.z))
 return world
}
test('ЛАБ-2 · возврат из магазина сразу к обороне без входного дока',()=>{
 // A save with this seed from 4.0 keeps the old defence after the shop.
 // A 5.0 departure has a sector fork in the fifth column.
 const r=start('ЛАБ-2','sniper','rifle',0,{legacy:true})
 Object.assign(r,{depth:4,path:['0-0','1-1','2-0','3-0']})
 const n=options(r)[0]
 assert.equal(n.id,'4-0');assert.equal(n.task,'defend')
 assert.equal(preview(r,n).entry,undefined)
 assert.doesNotThrow(()=>map({r,c:{node:''}}))
})

test('Открывается карточка каждого доступного узла во всех секторах, включая старые схемы',t=>{
 const tasks=new Set(),kinds=new Set(),decks=new Set()
 let count=0
 for(let k=1;k<=64;k++)for(let sector=0;sector<5;sector++){
  const r=start('КАРТА-'+k,'vanguard','blade',k%11)
  Object.assign(r,{sector,classicDecks:k%4===0})
  const graph=route(r),paths=new Map(graph[0].map(n=>[n.id,[]]))
  for(const col of graph)for(const n of col){
   const path=paths.get(n.id)
   assert.ok(path)
   Object.assign(r,{path,depth:n.depth})
   const w=preview(r,n)
   if(w)decks.add(w.id)
   if(n.task)tasks.add(n.task)
   kinds.add(n.kind);count++
   for(const to of n.next)paths.set(to,[...path,n.id])
  }
 }
 for(const task of Object.keys(missions))assert.ok(tasks.has(task),task)
 for(const kind of Object.keys(types))if(kind!=='vault')assert.ok(kinds.has(kind),kind)
 assert.equal(decks.size,12)
 t.diagnostic(`${count} previews, ${tasks.size} goals, ${kinds.size} room types, ${decks.size} plans`)
})

test('Лазарет · честная выплата целого комплекта, фактическое лечение и один выбор',()=>{
 for(const rule of [0,4])for(const missing of [0,11,101])for(const i of [0,1]){
  const r=start('КОМПЛЕКТ')
  r.rule=rule;r.hp-=missing
  Object.assign(r,{stage:'repair',visited:true,node:{kind:'repair',id:'3-0'}})
  const html=event({r})
  const [name,z]=clinicOffers(r)[i]
  const o=outcome(r,z)
  assert.ok(html.includes(name))
  const before=structuredClone(r)
  if(i)assert.deepEqual([o.credits,o.parts,o.hp],[30,4,0])
  else if(!missing){
   assert.equal(o.credits,rule===4?102:85)
   assert.ok(html.includes('+'+o.credits+' кр.'))
  }else assert.equal(o.hp,Math.min(missing,72))
  assert.ok(infirmary(r,i))
  assert.equal(r.hp,Math.min(maxHP(r),before.hp+o.hp))
  assert.equal(r.credits,before.credits+o.credits);assert.equal(r.parts,before.parts+o.parts)
  assert.equal(infirmary(r,!i),false)
 }
})
test('Станок объясняет замену последнего модуля и отличает резерв от костюма',()=>{
 const e=events.find(q=>q.name==='Оловянный мастер')
 for(const n of [0,12,13]){
  const r=start('СТАНОК')
  r.mods=modules.slice(0,Math.min(n,12)).map(m=>m.id)
  r.cargo=modules.slice(12,n).map(m=>m.id)
  Object.assign(r,{node:{id:'3-0',kind:e.kind},stage:'event',event:e.id,find:modules[22].id})
  const html=event({r})
  assert.equal(html.includes('В резерв · '),n>12)
  assert.equal(html.includes('Отдать «'),n>0)
  assert.ok(chooseEvent(r,0))
  assert.equal(r.cargo.includes(r.find),n>12)
  assert.equal(r.mods.includes(r.find),n<=12)
 }
})
