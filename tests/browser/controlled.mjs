// This function runs inside a temporary Chrome tab (?qa) via CDP.
// Step the actual engine with the same input whether a frame is drawn or not.
export async function setupControlled(){
 const req=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>f.name==='frame'?0:req(f)
 await new Promise(resolve=>req(()=>req(resolve)))
 const {g,stage,go,tick}=qa
 const {start}=await import('./src/run.js')
 const {encounter}=await import('./src/sim.js')
 const {pilot}=await import('./tests/pilot.js')
 const {refresh}=await import('./src/ui.js')
 const {roles,weapons}=await import('./data/gear.js')
 const v=g.v,cfg=v.settings
 let n=0,s,plan,input
 g.muted=true;g.testing=false
 function preset(quality,reduce=false,particles=2){
  Object.assign(cfg,{quality,shake:0,reduce,particles})
  stage.resize(quality)
 }
 async function startRoom(p){
  go('home')
  n=0;plan=p
  preset(p.quality??1,p.reduce??false,p.particles??2)
  const {seed,role,weapon,sector,kind='boss',level=0,mods=[],charge=100}=p
  const depth=kind==='boss'?7:3
  const node=p.node??{kind,id:kind==='boss'?'7-0':'3-2',depth,task:kind==='boss'?'boss':'clear'}
  const r=start(seed,role,weapon,0,p.legacy?{legacy:true}:p.specialty?{specialty:p.specialty}:{})
  Object.assign(r,{stage:'battle',sector,depth,node,mods:mods.slice(),difficulty:level,charge})
  if(p.infected)r.infected=true
  if(p.condition)Object.assign(r.contour,p.condition)
  s=g.sim=encounter(r,()=>{})
  go('battle')
  await document.fonts.ready
  await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))
  return {seed,role,weapon,sector,kind,level,mods,charge}
 }
 function step(){
  input=n<(plan.idle||0)?{}:pilot(s)
  input.res=n>=(plan.delay??0)
  tick(s,input)
  n++
 }
 function paint(dt=1/60){
  stage.draw(s,dt,cfg)
  refresh(g,stage)
 }
 function advance(target,drawEvery=0){
  while(n<target&&!s.done){
   step()
   if(drawEvery&&(n%drawEvery===0||n===target))paint(drawEvery/60)
  }
  return n
 }
 async function settle(steps=1){
  for(let i=0;i<steps;i++)paint()
  await new Promise(ok=>setTimeout(ok,245))
  await document.fonts.ready
  paint()
  for(const a of document.getAnimations())if(Number.isFinite(a.effect?.getTiming().iterations))a.finish()
 }
 window.take={startRoom,advance,preset,step,paint,settle,get n(){return n},get input(){return input},get s(){return s}}
 return {roles:roles.map(x=>x.id),weapons:weapons.map(x=>x.id),version:document.querySelector('[name="application-version"]')?.content}
}
