import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trip,arrive} from '../src/scout.js'
import {start,enter,options} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {bank,nearSite,observe,useSite} from '../src/discovery.js'
import {dist} from '../src/room.js'
import {fresh,parse} from '../src/save.js'
import {largeMap} from '../src/navigator.js'

const scout=(i=0,seed='ЭОС-7')=>encounter(trip(i,seed))
const site=(s,key)=>s.world.sites.find(q=>q.kind===key)
const wait=(s,n=36,input={})=>{for(let i=0;i<n;i++)tick(s,input)}
function walk(s,to,r=1.42){
 for(let n=0;n<2500&&dist(s.p,to)>r;n++)tick(s,s.toward(s.p,to))
 wait(s)
 assert.ok(dist(s.p,to)<r+.15,JSON.stringify([s.sector,s.p.x,s.p.z,to.x,to.z]))
 assert.ok(!s.blocked(s.p,s.p.r))
}
function visit(s,q){
 walk(s,q)
 assert.equal(nearSite(s),q)
 tick(s,{use:true});wait(s)
 assert.ok(q.used)
}
function fight(){
 const v=fresh(),r=v.run=start('РЕЛЕ')
 enter(r,options(r).find(n=>n.kind==='battle').id)
 return {s:encounter(r),v}
}

test('Сканер открывает обычные проходы и скрывает сейф, архив и секретный мост',()=>{
 const s=scout(),w=s.world
 assert.ok(w.tiles.some(t=>!t.seen&&!t.hidden))
 assert.equal(nearSite(s),w.scan)
 tick(s,{use:true})
 assert.ok(w.scanned)
 assert.ok(w.tiles.every(t=>t.seen===!t.hidden))
 assert.ok(!w.echo&&!w.tiles.some(t=>t.annex))
 const map=largeMap(s)
 for(const [i,t] of w.tiles.entries())assert.equal(map.includes('data-pin="'+i+'"'),!t.hidden)
 assert.equal(map.includes('Изолятор № 8'),false)
})

test('Запертый сейф, реле и мост меняют геометрию, затем открывается путь обратно',()=>{
 const s=scout(),w=s.world,cache=site(s,'cache')
 walk(s,cache)
 tick(s,{use:true});wait(s)
 assert.equal(cache.used,false);assert.equal(s.discovery.secrets,0)
 const c=w.tileAt(cache.x,cache.z),p={x:c.x,z:c.z+3.26}
 assert.ok(s.blocked(p,.2))
 visit(s,site(s,'relay'))
 assert.equal(cache.locked,false)
 visit(s,cache)
 assert.ok(!s.blocked(p,.2))
 assert.ok(w.echo&&w.tiles.some(t=>t.annex))
 assert.match(largeMap(s),/Изолятор № 8/)
 const n=w.tiles.length
 w.deploy()
 assert.equal(w.tiles.length,n)
 visit(s,w.echo)
 walk(s,s.terminal,1.66)
 tick(s,{use:true});wait(s)
 assert.equal(s.done,'terminal')
})

test('Все пять ответвлений и все 12 планов проходимы туда и обратно, включая случайные планы',()=>{
 const shapes=new Set(),crossings=new Set()
 for(let n=0;n<80;n++){
  const s=scout(n%5,'РАЗВЕДКА-'+n),w=s.world
  crossings.add(w.id)
  visit(s,site(s,'relay'));visit(s,site(s,'cache'))
  const extra=w.tiles.filter(t=>t.annex)
  shapes.add(w.echo.name)
  assert.ok(extra.length>=5&&extra.every(t=>t.seen&&t.hidden))
  assert.equal(new Set(w.tiles.map(t=>t.key)).size,w.tiles.length)
  visit(s,w.echo)
  walk(s,s.secret,1.6);assert.ok(s.here.visited&&s.here.hidden)
  walk(s,w.scan,1.48)
  assert.ok(s.discovery.log[0][1].length<200)
 }
 assert.equal(shapes.size,5);assert.equal(crossings.size,12)
})

test('Удержание действия на лифте не возвращает героя обратно. После отпускания возможен обратный переход',()=>{
 const s=scout(2),[a,b]=s.world.sites.filter(q=>q.kind==='lift')
 walk(s,a,.46)
 tick(s,{use:true});const t=s.t
 wait(s,30,{use:true});assert.equal(s.t,t)
 assert.ok(s.lift&&dist(s.p,b)<.01)
 wait(s,90,{use:true})
 assert.ok(!s.lift&&dist(s.p,b)<.01)
 tick(s);tick(s,{use:true});wait(s,60)
 assert.ok(!s.lift&&dist(s.p,a)<.01)
})

test('До выхода находки остаются в отсеке. Сигнал, запись и сейф засчитываются только один раз',()=>{
 const s=scout(),r=s.run,old=structuredClone(r)
 for(const k of ['record','relay','cache','echo'])visit(s,site(s,k))
 assert.equal(s.discovery.secrets,2);assert.equal(s.discovery.data,3)
 assert.deepEqual(r,old)
 assert.equal(nearSite(s),undefined)
 bank(s);bank(s)
 assert.equal(r.credits-old.credits,34)
 assert.equal(r.research,3);assert.equal(r.secrets,2);assert.equal(r.log.length,2)
 const lost=scout()
 visit(lost,site(lost,'record'));lost.done='death';bank(lost)
 assert.equal(lost.run.research,0)
})

