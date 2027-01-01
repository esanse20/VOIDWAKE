import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {protocols} from '../data/expedition.js'
import {fresh,parse} from '../src/save.js'
import {unpackProfile} from '../src/profileTransfer.js'
import {start,options,resolve,enter,advance,finish,take} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {deliberate} from './choices.js'
const copy=x=>JSON.parse(JSON.stringify(x))
function tryFile(v){
 const raw=JSON.stringify(v)
 const {v:next,older}=unpackProfile(raw)
 assert.equal(older,false)
 assert.deepEqual(next,copy(v))
}
function reject(v,edit){
 const sample=copy(v)
 edit(sample)
 const raw=JSON.stringify(sample)
 assert.doesNotThrow(()=>parse(raw),'individual fields must be valid in this test')
 assert.throws(()=>unpackProfile(raw),/итогами экспедиции/)
}
function path(stops){
 const v=fresh(),r=v.run=start('ПОЛЮС-19','vanguard','blade',0,{protocols:['outage']})
 // Build structurally valid ledgers for the transfer checks. These are
 // fixtures, not a way of counting completed battles or campaigns.
 for(let i=0;i<stops;i++){
  enter(r,options(r)[0].id)
  if(r.node.kind==='boss'&&r.node.trial!=='echo')r.bosses++
  advance(r)
 }
 return v
}
test('Файл с расходящимися путём, счётчиком или промежуточным итогом отклоняется до подтверждения',()=>{
 const v=path(13)
 tryFile(v)
 reject(v,x=>x.run.cleared--)
 reject(v,x=>x.run.contour.track.splice(2,1))
 reject(v,x=>x.run.bosses++)
 reject(v,x=>{const step=x.run.contour.track[10];step.id=step.id==='2-0'?'2-1':'2-0'})
 const r=v.run
 enter(r,options(r)[0].id)
 r.stage='death';r.source='Прервано вручную'
 finish(v,r)
 tryFile(v)
 reject(v,x=>x.history[0].contour.track.pop())
 reject(v,x=>x.best.sector=4)
 reject(v,x=>{x.best.win=true;x.best.dutyGain=protocols.outage.cost})
})
test('Счётчик стражей опережает журнал ровно на время выбора награды',()=>{
 const v=path(7),r=v.run
 enter(r,options(r)[0].id)
 tryFile(v)
 const s=encounter(r)
 for(let i=0;i<60*200&&!s.done;i++)tick(s,deliberate(s))
 assert.equal(s.done,'reward')
 resolve(s)
 assert.equal(r.bosses,1)
 tryFile(v)
 reject(v,x=>x.run.bosses=0)
 take(r)
 assert.equal(r.sector,1)
 tryFile(v)
})
test('Итог Ядра и каталог сверяются даже после выхода из рейса',()=>{
 const v=path(40)
 tryFile(v)
 finish(v,v.run)
 tryFile(v)
 reject(v,x=>x.best.bosses=4)
 reject(v,x=>x.history[0].cleared--)
 reject(v,x=>x.catalog.dives++)
 reject(v,x=>x.catalog.depths--)
 reject(v,x=>x.catalog.records={})
})
test('Перенос прежнего формата и сохранённых итогов двух полных рейсов из Chrome',()=>{
 const old={...fresh(),version:3,run:start('ЛАБ-2','vanguard','blade',0,{legacy:true})}
 delete old.catalog;delete old.run.legacyRoute
 const {older,v,oldRoute}=unpackProfile(JSON.stringify(old))
 assert.equal(older,true)
 assert.equal(parse(JSON.stringify(old)).run.legacyRoute,true)
 assert.equal(oldRoute,true)
 assert.equal(v.run,null)
 tryFile(v)
 const history=JSON.parse(readFileSync(new URL('./results/5.0/real-time.json',import.meta.url))).map(x=>x.result)
 const resumed={...fresh(),history,total:history.length,wins:history.length,best:history[0]}
 tryFile(resumed)
})
