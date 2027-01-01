import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,route,enter,advance,chooseEvent,maxHP} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {dist} from '../src/room.js'
import {bank,nearSite,observe,useSite,prompt} from '../src/discovery.js'
import {bypass,threadHelp} from '../src/depots.js'
import {largeMap} from '../src/navigator.js'
import {newSignals,replies} from '../data/signals.js'
import {fresh,parse} from '../src/save.js'
import {fragments} from '../data/transmissions.js'
const resume=r=>parse(JSON.stringify({...fresh(),run:r})).run
const site=(s,key)=>s.world.sites.find(q=>q.kind===key)
const wait=(s,n=34,input={})=>{for(let i=0;i<n;i++)tick(s,input)}
function walk(s,q,range=1.44){
 for(let j=0;j<3200&&dist(s.p,q)>range;j++)tick(s,s.toward(s.p,q))
 wait(s,14)
 assert.ok(dist(s.p,q)<range+.21,JSON.stringify([s.sector,s.world.id,s.p.x,s.p.z,q.x,q.z,range]))
 assert.equal(s.blocked(s.p,s.p.r),false)
}
function visit(s,q){
 walk(s,q)
 assert.ok(nearSite(s)===q)
 tick(s,{use:true});wait(s)
 assert.ok(q.used)
}
function jump(r,sector,depth,kind){
 r.stage='map';r.depth=depth;r.sector=sector;r.path=[];r.cleared=8*sector+depth
 const rows=route(r);let n=rows[depth].find(n=>n.kind===kind)
 const id=n.id
 for(let j=depth-1;j>=0;j--){
  n=rows[j].find(x=>x.next.includes(n.id)&&!x.closed);r.path.unshift(n.id)
 }
 enter(r,id)
 return encounter(r)
}
const scan=(r,k)=>{
 const s=jump(r,k,2,'signal')
 visit(s,s.world.scan)
 assert.equal(r.contour.chain,null)
 assert.ok(s.discovery.thread)
 bank(s);bank(s)
 assert.ok(r.contour.chain)
 return s
}
test('Два отсека · сигнал с трёх разных источников, утрата при смерти, фиксация при выходе',()=>{
 for(const id of ['record','beacon','relay']){
  const r=start('ШЁПОТ'),n=route(r)[0].find(x=>x.kind==='battle')
  enter(r,n.id)
  const s=encounter(r),q=site(s,id)
  Object.assign(s.p,{x:q.x,z:q.z+.85});observe(s)
  assert.ok(useSite(s,{use:true}))
  assert.equal(s.discovery.thread.from,q.name)
  assert.ok(threadHelp(s))
  s.done='death';bank(s)
  assert.equal(r.contour.chain,null)
 }
 const r=start('РЕЗЕРВ')
 const s=scan(r,0)
 assert.deepEqual(resume(r).contour.chain,s.discovery.thread)
 assert.ok(!s.world.depot)
})
test('Каждое из пяти крыльев · дойти до сейфа, решить на полу, выбрать одну из панелей, выйти по мосту',()=>{
 const seen=new Set(),steps=new Set()
 for(let k=0;k<5;k++)for(let j=0;j<6;j++){
  const origin=start('ГЛУБИНА'+j)
  scan(origin,k);const r=resume(origin)
  r.contour.chain.tone=j%3
  const s=jump(r,k,3,'shop'),w=s.world,cache=site(s,'cache')
  if(cache.locked)visit(s,site(s,'relay'))
  visit(s,cache)
  const u=w.depot
  assert.ok(u)
  assert.equal(w.tiles.filter(t=>t.locker).length,2)
  assert.ok(largeMap(s).includes(u.sequence.join(' → ')))
  walk(s,u.pads[u.sequence[1]-1],.32)
  if(!u.open){
   for(const n of u.sequence){
    if(u.open)break
    walk(s,u.pads[n-1],.38)
   }
  }
  assert.ok(u.open,JSON.stringify([j,k,u.progress,u.sequence]))
  const q=u.panels[j%2]
  assert.match(prompt(s,q),/1 из 2/)
  visit(s,q)
  assert.ok(u.taken&&u.panels.every(n=>n.used))
  walk(s,u.panels[1-j%2])
  assert.ok(!nearSite(s));assert.equal(s.discovery.depot,q)
  assert.equal(r.contour.found,0)
  assert.ok(!r.contour.flags.includes('charted'))
  walk(s,s.terminal,1.67)
  bank(s);bank(s)
  const c=resume(r).contour
  assert.equal(c.found,1);assert.equal(c.chain,null);assert.deepEqual(c.vaults,[k])
  assert.ok(c.flags.includes('charted'));assert.equal(c.keys,1)
  seen.add(q.name);steps.add(u.sequence.join(''))
 }
 assert.equal(seen.size,10);assert.equal(steps.size,3)
})
test('Обход блокировки · повторное действие обязательно, ключ и ячейка списываются ровно один раз',()=>{
 for(const mode of ['cells','keys','engineer','sender','none']){
  const r=start('СЕЙФ',mode==='engineer'?'engineer':'vanguard')
  r.contour.cells=+(mode==='cells');r.contour.keys=+(mode==='keys')
  if(mode==='sender')r.contour.flags.push('sender')
  enter(r,route(r)[0][0].id)
  const s=encounter(r),q=site(s,'cache'),old=s.p.energy
  assert.ok(q.locked)
  Object.assign(s.p,{x:q.x,z:q.z+.95});observe(s)
  assert.equal(!!bypass(s),mode!=='none')
  useSite(s,{use:true})
  s.p.interact=0;useSite(s,{use:true})
  assert.ok(q.locked&&!q.used)
  useSite(s,{use:false});useSite(s,{use:true})
  assert.equal(q.used,mode!=='none')
  assert.equal(old-s.p.energy,mode==='engineer'?28:0)
  bank(s);bank(s)
  assert.equal(r.contour.cells+r.contour.keys,0)
  assert.equal(r.contour.breaches,+(mode!=='none'))
 }
})
test('Двенадцать особых ответов · проверка условия, цены, оплаты и одной доставки при переходе',()=>{
 let delivered=0
 const prepare=[
  r=>r.contour.flags.push('filter'),r=>r.contour.flags.push('lamps'),r=>r.contour.cells=1,
  r=>r.contour.flags.push('hoist'),r=>r.contour.flags.push('memory'),r=>r.mods=['plate'],
  r=>r.contour.shelter=1,r=>r.stats.perfect=2,r=>r.contour.grid=-1,r=>r.log.push(fragments[0]),r=>r.contour.keys=1,r=>r.stats.quick=3]
 for(const [j,e]of newSignals.entries()){
  const r=start('РАЗВИЛКА','sniper','rifle')
  r.contour.cells=0
  r.stage='event';r.sector=e.sector??0;r.depth=3;r.node={kind:e.kind,id:'3-0',depth:3};r.event=e.id;r.credits=600;r.hp=maxHP(r);r.find='capacitor'
  if(j!==1){
   assert.equal(replies(r,e).length,2,e.name)
   assert.equal(chooseEvent(r,2),false)
  }
  prepare[j](r)
  assert.equal(replies(r,e).length,3,e.name)
  const [label,z]=replies(r,e)[2]
  const before=structuredClone(r)
  assert.equal(chooseEvent(r,2),true)
  assert.equal(r.credits,before.credits+(z.c||0)+(z.h>0?22:0))
  assert.equal(r.log.at(-1)[1],label)
  assert.ok(r.contour.changes.some(([,who])=>who===e.name))
  if(z.flow.ship){
   delivered++;assert.equal(r.contour.deliveries.length,1)
   const a=[r.parts,r.credits,r.contour.cells]
   r.depth=7;r.node={kind:'boss',id:'7-0',depth:7}
   advance(r)
   assert.equal(r.contour.deliveries.length,0)
   if(z.flow.ship==='crate')assert.deepEqual([r.parts,r.credits],[a[0]+4,a[1]+125])
   if(z.flow.ship==='coil')assert.equal(r.contour.cells,a[2]+2)
   const once=[r.parts,r.credits,r.contour.cells];r.depth=7;advance(r)
   assert.deepEqual([r.parts,r.credits,r.contour.cells],once)
  }
 }
 assert.ok(delivered>=4)
})
