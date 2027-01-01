import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,parse,write,read,ProfileChanged} from '../src/save.js'
import {start,enter,resolve,finish,advance,options,take,buy} from '../src/run.js'
import {encounter} from '../src/sim.js'
import {bank} from '../src/discovery.js'
import {progress,grade} from '../src/contour.js'
import {embark,funds} from '../src/academy.js'
import {dossiers,configure,preferences} from '../src/briefing.js'
import {ledger} from '../src/flowUi.js'
import {conclusion} from '../src/afterflight.js'
import {payDuty8} from '../src/duty8.js'
import {duties,protocols} from '../data/expedition.js'
import {fragments} from '../data/transmissions.js'
import {circuits} from '../data/circuits.js'
import {balance} from '../data/world.js'

const round=v=>parse(JSON.stringify(v))
function launch(v,id='',daily=false,edition=8){
 const r=v.run=start('ВЕГА-1','sniper','rifle',0,{contract:id,protocols:id==='abyss'?['outage']:[]})
 r.daily=daily;r.edition=edition
 assert.ok(embark(v,r))
 return r
}
function core(v,edition=8){
 v.wins=v.total=1
 const r=launch(v,'abyss',false,edition)
 while(r.stage!=='victory'){
  enter(r,options(r).find(n=>!n.closed).id)
  if(r.node.kind==='boss')r.bosses++
  advance(r)
 }
 assert.equal(r.cleared,40)
 return r
}
const targets={
 medic:(r,n)=>r.rescued=n,
 bridge:(r,n)=>r.log=fragments.slice(0,n).map(([name])=>[name,'Сигнал']),
 master:(r,n)=>r.stats.links=Object.fromEntries(circuits.slice(0,n).map(q=>[q.id,4])),
 tuner:(r,n)=>r.stats.quick=n,
 route:(r,n)=>r.contour.bold=n
}
for(const [id,set]of Object.entries(targets))test('Выплата за «'+duties[id].name+'» проходит один раз и переживает перезапуск',()=>{
 const v=fresh(),r=launch(v,id),q=duties[id],initial=r.credits
 set(r,q.target-1)
 assert.equal(payDuty8(r),0)
 assert.equal(grade(r),0)
 assert.equal(r.credits,initial)
 set(r,q.target)
 assert.equal(progress(r),q.target)
 assert.equal(payDuty8(r),q.credits)
 assert.equal(grade(r),q.gain)
 assert.equal(v.data,0)
 const w=round(round(v)),p=w.run
 set(p,q.target+1)
 assert.equal(payDuty8(p),0)
 assert.equal(p.credits,initial+q.credits)
 assert.equal(p.contour.changes.filter(x=>x[1]===q.name).length,1)
 for(let i=0;i<3;i++)assert.match(ledger({r:p,c:{}}),/Начислено/)
 p.stage='death'
 const d=finish(w,p)
 assert.equal(d.credits,initial+q.credits)
 assert.equal(d.dutyGain,q.gain)
 assert.equal(d.dutyPaid8,q.credits)
 assert.equal(d.accounts.earned,q.credits)
 assert.equal(d.gain,w.data)
 assert.match(conclusion(d,w),new RegExp('\\+'+q.credits+' кредитов'))
 assert.equal(finish(w,p),null)
 const h=round(w).history[0]
 assert.equal(h.dutyPaid8,q.credits)
 assert.equal(h.dutyNext8,undefined)
})

