import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,route,options,branches,enter,advance,cost,resolve,take} from '../src/run.js'
import {adjust,armTrial,endStop,trialNow,stationRate} from '../src/contour.js'
import {forks,protocols,ranges} from '../data/expedition.js'
import {graph,lineView,classicGraph} from '../src/map.js'
import {fresh,parse} from '../src/save.js'
import {map} from '../src/routeUi.js'
import {ledger} from '../src/flowUi.js'

const restored=r=>parse(JSON.stringify({...fresh(),run:r})).run
const arrive=(r,k,depth=4)=>{
 r.path=[];r.sector=k;r.depth=depth;r.cleared=k*8+depth
 const rows=route(r)
 let n=rows[depth].find(q=>!q.closed)
 for(let i=depth-1;i>=0;i--){
  n=rows[i].find(q=>!q.closed&&q.next.includes(n.id));r.path.unshift(n.id)
 }
 return r
}
const win=(r,failed=false)=>{
 resolve({run:r,sector:r.sector,kind:r.node.kind,task:r.node.task,p:{hp:r.hp,charge:r.charge},
  kills:0,accuracy:0,t:0,dealt:0,received:0,perfect:0,seen:new Set(),done:failed?'failed':'reward'})
 if(r.stage==='reward')take(r,null)
 else if(r.stage==='failed')advance(r)
}

