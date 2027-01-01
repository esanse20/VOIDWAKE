import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,parse} from '../src/save.js'
import {start,finish} from '../src/run.js'
import {fragments,access,chooseEnding,archiveSignals,echoTag,signals} from '../data/transmissions.js'
import {trip} from '../src/scout.js'
import {archiveReader} from '../src/archives.js'

test('Пять копий записи из одной смены не открывают новый эпилог',()=>{
 const r=start('Фрагменты')
 r.log=Array(5).fill(fragments[0]);r.stage='victory';r.secrets=120
 assert.deepEqual(signals(r),[0]);assert.equal(chooseEnding(r,3),false)
 assert.equal(chooseEnding(r,1),false);assert.equal(chooseEnding(r,2),false)
 r.rescued=1;r.records=2
 assert.equal(chooseEnding(r,2),true);assert.equal(chooseEnding(r,1),true)
 assert.deepEqual(access(r).map(q=>q[2]),[true,true,true,false])
 r.log=fragments.slice().reverse()
 assert.equal(chooseEnding(r,3),true)
 assert.ok([NaN,4,-1,1.5].every(n=>!chooseEnding(r,n)))
 r.stage='map';assert.equal(chooseEnding(r,0),false)
})
test('Журнал 2.1, зачисление после выхода и чтение после поражения',()=>{
 const v=fresh();v.version=2
 const r=v.run=start('ПАСХА-08')
 r.log=[[...fragments[1]],['Медблок','Иная запись']]
 const n=parse(JSON.stringify(v))
 const page=archiveReader('',{v:n,c:{transcript:1}})
 assert.ok(page.includes(fragments[1][1])&&!page.includes(fragments[2][1]))
 archiveSignals(n,n.run);archiveSignals(n,n.run)
 n.run.stage='death';finish(n,n.run)
 const after=parse(JSON.stringify(n))
 assert.deepEqual(after.history[0].echoes,[1])
 assert.deepEqual(after.codex,[echoTag(1)])
 assert.ok(archiveReader('',{v:after,c:{transcript:1}}).includes(fragments[1][1]))
 assert.ok(!access(start('ЧИСТО'))[3][2])
})
test('Учебная разведка не меняет архив настоящей экспедиции',()=>{
 const v=fresh(),r=trip(0,'СИГНАЛ')
 r.log=fragments;archiveSignals(v,r)
 assert.deepEqual(v.codex,[])
})
test('Четыре эпилога запоминаются, посторонние индексы отклоняются',()=>{
 const v=fresh()
 for(let n=0;n<4;n++){
  const r=start('КЛЮЧ');Object.assign(r,{stage:'victory',log:fragments,secrets:1,records:2,rescued:2,cleared:40,bosses:5})
  assert.equal(chooseEnding(r,n),true)
  finish(v,r)
  assert.equal(parse(JSON.stringify(v)).history[0].ending,n)
 }
 assert.deepEqual(v.codex,[0,1,2,3,4].map(echoTag))
 v.history[0].ending=7;assert.throws(()=>parse(JSON.stringify(v)))
 v.history[0].ending=0;v.history[0].echoes=[1,1];assert.throws(()=>parse(JSON.stringify(v)))
})
