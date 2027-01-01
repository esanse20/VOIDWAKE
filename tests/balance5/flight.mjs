// Run actual fixed-step flights without UI or audio. A fresh, throw-away
// profile object is created for every trial. No reads from any player profile.
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {reference} from './control.mjs'
import {pilotExtension,mapAction,purchaseExtension,answerOptions,newConfig,settle,install,discard,chooseDoor,wrapUp} from './modern.mjs'

const round=v=>Math.round(v*1000)/1000
const add=(o,k,v=1)=>o[k]=(o[k]||0)+v
const entries=Object.entries

export async function engine(directory){
 const base=resolve(directory)
 const html=readFileSync(join(base,'index.html'),'utf8')
 const tag=html.match(/name="application-version" content="([^"]+)"/)?.[1]
 assert.ok(tag==='4.0'||tag==='5.0','Supply a local 4.0 or 5.0 directory')
 const game={tag,lib:key=>import(pathToFileURL(join(base,key+'.js')))}
 for(const k of ['data/gear','data/events','data/circuits','data/world','src/run','src/sim','src/room','src/discovery','src/salvage','src/workshop','src/save'])Object.assign(game,await game.lib(k))
 game.control=reference(game)
 game.modern=tag==='5.0'
 if(game.modern)await install(game)
 return game
}

// A conservative attribution. Count only attacks that had a matching object
// in the simulation. No inference about perception, clipping or human intent.
export function watchImpact(game,s){
 const born=new WeakMap()
 const retain=(key,array)=>{
  const raw=s[key]
  s[key]=(...args)=>{
   const n=s[array].length
   const result=raw(...args)
   for(let j=n;j<s[array].length;j++)born.set(s[array][j],s.t)
   return result
  }
 }
 retain('bullet','bullets');retain('warn','warns')
 const hurt=s.hurt
 let death
 s.hurt=(owner,amount,type)=>{
  const {p}=s
  if(p.death||p.dash||p.iframes||s.complete||s.peaceful)return hurt(owner,amount,type)
  const dot=type==='bullet'
  const matching=dot?s.bullets.filter(v=>!v.friend&&v.owner===owner&&v.time>0&&v.dmg===amount&&game.dist(p,v)<p.r+v.r):
   s.warns.filter(v=>v.owner===owner&&v.time<=0&&v.kind===type&&v.dmg===amount&&game.inside(v,p))
  const lead=matching.length?Math.min(...matching.map(v=>born.has(v)?s.t-born.get(v):0)):0
  const dash=round(p.dashCd),health=round(p.hp),shield=round(p.shield)
  const overlap=s.warns.filter(v=>v.time<=.5&&game.inside(v,p)).length
  const out=hurt(owner,amount,type)
  if(p.death)death={source:s.source||owner.name||'',type:type||'other',matched:matching.length,lead:round(lead),dash,health,shield,overlap}
  return out
 }
 return ()=>death
}

function eventChoice(game,r,trial,log){
 const {gain}=game.control
 const options=answerOptions(game,r)
 const value=o=>o.hp*.13+o.parts*.79+o.credits*.017+o.charge*.025+gain(r,o.mod)-gain(r,o.recycle)+(o.tech?6:0)+(o.ambush?-4:0)
 const rows=options.map((q,i)=>({i,o:game.outcome(r,q[1])})).filter(q=>game.allowed(r,q.o))
 const melt=rows.find(q=>q.o.recycle)
 if(melt)log.recycleAvailable++
 const next=trial.policy==='recycle'&&melt?melt:rows.filter(q=>trial.policy!=='keep'||!q.o.recycle)
    .sort((a,b)=>value(b.o)-value(a.o))[0]||rows[0]
 assert.ok(next,'no valid event '+r.event)
 if(next.o.recycle)log.recycled++
 log.events.push([r.cleared+1,r.event,next.i])
 return next.i
}