test('В бою реле отменяет подкрепление, удержание E не приостанавливает условия задания',()=>{
 const {s,v}=fight(),q=site(s,'relay'),n=s.waves
 s.p.x=q.x-1.42*s.world.mirror;s.p.z=q.z
 observe(s);tick(s,{use:true})
 assert.equal(s.waves,n-1)
 Object.assign(s.p,{x:0,z:5});observe(s) // objective timer runs inside the defended hall
 s.task='survive';s.limit=s.t+.15
 wait(s,16,{use:true})
 assert.equal(s.complete,true)
 assert.equal(s.waves,n-1)
 wait(s)
 visit(s,site(s,'cache'));visit(s,s.world.echo)
 bank(s)
 assert.equal(parse(JSON.stringify(v)).run.log[0][0],'Изолятор № 8')
})

test('Аптечка лечит один раз и превращается в детали при полном здоровье',()=>{
 for(let hurt of [true,false]){
  let s,med
  for(let n=0;n<50&&!med;n++){s=scout(2,'АПТЕЧКА-'+n);med=site(s,'med')}
  assert.ok(med)
  if(hurt)s.p.hp=s.max-38
  visit(s,med)
  assert.equal(s.p.hp,hurt?s.max-10:s.max)
  assert.equal(s.discovery.parts,hurt?0:2)
  assert.equal(useSite(s,{use:true}),false)
 }
})

test('Разведка с произвольного сектора завершается после полного круга. В каждом секторе три секрета',()=>{
 const r=trip(3,'ЭОС-7')
 for(let j=0;j<5;j++){
  const s=encounter(r)
  assert.ok(s.peaceful&&!s.limit&&s.secret)
  assert.equal(s.sector,(j+3)%5)
  for(const key of ['relay','cache','echo'])visit(s,site(s,key))
  walk(s,s.secret,1.5)
  tick(s,{use:true})
  assert.ok(s.found&&s.vault)
  s.vault=false
  walk(s,s.terminal,1.55)
  tick(s,{use:true});wait(s)
  assert.equal(s.done,'terminal')
  bank(s);assert.equal(arrive(s),j===4)
 }
 assert.equal(r.tripStats.reduce((n,a)=>n+a.secret,0),15)
})

import {chartCode,rebind} from '../src/controls.js'
test('Прежняя клавиша M сохраняет назначение, пока игрок сам его не поменяет',()=>{
 const profile=fresh()
 profile.settings.keys.skill='KeyM'
 const a=parse(JSON.stringify(profile)).settings
 assert.equal(chartCode(a),'Tab');assert.equal(a.keys.skill,'KeyM')
 rebind(a,'survey','KeyM')
 assert.equal(a.keys.skill,'Tab')
 assert.equal(chartCode(a),'KeyM')
 rebind(a,'up','KeyM')
 assert.equal(a.keys.up,'KeyM')
 assert.equal(chartCode(a),'KeyW')
 assert.equal(chartCode(parse(JSON.stringify({...profile,settings:a})).settings),'KeyW')
})
test('Маршрут разведки не меняет текущий профиль. Исходный план восстанавливается по коду',()=>{
 const sample=s=>s.world.tiles.map(t=>[t.key,t.y,t.zone,t.style])
 const a=scout(3,'ОРБИТА'),b=scout(3,'ОРБИТА')
 assert.deepEqual(sample(a),sample(b))
 const other=scout(3,'СВЕТ')
 assert.notDeepEqual(sample(a),sample(other))
 assert.equal(site(a,'record').text,site(b,'record').text)
 assert.notEqual(a.run,b.run)
})

test('Открытая запись запускает односторонний лифт во всех секторах без автоматического выхода',()=>{
 for(let n=0;n<40;n++){
  const s=scout(n%5,'ЛИФТ-'+n),w=s.world
  for(const key of ['relay','cache'])visit(s,site(s,key))
  assert.ok(w.express&&!w.sites.includes(w.express))
  visit(s,w.echo)
  const q=w.express
  assert.ok(w.sites.includes(q)&&w.exit.seen&&!s.blocked(q,s.p.r))
  walk(s,q,.79)
  assert.equal(nearSite(s),q)
  assert.match(largeMap(s),/К выходу/)
  tick(s,{use:true});wait(s,120,{use:true})
  assert.ok(dist(s.p,q.to)<.02&&!s.blocked(s.p,s.p.r))
  assert.ok(!s.done&&!s.leaving&&!s.lift)
  assert.ok(dist(s.p,s.terminal)>2.28&&dist(s.p,s.door)>2.38)
  walk(s,s.terminal,1.63);tick(s,{use:true});wait(s)
  assert.equal(s.done,'terminal')
 }
})

test('Тайник сообщает о полной шкале вместо нулевого бонуса и сохраняет всю награду',()=>{
 for(const [initial,expected] of [[0,'+34% резонанса'],[86,'+14% резонанса'],[99.8,'Шкала заполнена'],[100,'Шкала заполнена']]){
  const s=scout()
  visit(s,site(s,'relay'))
  s.p.charge=initial
  visit(s,site(s,'cache'))
  assert.ok(s.notice.includes(expected),s.notice)
  assert.ok(s.notice.includes('+34 кр.')&&!s.notice.includes('+0%'))
  assert.equal(s.p.charge,Math.min(100,initial+34))
  assert.equal(s.discovery.credits,34)
  assert.equal(s.discovery.secrets,1)
  assert.ok(s.world.echo)
 }
})
