import {allMarks,approach} from './relocate.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,enter,advance,options,resolve,finish} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {fresh,parse,key,bak,legacy,read,write} from '../src/save.js'
import {armTrial} from '../src/contour.js'
import {beginRecord,record,playback} from '../src/labScenario.js'
import {lastRoom,conclusion} from '../src/afterflight.js'
import {report} from '../src/reports.js'
import {pilot} from './pilot.js'
const toFile=JSON.stringify
const round=v=>parse(toFile(v))
const untouched=v=>assert.equal(toFile(round(v)),toFile(v))
const memory=()=>{
 const values=new Map()
 return {setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)??null}
}
function expedition(){
 const v=fresh();v.wins=v.total=1
 const r=v.run=start('ПОЛЯРНЫЙ СВЕТ','vanguard','rifle',3,{protocols:['outage','salvage','shift','hounds'],contract:'abyss',specialty:'runner'})
 r.contour.chain={at:0,from:'Сканер палубы',tone:1}
 return v
}
function jump(r){
 enter(r,options(r)[0].id)
 if(r.node.kind==='boss')r.bosses++
 advance(r)
}
for(const opt of [false,true])test('Epilogue matches its boarding snapshot exactly, special guardian '+opt,()=>{
 const v=expedition(),r=v.run
 for(let j=0;j<39;j++)jump(r)
 if(opt){r.contour.grid=1;assert.ok(armTrial(r))}
 jump(r);assert.equal(r.stage,'victory')
 assert.equal(r.node.trial,opt?'horizon':undefined)
 untouched(v)
 const d=finish(v,r)
 assert.equal(d.contour.track.at(-1).trial,opt?'horizon':'')
 assert.ok(d.fulfilled&&d.mode==='abyss'&&d.dutyGain===18)
 untouched(v)
 assert.equal(v.catalog.depths,1)
 assert.match(conclusion(d,v),/За порогом/)
})
test('Active boarding, reward and route states restore without approximation',()=>{
 const v=expedition(),r=v.run
 untouched(v);enter(r,options(r).find(n=>n.kind==='battle').id)
 untouched(v)
 const s=encounter(r)
 for(let frames=0;!s.done&&frames<60*200;frames++)tick(s,pilot(s))
 assert.equal(s.done,'reward');resolve(s)
 assert.equal(r.stage,'reward');untouched(v)
 for(const alter of [
  r=>delete r.contour.ticket,r=>r.contour.ticket.protocols.pop(),r=>r.contour.chain.tone=4,
  r=>r.contour.vaults.push(3),r=>r.contour.grid=9,r=>r.practice='link',r=>r.roam=true,r=>r.contour.flags=['bad'],
  r=>r.offers.push({}),r=>r.contract='constructor',r=>r.accounts.spent++,r=>r.legacyRoute=true,r=>r.node.id='7-0',
  r=>r.honing.rifle='nonexistent',r=>r.legacySlots=20,r=>r.evolutions.snare='pulse',r=>r.declined.unknown=2,
  r=>r.protocols[0]='toString',r=>r.last.seconds='x',r=>r.last.accuracy='bad',r=>r.cargo.push('x')
 ]){
  const copy=structuredClone(v);alter(copy.run)
  assert.throws(()=>round(copy),undefined,String(alter))
 }
})
test('Map before and battle after the conditional entrance never charge it twice',()=>{
 const v=expedition(),r=v.run
 for(let k=0;k<4;k++)jump(r)
 r.contour.keys=1
 untouched(v);const q=options(r).find(x=>x.branch==='shortcut')
 assert.ok(q)
 enter(r,q.id);assert.equal(r.contour.keys,0)
 for(let n=0;n<3;n++)untouched(v)
 assert.equal(round(v).run.contour.keys,0)
})
test('Local slot retains a byte-exact imported prior file through rotations and corruption',()=>{
 const store=memory(),v=fresh()
 const old={...fresh(),version:3,run:start('АРХИВ','vanguard','blade',0,{legacy:true})}
 delete old.catalog;delete old.run.legacyRoute
 const raw=JSON.stringify(old,null,2)
 const next=write(store,parse(raw),null,raw)
 assert.equal(store.getItem(legacy),raw)
 assert.equal(JSON.parse(next).run.legacyRoute,true)
 write(store,v,next,raw.replace('АРХИВ','ВТОРОЙ'))
 assert.equal(store.getItem(legacy),raw)
 store.setItem(key,'!')
 assert.equal(read(store).save.run.seed,'АРХИВ')
 store.setItem(bak,'bad')
 assert.equal(read(store).save.run.seed,'АРХИВ')
 assert.equal(store.getItem(legacy),raw)
})
test('Last encounter keeps only bounded tactical facts and rejects damaged report components',()=>{
 const v=expedition(),r=v.run
 enter(r,options(r).find(o=>o.kind==='battle').id,true)
 const s=approach(encounter(r))
 for(let k=0;k<18000&&!s.done;k++)tick(s,{})
 assert.equal(s.done,'death');resolve(s)
 const d=finish(v,r);d.endState=lastRoom(s)
 assert.equal(d.endState.time,d.harm.at(-1).t)
 assert.ok(d.endState.risk)
 untouched(v)
 const html=report({page:'report',result:d,c:{recTab:'path'},v})
 assert.match(html,/Усиленная охрана/);assert.match(html,/Последний бой/)
 for(const f of [
  d=>d.endState.kind='not-found',d=>d.endState.energy=-5,d=>d.endState.trial='invalid',d=>d.endState.formation={},
  d=>d.endState=null,d=>d.mode='daily',d=>d.honing.fake='rip',d=>delete d.accounts,
  d=>d.evolutions.snare='constructor',d=>d.protocols.push('outage'),d=>d.dutyGain=120,d=>d.specialty='plot'
 ]){
  const copy=structuredClone(v);f(copy.history[0]);assert.throws(()=>round(copy),undefined,String(f))
 }
})
test('Obsolete tapes are not executed silently on the newer simulator',()=>{
 const tape=beginRecord({});record(tape,{fire:true});tape.check='format gate'
 assert.ok(playback(tape))
 assert.throws(()=>playback({...tape,format:'VOIDWAKE-3D/3'}),/прежней симуляции/)
 assert.throws(()=>playback({...tape,format:'VOIDWAKE-3D/2'}))
})