export function flight(game,trial){
 const {role,gun,level,seed,policy}=trial
 const {prepareRoute,chooseNode,gain}=game.control
 const safe=policy!=='breach'
 const control=safe?game.control.deliberate:game.control.pilot
 const saved=game.fresh()
 const config=newConfig(game,trial)
 const r=saved.run=game.start(seed,role,gun,level,config)
 // Availability of the base kit is controlled by the trial plan. No
 // research-only item is injected, and no free purchases are made.
 const first={credits:r.credits,parts:r.parts}
 const rig={},choices5=[]
 const ledger=[],map=[],doors=[],rooms=[],sectors=[],decisions=[],orders=[],shop=[],purchases=[]
 const attempts={},activations={},mounted={},used={},economy={recycleAvailable:0,recycled:0,events:[]}
 let rawActive=0,allTicks=0,death,misses=0,signals=0
 const record=(reason,id,perform)=>{
  const {credits,parts,hp}=r,at=r.cleared+1
  const ok=perform()
  const c=r.credits-credits,p=r.parts-parts
  if(c||p||r.hp!==hp||ok===true)ledger.push([at,reason,id||'',c,p,round(r.hp-hp)])
  assert.ok(Number.isFinite(r.credits)&&Number.isFinite(r.parts)&&r.credits>=0&&r.parts>=0,'balance '+reason)
  return ok
 }
 const purchase=(kind,id,act)=>{
  const depth=r.cleared+1
  if(!record(kind,id,act))return false
  purchases.push({kind,id,depth,equipped:false})
  return true
 }
 const trader=()=>{
  const costBefore=r.credits
  let heals=0
  while(game.maxHP(r)-r.hp>26&&record('service','',()=>game.service(r)))assert.ok(++heals<12)
  const best=r.goods.filter(o=>!o.sold&&!o.closed&&!o.gun&&o.cost<=r.credits)
      .sort((a,b)=>gain(r,b.id)-gain(r,a.id))[0]
  if(best&&gain(r,best.id)>1.5)purchase('module',best.id,()=>game.buy(r,r.goods.indexOf(best),discard(game,r)))
  const plans=game.plans(r).filter(o=>o.state==='match'&&o.shelf<0)
  const fit=plans.filter(o=>o.available).sort((a,b)=>gain(r,b.m.id)-gain(r,a.m.id))[0]
  const orderable=!!fit&&gain(r,fit.m.id)>2.7
  if(policy!=='shelf'&&orderable&&purchase('order',fit.m.id,()=>game.order(r,fit.c.id,discard(game,r))))orders.push([r.cleared+1,fit.m.id])
  purchaseExtension(game,r,trial,record,purchase)
  shop.push({at:r.cleared+1,heals,possible:plans.length,available:!!fit,useful:orderable,credits:costBefore,rest:r.credits})
  record('advance','shop',()=>game.advance(r))
 }
 const prize=()=>{
  const best=()=>[...r.offers].sort((a,b)=>gain(r,b)-gain(r,a))[0]
  let choice=best()
  const initial=[...r.offers]
  if(gain(r,choice)<3.15&&r.parts>5&&record('reroll','',()=>game.reroll(r)))choice=best()
  decisions.push([r.cleared+1,choice,initial,r.rolled?[...r.offers]:null])
  assert.ok(record('take',choice,()=>game.take(r,choice,discard(game,r))),'rejected offer '+choice)
 }
 while(r.stage==='map'&&r.cleared<40){
  const at=r.cleared+1,sector=r.sector
  const before=JSON.stringify(r.mods)
  record('fit','',()=>prepareRoute(r))
  mapAction(game,r,trial,record)
  const swapped=JSON.stringify(r.mods)!==before
  const opts=game.options(r)
  assert.ok(opts.length,'dead end')
  const [id,risk]=chooseNode(r,opts,!safe)
  const ruins=policy==='keep'||policy==='recycle'
  const pick=chooseDoor(game,r,trial,opts)||opts.find(n=>n.branch===(safe?'safe':'bold'))||(ruins&&opts.find(n=>n.kind==='ruin'))||opts.find(n=>n.id===id)
  const special=pick.branch||pick.trial||''
  const red=game.canRisk(pick)&&!!risk
  record('enter',pick.id,()=>game.enter(r,pick.id,red))
  assert.ok(r.stage!=='map'&&r.node.id===pick.id,'Invalid route '+pick.id)
  const s=game.encounter(r),finalHit=watchImpact(game,s)
  const {kind,task}=s
  map.push(pick.id);doors.push([kind,task||'',special,Number(red)])
  if(!s.peaceful){
   for(const m of r.mods)add(used,m)
   for(const q of purchases)if(r.mods.includes(q.id))q.equipped=true
   for(const link of s.links)add(mounted,link.id)
   add(attempts,task||kind)
  }
  let f=0,active=0
  const specific=pilotExtension(game,s,trial,control)
  for(;!s.done&&f<240*60;f++){
   const input=specific?specific(s):control(s)
   const prev=s.t,playing=!s.complete&&!s.peaceful&&!s.p.death
   game.tick(s,input)
   if(playing)active+=s.t-prev
  }
  if(!s.done)throw Error('timeout '+JSON.stringify({seed,role,gun,level,policy,at,node:r.node,player:[s.p.x,s.p.z],complete:s.complete,door:s.door,left:s.items.filter(x=>!x.used).map(x=>[x.kind,x.x,x.z])}))
  assert.ok(['reward','failed','death','terminal'].includes(s.done),s.done)
  allTicks+=f;rawActive+=active
  if(s.done==='death')death=finalHit()||{source:s.source||'',type:'unknown',matched:0,lead:0}
  if(s.done==='failed')misses++
  for(const [key,value]of entries(s.stats.links))add(activations,key,value)
  if(game.modern){
   for(const [key,value]of entries(s.rig?.events||{}))add(rig,key,value)
   add(rig,'erased',s.rig?.erased||0)
   if(s.target?.powered)add(rig,'transfer:'+s.task)
   if(r.support)choices5.push([at,r.support,s.done,Number(!!s.rig?.rescue)])
  }
  record('bank','',()=>settle(game,r,s))
  if(s.done==='terminal'){
   r.visited=true;r.time+=s.t
   if(r.stage==='event'){
    const i=eventChoice(game,r,trial,economy)
    assert.ok(record('event',r.event,()=>game.chooseEvent(r,i,discard(game,r))))
   }else if(r.stage==='repair'){
    assert.ok(record('clinic','',()=>game.infirmary(r,game.maxHP(r)-r.hp<38)))
   }else{
    assert.equal(r.stage,'shop')
    trader()
   }
  }else{
   record('clear',task,()=>game.resolve(s))
   if(r.stage==='reward')prize()
   else if(r.stage==='failed')record('failure','',()=>game.advance(r))
  }
  if(r.stage==='map'){
   assert.equal(r.cleared,at)
   game.parse(JSON.stringify(saved))
  }
  const reason=s.done==='failed'?(s.mission?.reason||(s.target?.hp<=0?'target':s.t>=s.limit&&s.limit?'time':'other')):''
  rooms.push([at,round(s.t),round(active),s.done,Math.round(s.received),Math.round(s.p.hp),r.credits,r.parts,Number(swapped),reason])
  if(at%8===0&&s.done!=='death')sectors.push([sector+1,round(r.time),r.credits,r.parts,round(r.hp)])
  if(s.kind==='signal')signals++
 }
 assert.ok(['victory','death'].includes(r.stage),r.stage)
 for(const [i,key] of [[3,'credits'],[4,'parts']])assert.equal(first[key]+ledger.reduce((n,a)=>n+a[i],0),r[key],key+' drift')
 const report=game.finish(saved,r)
 game.parse(JSON.stringify(saved))
 assert.equal(report.win,!death)
 assert.equal(r.cleared+(death?1:0),rooms.length)
 if(report.win)assert.equal(report.bosses,5)
 assert.equal(report.time,Math.floor(r.time))
 return {...trial,version:game.tag,config,win:report.win,cleared:r.cleared,sec:round(r.time),fight:round(rawActive),allTicks,
  hp:round(r.hp),credits:r.credits,parts:r.parts,initial:first,kills:r.kills,received:r.received,mods:[...r.mods].sort(),cargo:r.cargo.length,
  tech:r.tech,pact:r.pact,perfect:report.stats.perfect,quick:report.stats.quick,resonance:report.stats.resonances,damage:r.dealt,
  map,doors,rooms,sectors,ledger,orders,shop,purchases,decisions,economy,attempts,misses,activations,mounted,used,signals,death,
  ...wrapUp(game,r,report,ledger,rig,choices5)}
}