test('Эос · по 11 ступеням без обрыва при закрытии обходов, с оставленной сменой, после питания и с протоколами',()=>{
 const keys=new Set(),projections=new Set()
 const count=Number(process.env.VOIDWAKE_GRAPH_CODES||256)
 let inspected=0,stops=0
 for(let i=0;i<count;i++)for(let level=0;level<=10;level++){
  const seed='КОНТУР'+i,sites=new Set(),runSets=[]
  for(let sector=0;sector<5;sector++){
   const k=(i+level+sector)%4
   const c=[{grid:-2,spores:3,shelter:-1,flags:[],cells:0,keys:0},
    {grid:2,spores:0,shelter:1,flags:['charted'],cells:2,keys:2},
    {grid:0,spores:1,shelter:0,flags:[],cells:2,keys:0},
    {grid:-1,spores:2,shelter:0,flags:['filter','sample'],cells:1,keys:0}][k]
   c.protocols=Object.keys(protocols).filter((_,j)=>((i+level+sector*7)>>j)&1)
   c.arm=k===1||k===3
   const a=graph(seed,sector,level,c);inspected++;projections.add(c.protocols.join(' '))
   const prev=new Set()
   const column=new Set()
   assert.equal(a.length,8)
   for(const [d,row] of a.entries()){
    if(d===0)row.forEach(n=>prev.add(n.id))
    for(const n of row){
     if(n.closed){assert.equal(n.branch,'shortcut');continue}
     stops++
     assert.ok(prev.has(n.id),'unreachable '+seed+' '+n.id)
     sites.add(n.kind)
     if(d===4)column.add(n.branch)
     if(d===7){assert.equal(n.kind,'boss');continue}
     const targets=a[d+1].filter(v=>n.next.includes(v.id)&&!v.closed)
     assert.ok(targets.length>=(d===6?1:2),'narrow '+seed+' '+n.id)
     assert.equal(new Set(n.next).size,n.next.length)
     targets.forEach(v=>prev.add(v.id))
    }
   }
   assert.ok(column.has('safe')&&column.has('bold'))
   assert.equal(column.has('shortcut'),!!(c.keys||c.cells>=2||c.flags.includes('charted')))
   runSets.push(a.map(row=>row.map(q=>q.task||q.kind).join(',')).join('|'))
  }
  assert.ok(sites.has('ruin')&&sites.has('cache')&&sites.has('shop')&&sites.has('repair'))
  keys.add(runSets.join(' / '))
 }
 assert.equal(projections.size,16)
 assert.ok(keys.size>count*11*.995)
 console.log(JSON.stringify({codes:count,levels:11,inspected,stops,different:keys.size,protocolSets:projections.size}))
})
test('Развилка каждого сектора · обход не списывает дважды, исходный вход восстанавливается из сохранения',()=>{
 for(let k=0;k<forks.length;k++){
  const r=arrive(start('ОБХОД'),k)
  const n=branches(r).find(v=>v.closed)
  assert.ok(n)
  assert.ok(map({r,c:{node:n.id}}).includes(n.closed))
  enter(r,n.id)
  assert.equal(r.stage,'map')
  adjust(r,'Тест',{cells:1})
  assert.equal(options(r).length,3)
  enter(r,n.id);assert.equal(r.contour.cells,0)
  assert.equal(restored(r).node.id,n.id)
  const span=route(r);adjust(r,'Посещение',{shelter:-1,grid:-2,spores:3})
  assert.deepEqual(route(r),span)
  win(r)
  assert.equal(r.contour.ticket,null)
  assert.equal(r.contour.crossed,1)
  assert.equal(r.contour.track.at(-1).label,forks[k].shortcut[0])
  for(const tab of ['state','route','notes'])assert.doesNotMatch(ledger({r,c:{ledger:tab}}),/undefined|NaN|Infinity/)
 }
})
test('Условия меняют будущее на одном коде · заражение, убежище и недостаток тока',()=>{
 const trace=[]
 for(const mode of ['ток','заражение','беженцы']){
  const r=start('ЗАВТРА')
  for(let sector=0;sector<5;sector++){
   arrive(r,sector)
   const branch=mode==='заражение'?'bold':'safe'
   enter(r,options(r).find(n=>n.branch===branch).id)
   win(r,mode==='беженцы'&&sector===0)
   adjust(r,'Состояние палубы',mode==='ток'?{grid:2,spores:-2}:mode==='заражение'?{grid:-2,spores:3,shelter:-1}:{grid:-1,spores:-2,shelter:1})
   const a=route(r).flat()
   trace.push([mode,sector,a.filter(n=>n.reason).map(n=>n.task||n.kind).join('/'),cost(r,100)])
  }
 }
 for(let k=0;k<5;k++)assert.equal(new Set(trace.filter(x=>x[1]===k).map(x=>x.slice(2).join(' '))).size,3)
})
test('Стражи · новые режимы выбираются осознанно, архив не заменяет финал',()=>{
 for(const sector of [1,4]){
  const r=arrive(start('СТВОР'),sector,7)
  assert.equal(armTrial(r),false)
  adjust(r,'Сигналы',{grid:1,spores:1})
  assert.ok(trialNow(r).open)
  assert.ok(!options(r)[0].trial);assert.ok(armTrial(r));assert.ok(options(r)[0].trial)
  assert.equal(restored(r).contour.arm,true);assert.ok(armTrial(r))
  assert.ok(!options(r)[0].trial)
 }
 const r=arrive(start('ХРАНИТЕЛЬ'),4,6)
 adjust(r,'Архив',{flag:'charted',keys:1})
 const echo=options(r).find(n=>n.trial==='echo')
 assert.ok(echo)
 enter(r,echo.id);assert.equal(r.contour.keys,0)
 assert.equal(restored(r).node.trial,'echo')
 win(r)
 assert.equal(r.bosses,0);assert.equal(r.stage,'map');assert.equal(r.depth,7)
 assert.ok(r.contour.flags.includes('memory'))
})
test('Версия 4.0 · граф остаётся неизменным при чтении старого профиля',()=>{
 const old=fresh();old.version=3;delete old.catalog
 old.run=start('ЛАБ-2','sniper','rifle',0,{legacy:true});delete old.run.legacyRoute
 const r=parse(JSON.stringify(old)).run
 assert.deepEqual(route(r),classicGraph('ЛАБ-2',0,0))
 assert.ok(r.legacyRoute);assert.equal(stationRate(r),1)
})
test('Ограничения состояния · цены, подробности и границы после 500 действий',()=>{
 const r=start('ПРЕДЕЛ')
 for(let j=0;j<500;j++){
  const d=j<250?-1:1
  adjust(r,'Тест',{grid:d,cells:d,spores:d,keys:d,shelter:d})
  for(const [key,[a,b]]of Object.entries(ranges))assert.ok(r.contour[key]>=a&&r.contour[key]<=b)
  assert.ok(cost(r,100)>=90&&cost(r,100)<=144)
 }
 assert.ok(r.contour.changes.length<=180)
 assert.deepEqual(restored(r).contour,r.contour)
})