test('Восемь точных перезарядок учитываются на выходе из отсека, до выбора карты',()=>{
 const v=fresh(),r=launch(v,'tuner')
 enter(r,options(r).find(n=>n.kind==='battle').id)
 const s=encounter(r),money=r.credits
 s.stats.quick=8
 assert.equal(round(v).run.credits,money)
 assert.equal(payDuty8(r),0)
 s.done='reward';resolve(s)
 assert.equal(r.stage,'reward')
 const resume=round(v).run
 assert.equal(resume.credits,money+r.prize+50)
 assert.ok(take(resume,''))
 assert.equal(resume.contour.track[0].credits,money+r.prize+50+40)
 // A purchase that would be unaffordable without the receipt.
 const price=resume.credits-1
 Object.assign(resume,{stage:'shop',goods:[{gun:true,id:'blade',cost:price}]})
 assert.ok(buy(resume,0))
 assert.equal(payDuty8(resume),0)
 assert.equal(resume.credits,1)
})
test('Мост считает разные сигналы после выхода, потерянная находка остаётся в отсеке',()=>{
 const v=fresh(),r=launch(v,'bridge'),money=r.credits
 const exit=(i,done)=>({run:r,done,discovery:{credits:0,parts:0,data:0,secrets:0,log:[[fragments[i][0],'Текст']]}})
 bank(exit(0,'terminal'));bank(exit(0,'terminal'));bank(exit(1,'death'))
 assert.equal(r.credits,money)
 const s=exit(1,'terminal')
 bank(s);bank(s)
 assert.equal(round(v).run.credits,money+55)
})
test('Цель за финал использует протокол и один раз даёт стартовые кредиты, в том числе после испытания дня',()=>{
 const v=fresh(),r=core(v),end=round(v).run,money=end.credits
 assert.equal(payDuty8(end),0)
 assert.equal(v.dutyNext8,undefined)
 const d=finish(v,r)
 assert.equal(finish(v,end),null)
 assert.equal(d.credits,money)
 assert.equal(d.dutyGain,6+protocols.outage.cost)
 assert.equal(d.dutyNext8,35)
 assert.equal(d.dutyPaid8,undefined)
 assert.match(conclusion(d,v),/35 кредитов на следующий обычный старт/)
 const w=round(v),daily=launch(w,'',true)
 assert.equal(daily.credits,balance.credits)
 assert.equal(round(w).dutyNext8,35)
 daily.stage='death';finish(w,daily)
 const p=round(w),next=launch(p)
 assert.equal(next.credits,105)
 assert.equal(p.dutyNext8,undefined)
 const restored=round(p)
 assert.equal(embark(restored,restored.run),false)
 assert.equal(restored.run.credits,105)
 restored.run.stage='death'
 const result=finish(restored,restored.run)
 assert.equal(result.dutyStart8,35)
 assert.equal(result.accounts.earned,0)
 assert.equal(launch(round(restored)).credits,70)
})
test('Разовая помощь совместима с субсидией и оплатой режима подготовки',()=>{
 const v=fresh(),r=core(v)
 finish(v,r)
 v.training={owned:['grant','parts'],mode:'parts'}
 const p=launch(v)
 assert.equal(p.credits,70+35+2-24)
 assert.equal(funds(round(v).run),p.credits)
})
test('Невыполненный финал, полигон, разведка и примерочная не дают кредитов',()=>{
 for(const mode of ['roam','testing','sandbox','trySuit','practice']){
  const v=fresh(),r=launch(v,'tuner')
  r[mode]=true;r.stats.quick=8
  assert.equal(payDuty8(r),0)
  assert.equal(finish(v,r),null)
 }
 const v=fresh(),r=launch(v,'abyss')
 r.stage='death';finish(v,r)
 assert.equal(v.dutyNext8,undefined)
})
test('Старый рейс сохраняет прежнюю награду в данных и не получает выплат задним числом',()=>{
 const v=fresh(),r=launch(v,'tuner',false,7)
 r.stats.quick=8
 assert.equal(payDuty8(round(v).run),0)
 assert.doesNotMatch(ledger({r,c:{}}),/dutyReward8/)
 r.stage='death'
 const d=finish(v,r)
 assert.equal(d.dutyGain,3)
 assert.equal(d.dutyPaid8,undefined)
 assert.equal(d.credits,70)
 const w=fresh(),final=core(w,7)
 finish(w,final)
 assert.equal(round(w).dutyNext8,undefined)
})
test('Профиль отказывается от лишних, пропавших и неверных квитанций',()=>{
 const v=fresh(),r=launch(v,'medic')
 r.rescued=3;payDuty8(r)
 const reject=(v,edit)=>{const copy=structuredClone(v);edit(copy);assert.throws(()=>round(copy))}
 reject(v,x=>delete x.run.dutyPaid8)
 reject(v,x=>x.run.dutyPaid8=30)
 reject(v,x=>x.run.rescued=2)
 reject(v,x=>x.run.dutyStart8=35)
 const w=fresh(),final=core(w)
 finish(w,final)
 reject(w,x=>x.dutyNext8=70)
 reject(w,x=>x.history[0].dutyPaid8=35)
 reject(w,x=>delete x.history[0].dutyNext8)
 launch(w)
 reject(w,x=>x.dutyNext8=35)
})
test('Вторая вкладка не перезаписывает уже выданную помощь',()=>{
 const v=fresh(),r=core(v),values=new Map()
 const store={getItem:k=>values.get(k)??null,setItem:(k,x)=>values.set(k,x)}
 finish(v,r)
 const old=write(store,v,null)
 const w=read(store).save
 launch(w);write(store,w,old)
 assert.throws(()=>write(store,v,old),ProfileChanged)
 const restored=read(store).save
 assert.equal(restored.dutyNext8,undefined)
 assert.equal(restored.run.credits,105)
})
test('Все карточки показывают суммы, срок, прогресс и статус. После победы доступны условия Бездны',()=>{
 const v=fresh(),c={role:'sniper',weapon:'rifle',protocols:[],brief:'duty'}
 const draw=()=>dossiers({v,c})
 const initial=draw()
 for(const q of Object.values(duties)){
  assert.ok(initial.includes(q.name)&&initial.includes('+'+q.credits+' кредитов')&&initial.includes('+'+q.gain+' данных'))
  assert.ok(initial.includes('0 / '+q.target))
 }
 assert.match(initial,/Нужна первая победа/)
 configure(c,v,'duty','abyss');assert.equal(preferences(v,c).contract,'')
 v.wins=1;v.catalog.done.push('tuner')
 assert.match(draw(),/Выполнен ранее/)
 configure(c,v,'duty','tuner');assert.match(draw(),/Выбран/)
 configure(c,v,'duty','abyss');assert.equal(preferences(v,c).contract,'abyss')
 assert.deepEqual(c.protocols,['outage'])
})
