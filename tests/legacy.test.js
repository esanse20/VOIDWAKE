import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {key,legacy,parse,read,write} from '../src/save.js'
import {start,chooseEvent,options,take,infirmary,advance} from '../src/run.js'
import {room} from '../src/room.js'
import {encounter,tick} from '../src/sim.js'
import {map,event,reward,trade} from '../src/routeUi.js'
import {core} from '../src/archives.js'
import {reloadCode} from '../src/controls.js'
const snapshots=JSON.parse(readFileSync(new URL('./fixtures/routes-2.1.json',import.meta.url)))
const copy=value=>JSON.parse(JSON.stringify(value))
test('Переход с 2.1 · 64 контрольные точки, восемь состояний и двадцать прежних событий',()=>{
 assert.equal(snapshots.length,64)
 const stages=new Set(),events=new Set()
 for(const {profile,id} of snapshots){
  const raw=JSON.stringify(profile),store=new Map([[key,raw]])
  const h={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  const {save:v,warning}=read(h),r=v.run
  assert.equal(warning,undefined,id);assert.equal(r.classicDecks,true,id)
  assert.equal(v.settings.keys.skill,'KeyX')
  assert.notEqual(reloadCode(v.settings),'KeyX')
  // Canonical route nodes can have task: undefined for peaceful rooms.
  // Compare their persisted fields after JSON encoding, as 2.1 wrote them.
  const stored=copy(r)
  for(const name of ['seed','sector','path','difficulty','node','stage','depth','offers','event','find','goods','mods','credits','hp','log','visited','charge'])
   assert.deepEqual(stored[name],profile.run[name],id+' '+name)
  assert.equal(store.size,1)
  write(h,v);write(h,v)
  assert.equal(h.getItem(legacy),raw)
  assert.deepEqual(read(h).save,v)
  stages.add(r.stage)
  if(r.stage==='event')events.add(r.event)
 }
 assert.equal(stages.size,8);assert.equal(events.size,20)
 assert.equal(!!start('NEW').classicDecks,false)
})

test('Переход с 2.1 · совпадают планы, точки входа, выходы, высоты и уклоны всех 55 сохранённых помещений',()=>{
 let count=0
 for(const {id,profile,deck} of snapshots){
  if(!deck)continue
  const {run:r}=parse(JSON.stringify(profile))
  const a=room(r),w=a.world
  assert.deepEqual(copy({entry:[a.start.x,a.start.z],door:[a.door.x,a.door.z],layout:a.layout,plan:w?.id??null,
   tiles:w?.tiles.map(t=>[t.x,t.y,t.z,t.gx,t.gz])||[]}),deck,id)
  if(!r.visited){
   const s=encounter(r)
   tick(s,{})
   assert.ok(Number.isFinite(s.p.x)&&!s.blocked(s.p,s.p.r),id)
  }
  count++
 }
 assert.equal(count,55)
})

test('Переход с 2.1 · карту, магазин, старую награду, терминалы, исход задания и выбор у ядра можно открыть',()=>{
 for(const {profile,id} of snapshots){
  const v=parse(JSON.stringify(profile)),r=v.run
  const state={r,v,c:{node:'',risk:false}}
  let html
  switch(r.stage){
   case 'map':html=map(state);break
   case 'reward':html=reward(state);assert.ok(take(r,r.offers[0]),id);break
   case 'shop':html=trade(state);advance(r);break
   case 'event':html=event(state);assert.ok(chooseEvent(r,0)||chooseEvent(r,1),id);break
   case 'repair':html=event(state);assert.ok(infirmary(r,false),id);break
   case 'failed':advance(r);html=map(state);break
   case 'victory':html=core(state);break
   default:continue
  }
  assert.doesNotMatch(html,/undefined|NaN|Infinity/,id)
  if(r.stage==='map')assert.ok(options(r).length,id)
  assert.doesNotThrow(()=>parse(JSON.stringify(v)),id)
 }
})
