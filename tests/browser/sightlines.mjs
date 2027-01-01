// A pair of depth tests per pose. Render the same opaque hero mask against
// clear depth and then against the actual deck's depth, including cutaway GLSL.
// No keys, save data or simulation clocks are changed by the measurement.
import {go,js,shot,size,close} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await size(1280,720)
 await go('?qa')
 const specs=await js(`(async()=>{
  const T=await import('./vendor/three.module.min.js')
  const {start}=await import('./src/run.js')
  const {encounter}=await import('./src/sim.js')
  const {planCount}=await import('./src/world.js')
  const {useSite}=await import('./src/discovery.js')
  const {yaw}=await import('./src/view.js')
  const {localize}=await import('./src/compartments.js')
  const {g,stage}=qa
  const gl=stage.gl,cam=stage.camera,config={...g.v.settings,reduce:true}
  const target=new T.WebGLRenderTarget(512,288,{depthBuffer:true})
  const width=112,bytes=new Uint8Array(width*width*4)
  const suit=new T.MeshBasicMaterial({color:0xff0000,fog:false,toneMapped:false})
  const helmet=new T.MeshBasicMaterial({color:0x00ff00,fog:false,toneMapped:false})
  const plans=new Set(),cases=[],kinds=['shop','repair','signal','anomaly','cache','ruin']
  const load=(n,kind)=>{
    const r=start('ВИД-'+n,'vanguard','blade')
    r.depth=3;r.sector=n%5;r.stage='battle'
    r.node=kind==='boss'?{kind,id:'7-0',depth:7,task:'boss'}:kind==='vault'?{kind,id:'vault',depth:0}:{kind,id:'3-2',depth:3,task:kind==='elite'?'clear':undefined}
    const s=encounter(r)
    s.tutorial=false;s.t=3.8
    if(s.world){
     const cache=s.world.sites.find(v=>v.kind==='cache')
     cache.locked=false
     Object.assign(s.p,{x:cache.x,z:cache.z+1.21})
     localize(s)
     useSite(s,{use:true})
     if(!s.world.echo||s.blocked(s.world.express,s.p.r))throw Error('Missing annex')
     s.effects.length=0
    }
    return s
  }
  for(const kind of kinds){
   const n=20+cases.length,s=load(n,kind)
   cases.push([n,kind]);plans.add(s.world.id)
  }
  for(let n=0;plans.size<planCount&&n<500;n++){
    const s=load(n,'elite'),id=s.world.id
    if(plans.has(id))continue
    plans.add(id);cases.push([n,'elite'])
  }
  if(plans.size!==planCount)throw Error('Missing layout')
  for(let i=0;i<5;i++)cases.push([30+i,'vault'],[40+i,'boss'])
  qa.g.page='frame'
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  const poses=s=>{
    const w=s.world,targets=[]
    const probe=(x,z,style)=>{
     if(!s.blocked({x,z},s.p.r))targets.push({x,z,style})
    }
    const edge=w?w.exit:{x:0,z:3-s.h}
    for(const ox of [-2.54,-2,-1,.02,1,2,2.54])probe(edge.x+ox,edge.z-2.57,'sill')
    for(const o of s.obstacles){
     const r=o.r+s.p.r+.03
     probe(o.x-dx*r,o.z-dz*r,o.fixture?'prop':'column')
    }
    if(!w){
     for(const side of [-1,1]){
      for(let x=-s.w+.47;x<s.w-.42;x+=.92)probe(x,side*(s.h-.43),'perimeter')
      for(let z=-s.h+.46;z<s.h-.42;z+=.92)probe(side*(s.w-.43),z,'perimeter')
     }
     if(s.peaceful){
      for(const r of [-1.4,-.78,-.23,0,.22,.79,1.3,1.91,2.52,3.05]){
       for(const off of [-.89,0,.89])probe(-dx*r+dz*off,s.terminal.z-dz*r-dx*off,'vault')
      }
     }
     return targets
    }
    for(const t of w.tiles){
     const choices=[]
     for(const ox of [-2.32,0,2.32])for(const oz of [-2.32,0,2.32]){
      const x=t.x+ox,z=t.z+oz
      if(s.blocked({x,z},s.p.r||.54))continue
      const floor=w.floor(x,z)
      let hazard=-8
      for(let d=.8;d<9;d+=.42){
       const X=x+d*dx,Z=z+d*dz
       if(w.tileAt(X,Z))hazard=Math.max(hazard,w.floor(X,Z)-floor-d*.87)
      }
      for(const o of s.obstacles){
       const pos=(o.x-x)*dx+(o.z-z)*dz,side=Math.abs((o.x-x)*dz-(o.z-z)*dx)
       if(pos>0&&side<o.r+.38)hazard=Math.max(hazard,2.65-pos-side)
      }
      choices.push({x,z,hazard,style:t.style})
     }
     if(choices.length)targets.push(choices.sort((a,b)=>b.hazard-a.hazard)[0])
    }
    for(const v of [s.door,s.terminal,s.secret,...w.sites].filter(Boolean)){
     const x=v.x-dx*1.52,z=v.z-dz*1.52
     if(!w.tileAt(x,z)||s.blocked({x,z},s.p.r||.54))continue
     targets.push({x,z,style:v.kind||'point'})
    }
    return targets
  }
  const place=(s,p)=>{
    Object.assign(s.p,{x:p.x,z:p.z,a:Math.PI})
    localize(s)
    s.resetCamera=true
    stage.draw(s,.06,config)
  }
  const count=pos=>{
   const focus=stage.screen(pos.x,pos.z,1)
   const clamp=(n,max)=>Math.max(0,Math.min(max-width,Math.round(n*max-width/2)))
   gl.readRenderTargetPixels(target,clamp(focus.x,target.width),clamp(1-focus.y,target.height),width,width,bytes)
   let h=0,b=0
   for(let j=0;j<bytes.length;j+=4){
     if(bytes[j]>128)b++
     if(bytes[j+1]>128)h++
   }
   return {helmet:h,body:b+h}
  }
  window.visibleAt=(n,kind,p)=>{
    const s=g.sim=load(n,kind)
    qa.go('battle');g.page='frame';place(s,p)
    return [s.world?.id,p]
  }
  window.sight=(n,kind)=>{
    const s=load(n,kind),w=s.world,checks=[],points=poses(s)
    const shadows=gl.shadowMap.enabled
    try{
     gl.shadowMap.enabled=false;gl.setRenderTarget(target)
     for(const pos of points){
      gl.autoClear=true
      place(s,pos)
      const player=stage.root.children.find(x=>x.visible&&x.name==='Экспедиционный костюм')
      if(!player)throw Error('No hero')
      const dummy=player.clone()
      dummy.traverse(x=>{if(x.isMesh)x.material=suit})
      dummy.getObjectByName('helmet').traverse(x=>{if(x.isMesh)x.material=helmet})
      const mask=new T.Scene()
      mask.add(dummy)
      gl.render(mask,cam)
      const reference=count(pos)
      if(reference.helmet<4||reference.body<80)throw Error('Empty pose '+JSON.stringify([pos,reference]))
      player.visible=false
      try{
       gl.render(stage.root,cam)
       gl.autoClear=false
       gl.clear(true,false,false)
       gl.render(mask,cam)
      }finally{player.visible=true}
      const visible=count(pos)
      checks.push({pos,body:+(visible.body/reference.body).toFixed(4),helmet:+(visible.helmet/reference.helmet).toFixed(4),reference,visible})
     }
    }finally{
     gl.autoClear=true;gl.shadowMap.enabled=shadows;gl.setRenderTarget(null)
    }
    const min=k=>checks.reduce((a,b)=>a[k]<b[k]?a:b)
    return {seed:'ВИД-'+n,sector:s.sector,plan:w?.id??null,kind,poses:points.length,annex:points.filter(v=>w?.tileAt(v.x,v.z)?.annex).length,
      minBody:min('body'),minHelmet:min('helmet'),occluded:checks.filter(q=>q.body<.70||q.helmet<.86).length,
      trouble:checks.filter(q=>q.body<.70||q.helmet<.86).map(q=>[q.pos.style,+q.pos.x.toFixed(2),+q.pos.z.toFixed(2),q.body,q.helmet])}
  }
  return cases
 })()`)
 let poses=0
 const list=[]
 for(const [n,kind] of specs){
  const r=await js(`sight(${n},"${kind}")`)
  poses+=r.poses
  list.push({...r,n})
  console.log(JSON.stringify(r))
 }
 for(const name of ['minHelmet','minBody']){
  const q=list.sort((a,b)=>a[name][name==='minBody'?'body':'helmet']-b[name][name==='minBody'?'body':'helmet'])[0]
  await js(`visibleAt(${q.n},"${q.kind}",${JSON.stringify(q[name].pos)})`)
  await shot(name+'.png')
 }
 const result={plans:new Set(list.map(q=>q.plan).filter(q=>q!==null)).size,scenes:list.length,poses,
  annex:list.reduce((n,r)=>n+r.annex,0),
  body:Math.min(...list.map(q=>q.minBody.body)),helmet:Math.min(...list.map(q=>q.minHelmet.helmet)),occluded:list.reduce((t,q)=>t+q.occluded,0)}
 console.log(JSON.stringify(result))
 assert.equal(result.plans,12)
 assert.ok(result.annex>=60)
 assert.equal(result.occluded,0)
}finally{await close()}
