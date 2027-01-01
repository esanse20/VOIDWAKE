// Compare the bar over the projected mesh with its position in crowds.
// No changes to the game under test. Only regular enemy models are measured.
import {js,send,close,go,size} from './chrome.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {overlaps,sumFrames} from '../markers.js'
const cases=JSON.parse(readFileSync(new URL('../fixtures/marker-rooms.json',import.meta.url)))
async function mount(){
 const req=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>f.name==='frame'?0:req(f)
 await new Promise(resolve=>req(()=>req(resolve)))
 const {g,stage,go,tick}=qa
 const T=await import('./vendor/three.module.min.js')
 const {start}=await import('./src/run.js')
 const {encounter}=await import('./src/sim.js')
 const {pilot}=await import('./tests/pilot.js')
 const {refresh}=await import('./src/ui.js')
 const {previewMobState,mobBarHeight}=await import('./src/monsters.js')
 const {v}=g
 const settings={quality:1,shake:0,reduce:false,particles:2}
 const cfg=v.settings
 Object.assign(cfg,settings)
 g.muted=true;g.testing=false
 stage.resize(1)
 let n=0,s,lastDraw=0,current
 window.setPilot=async p=>{
   go('home')
   current=p;n=0;lastDraw=0
   const r=start(p.seed,p.role,p.weapon),sector=p.sector
   Object.assign(r,{stage:'battle',sector,depth:3,node:p.node,mods:p.mods.slice(),difficulty:p.level})
   s=g.sim=encounter(r,()=>{})
   go('battle')
   await document.fonts.ready
   await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))
   return {seed:p.seed,sector,stage:s.kind,mods:r.mods,settings,role:p.role,weapon:p.weapon,idle:p.idle,level:p.level}
 }
 const ids=new WeakMap()
 let next=1
 const screen=new T.Vector3(),probe=stage.camera.clone()
 window.labelsTest=target=>{
  const frames=[]
  while(n<target&&!s.done){
   tick(s,n<current.idle?{}:pilot(s));n++
   if(n<target-190&&n%20!==0)continue
   stage.draw(s,(n-lastDraw)/60,cfg);lastDraw=n
   if(n<target-190)continue
   const cam=stage.camera,rows=[],indices={}
   probe.copy(cam)
   const bars=stage.fx.filter(m=>m.visible&&m.renderOrder===3&&m.geometry.type==='PlaneGeometry'&&m.material.color.getHex()===0x0c1118)
   let k=0
   for(const e of s.enemies){
    const i=indices[e.type]||0
    indices[e.type]=i+1
    if(e.boss||e.death||e.hp>=e.max)continue
    const model=stage.actorPool.get(e.type)[i],bar=bars[k++]
    if(!bar)throw Error('missing bar '+e.type+' '+n+' '+bars.length)
    const raw=mobBarHeight(e,model,probe)
    const h=model.position.y+raw
    screen.set(e.x,h,e.z).project(cam)
    const A=(1-screen.y)*innerHeight/2,baseX=(screen.x+1)*innerWidth/2
    screen.set(e.x,h,e.z).applyMatrix4(cam.matrixWorldInverse)
    const baseDep=cam.isPerspectiveCamera?-screen.z:1
    const baseW=cam.projectionMatrix.elements[0]*innerWidth*.5/baseDep
    const baseH=cam.projectionMatrix.elements[5]*innerHeight*.048/baseDep
    screen.copy(bar.position).applyMatrix4(cam.matrixWorldInverse)
    const dep=cam.isPerspectiveCamera?-screen.z:1
    const width=cam.projectionMatrix.elements[0]*innerWidth*.5/dep
    const height=cam.projectionMatrix.elements[5]*innerHeight*.048/dep
    screen.copy(bar.position).project(cam)
    const x=(screen.x+1)*innerWidth/2,y=(1-screen.y)*innerHeight/2
    if(x<0||x>innerWidth||y<0||y>innerHeight)continue
    if(!ids.has(e))ids.set(e,next++)
    rows.push({id:ids.get(e),type:e.type,width,height,x,y,base:A,baseX,baseW,baseH})
   }
   frames.push({n,rows})
  }
  refresh(g,stage)
  return frames
 }
 window.readyFrame=async()=>{
  await new Promise(ok=>setTimeout(ok,255))
  stage.gl.render(stage.root,stage.camera)
  for(const a of document.getAnimations())if(Number.isFinite(a.effect?.getTiming().iterations))a.finish()
 }
 return previewMobState?4:3
}

try{
 await size(1600,900)
 const records=[]
 for(const camera of [0,2,3]){
  await go('?qa')
  await js('qa.stage.setCamera('+camera+')')
  assert.equal(await js('('+mount.toString()+')()'),4)
  const base=[],live=[]
  for(const plan of cases){
   await js('setPilot('+JSON.stringify(plan)+')')
   const moments=await js('labelsTest('+plan.tick+')')
   if(camera===0){
    await js('readyFrame()')
    const {data}=await send('Page.captureScreenshot',{format:'png'})
    writeFileSync(plan.seed+'.png',Buffer.from(data,'base64'))
   }
   moments.push(...await js('labelsTest('+(plan.tick+140)+')'))
   base.push(overlaps(moments,true))
   live.push(overlaps(moments))
  }
  const standalone=sumFrames(base),stacked=sumFrames(live)
  records.push({camera,standalone,stacked})
  console.log(JSON.stringify(records.at(-1)))
  assert.equal(stacked.frames,3972)
  assert.ok(stacked.heavy<standalone.heavy*.24)
  assert.ok(stacked.range[0]>=-2.1&&stacked.range[1]<20.01)
  assert.ok(stacked.move<3.81)
 }
 writeFileSync('markers.json',JSON.stringify(records,null,2))
}finally{await close()}
