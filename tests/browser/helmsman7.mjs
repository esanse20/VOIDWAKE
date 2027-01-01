// Runs in the tab as a reader, never as the game clock. holdPosition is
// supplied by the Node driver so both release folders can remain immutable.
// This pilot never writes to g, the stage, the profile or the RNG.
export async function pilotAt60(holdPosition){
 const {deliberate,chooseNode,gain}=await import('./tests/choices.js')
 const {steering}=await import('./tests/fieldwork.js')
 const {options,outcome,allowed,maxHP}=await import('./src/run.js')
 const {events}=await import('./data/events.js')
 const {yaw}=await import('./src/view.js')
 const {g,stage}=qa
 const slot=(await import('./src/save.js')).key
 const available=id=>!!document.querySelector('[data-a="'+id+'"]:not(:disabled)')
 let old=null,move,loops,home,centre,clock,prev,stalled,back,contact,kills,retry,escape
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 window.probeSave=()=>{
  const text=localStorage.getItem(slot),v=JSON.parse(text)
  return {length:text?.length||0,total:v.total,history:v.history.length,cleared:v.run?.cleared,stage:v.run?.stage,volatile:document.getElementById('game').hasAttribute('data-volatile'),ok:JSON.stringify(g.v)===text}
 }
 window.dive7=()=>{
  const {page,r,sim:s}=g,at=(r?.cleared??-1)+1
  const press=(...actions)=>({page,at,actions})
  if(page==='report'){
   const d=g.result
   return {page,win:d.win,gain:d.gain,seed:d.seed,bosses:d.bosses,time:d.time,sector:d.sector,cleared:d.cleared,source:d.source,role:d.role,ending:d.ending,slots:window.probeSave()}
  }
  if(page==='map'){
   const opts=options(r)
   const id=!r.cleared?opts.find(n=>n.kind==='battle').id:chooseNode(r,opts)[0]
   const list=[]
   if(maxHP(r)-r.hp>18&&available('repair'))list.push('repair')
   list.push('node:'+id,'enter')
   return press(...list)
  }
  if(page==='cargoChoice')return press('tradeIn:'+r.cargo.at(-1))
  if(page==='reward'){
   const id=[...r.offers].sort((a,b)=>gain(r,b)-gain(r,a))[0]
   return press(id?'take:'+id:'take')
  }
  if(page==='event'){
   const q=events.find(o=>o.id===r.event)
   const list=q.options.map((o,i)=>[i,outcome(r,o[1])]).filter(([,o])=>allowed(r,o))
   const score=o=>o.hp*.13+o.parts*.79+o.credits*.017+gain(r,o.mod)+(o.tech?6:0)+(o.ambush?-4:0)
   return press('answer:'+list.sort((a,b)=>score(b[1])-score(a[1]))[0][0])
  }
  if(page==='shop'){
   if(maxHP(r)-r.hp>24&&available('service'))return press('service')
   const goods=r.goods.filter(q=>!q.gun&&!q.closed&&!q.sold&&q.cost<=r.credits).sort((a,b)=>gain(r,b.id)-gain(r,a.id))
   if(goods.length&&gain(r,goods[0].id)>1.5)return press('buy:'+r.goods.indexOf(goods[0]))
   return press('next')
  }
  if(page==='repair')return press('answer:'+(maxHP(r)-r.hp<38?1:0))
  if(page==='failed')return press('next')
  if(page==='core')return press('end:0')
  if(page!=='battle')return {page}
  const p=s.p,h=s.world?.complex
  if(old!==s){
   old=s;move=steering(yaw);loops=0;clock=0;prev=null;stalled=0;back=null;contact=0;kills=-1;retry=0;escape=null
   home=s.start
   centre=h?.rooms.find(c=>c.k==='core')?.tiles.slice().sort((a,b)=>a.x*a.x+a.z*a.z-(b.x*b.x+b.z*b.z))[0]
  }
  let i=holdPosition(s,deliberate(s))
  // Return to the entrance and back four times after the first fight.
  // This includes latch resets in the same live WebGL scene.
  if(at===1&&s.complete&&loops<8&&home&&centre){
   if(dist(p,loops%2?centre:home)<1.17)loops++
   if(loops<8)i=s.toward(p,loops%2?centre:home)
  }
  // If a non-boss fight ceases to progress while using WASD, return
  // briefly to a visible walkable tile in the same compartment. In
  // particular, avoid chasing a moving target through a closed corner.
  if(!i.aim||s.complete||s.kind==='boss'||s.kills!==kills){
   kills=s.kills;contact=s.t;escape=null
  }else if(h&&s.t-contact>13){
   const choices=h.current.tiles.filter(q=>!s.blocked(q,p.r)&&dist(q,p)>2.7&&dist(q,p)<9)
   const q=choices.sort((a,b)=>dist(a,i.aim)-dist(b,i.aim))[retry%Math.max(choices.length,1)]
   if(q){escape={x:q.x,z:q.z,until:s.t+1.6};retry++}
   contact=s.t
  }
  if(escape&&escape.until>s.t&&dist(escape,p)>.5)Object.assign(i,s.toward(p,escape))
  // Release a key at a corner if the analog → WASD conversion pushes
  // against the same railing. This is a movement input, not a relocation.
  if(s.t>clock){
   if(prev&&dist(p,prev)<.2&&(i.x||i.z)&&!i.aim){
    stalled++
    const q=s.world?.tileAt(p.x,p.z)
    if(q)back={x:q.x,z:q.z,until:s.t+.32}
   }
   clock=s.t+1.23;prev={x:p.x,z:p.z}
  }
  if(back&&back.until>s.t&&dist(back,p)>.24)i=s.toward(p,back)
  const keys=[],tap=[]
  if(!p.death&&!s.leaving){
   const [x,z]=move(i)
   if(x)keys.push(x<0?'KeyA':'KeyD')
   if(z)keys.push(z<0?'KeyW':'KeyS')
  }
  if(!i.tapUse&&i.use&&(s.complete||s.peaceful||s.mission||s.items.some(q=>!q.used&&q!==s.target)))keys.push('KeyE')
  if(i.tapUse)tap.push('KeyE')
  if(i.fire)keys.push('KeyF')
  if(i.alt)keys.push('KeyC')
  if(p.charge>=100&&i.aim)tap.push('KeyR')
  if(i.reload)tap.push('KeyX')
  if(i.skill&&!p.cd&&p.energy>=28)tap.push('KeyQ')
  if(i.dash&&!p.dashCd)tap.push('Space')
  return {page,keys,tap,sector:s.sector,at,room:s.kind,task:s.task,t:+s.t.toFixed(2),hp:Math.ceil(p.hp),shots:s.shots,
   hurt:Math.ceil(s.received),kills:s.kills,doors:h?.changes||0,loops,stalled,retry,pos:[+p.x.toFixed(2),+p.z.toFixed(2)],
   safe:!!(s.complete||s.peaceful),lost:stage.gl.getContext().isContextLost()}
 }
 return slot
}
