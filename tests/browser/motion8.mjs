// Fixed 60 Hz simulation, 30 Hz recording, clock-independent. Run the same
// suite in an isolated copy of 7.0 and in 8.0. All images stay in the QA temp dir.
import {go,close,size,js} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const record=process.argv.includes('--record')
async function rig(){
 const {roles}=await import('./data/gear.js')
 const {showcase,runningOffset}=await import('./src/showcase.js')
 const {encounter,tick}=await import('./src/sim.js')
 const {start}=await import('./src/run.js')
 const {stage,g}=qa
 take.preset(1)
 const panel=document.createElement('canvas'),ctx=panel.getContext('2d',{alpha:false})
 panel.width=576;panel.height=480
 const read=()=>{
  const gl=stage.gl,c=gl.domElement
  if(gl.getContext().isContextLost()||c.width!==960||c.height!==540)throw Error('Incorrect capture size')
  // Only crop, no change to camera settings or perspective.
  ctx.drawImage(c,192,30,576,480,0,0,576,480)
  return panel.toDataURL('image/png').split(',')[1]
 }
 let s,subject,stats
 const idToTilt={blade:.47,twins:.52,hammer:.49,arc:-.27,disc:-.58}
 window.exhibit={
   init(id,field){
    const role=roles.find(a=>a.id===id),weapon=role.weapon
    const turn=runningOffset?0:-1.05-(idToTilt[weapon]??-.4)
    subject={role:id,weapon,turn,pose:1}
    stats={id,weapon,speed:role.speed,field,frames:0,log:[],changes:0}
    if(field){
     // Both editions use one and the same saved layout and seed.
     const r=start('ШЛЮЗ-8',id,weapon,0)
     s=encounter(Object.assign(r,{stage:'battle',edition:7,sector:0,depth:0,node:{kind:'battle',id:'0-0',depth:0,task:'clear'}}))
    }
   },
   frame(n,save){
    const {field,log}=stats
    if(field){
     for(let i=2*n;i<2*n+2;i++){
      const p=s.p
      tick(s,{x:i>125&&i<161?.86:0,z:i<135?-1:i<161?.5:0,aim:{x:p.x+.3,z:p.z-4},fire:i>120&&i<150,dash:i===52})
     }
     stage.draw(s,1/30,g.v.settings)
     stats.changes=s.world.complex.changes
     log.push([s.p.x,s.p.z,s.p.a,s.p.dash,s.p.attack,...stage.camera.position.toArray()])
    }else{
     // Centre the run without overriding showcase's camera, breathing light or contacts.
     showcase(stage,subject,1/30,n/30,{reduce:false})
     const d=stage.display,m=d.model
     const root=m.getObjectByName('root'),ankle=m.getObjectByName('ankle1')
     log.push([m.rotation.y,d.camera.fov,...d.camera.position.toArray(),...root.position.toArray(),...ankle.quaternion.toArray()])
    }
    stats.frames++
    return save?read():null
   },
   reduced(){
    const snapshots=[]
    for(let i=0;i<6;i++){
     showcase(stage,{role:'marrow',weapon:'bio',turn:0,pose:1},1/60,i/60,{reduce:true})
     const pose=[]
     stage.display.model.traverseVisible(node=>pose.push(...node.matrixWorld.elements))
     snapshots.push(pose)
    }
    return snapshots.every(pose=>pose.every((v,k)=>Number.isFinite(v)&&v===snapshots[0][k]))
   },
   stats(){return stats}
 }
 return roles.map(r=>r.id)
}
try{
 await size(960,540,1)
 await go('?qa')
 const info=await js('('+setupControlled.toString()+')()')
 const ids=await js('('+rig.toString()+')()')
 assert.equal(ids.length,10)
 const list=[]
 for(const field of [false,true])for(const id of field?['ghost','titan']:ids){
  const key=(field?'deck-':'bay-')+id
  mkdirSync(key)
  await js('exhibit.init('+JSON.stringify(id)+','+field+')')
  const count=record||field?90:18
  for(let n=0;n<count;n++){
   const save=record||n===9
   const frame=await js('exhibit.frame('+n+','+save+')')
   if(save){
    const png=Buffer.from(frame,'base64')
    assert.ok(png.length>14000,'Empty frame '+key+' '+n)
    writeFileSync(key+'/'+String(n).padStart(3,'0')+'.png',png)
   }
  }
  const row=await js('exhibit.stats()')
  assert.equal(row.frames,count)
  assert.ok(row.log.flat().every(Number.isFinite))
  if(field)assert.equal(row.changes,1,'Expected a pressure door crossing')
  else assert.ok(new Set(row.log.map(p=>p[6])).size>10,'No visible stride')
  list.push(row)
  console.log('PASS',key,count)
 }
 if(info.version==='8.0')assert.ok(await js('exhibit.reduced()'),'Reduced movement must hold a single pose')
 writeFileSync('clips.json',JSON.stringify({version:info.version,window:[960,540,1],quality:1,hz:30,list})+'\n')
 assert.ok(await js('!qa.bus.ctx||testOutputGain(qa.bus.ctx)===0'))
}finally{await close()}
