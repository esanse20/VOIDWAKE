// Extra probe. Instrumented timings are never pooled with FPS runs.
// Counters identify CPU-side waits around material linking and uploads.
// No polling for GPU completion and no readback of WebGL frames.
export function meter(){
 const {stage}=qa,renderer=stage.gl,ctx=renderer.getContext()
 const cost=performance.now.bind(performance),round=v=>+v.toFixed(2)
 let totals=null,rendered=0
 const names=['linkProgram','compileShader','getProgramParameter','getShaderParameter','getActiveUniform','getUniformLocation','getAttribLocation',
  'texSubImage2D','texImage2D','texStorage2D','bufferData','bufferSubData','generateMipmap','drawElements','drawArrays','drawElementsInstanced','uniformMatrix4fv','bindVertexArray']
 for(const name of names){
  const orig=ctx[name]
  ctx[name]=function(...args){
   if(!totals)return orig.apply(this,args)
   const start=cost(),value=orig.apply(this,args)
   const elapsed=cost()-start
   const item=totals[name]??={n:0,ms:0,max:0}
   item.n++;item.ms+=elapsed;item.max=Math.max(item.max,elapsed)
   if(name==='texSubImage2D'||name==='texImage2D'){
    const image=args.at(-1),id=image?.constructor?.name
    if(image?.width)item.images=(item.images||[]).concat([[id,image.width,image.height,round(elapsed)]])
   }
   return value
  }
 }
 const render=renderer.render
 renderer.render=function(...args){
  const start=cost(),result=render.apply(this,args)
  rendered+=cost()-start
  return result
 }
 const draw=stage.draw
 const keys=new Set(renderer.info.programs.map(pr=>pr.id))
 window.glReport7={warmed:stage.warmed?.size||0,initial:keys.size,depth:renderer.info.programs.filter(p=>p.type==='MeshDepthMaterial').map(p=>p.cacheKey),measures:[]}
 stage.draw=function(s,...args){
  totals={};rendered=0
  const start=cost(),r=draw.call(this,s,...args),wall=cost()-start
  const programs=[]
  for(const p of renderer.info.programs)if(!keys.has(p.id)){
   keys.add(p.id)
   const params=(p.cacheKey||'').split(',')
   programs.push([p.name,p.type,(p.type==='MeshDepthMaterial'?params:params.slice(-6)).map(k=>k.slice(0,40))])
  }
  if(wall>6||programs.length||totals.texSubImage2D||totals.texImage2D){
   const ticks=Object.entries(totals).filter(([k,m])=>m.ms>.15||k.includes('Image')).map(([name,v])=>[name,v.n,round(v.ms),round(v.max),v.images])
   glReport7.measures.push({s:s.sector,room:s.kind,time:round(s.t),cell:s.world?.complex?.current?.id||'',wall:round(wall),dispatch:round(rendered),programs,ticks})
  }
  totals=null
  return r
 }
}
