// This function also runs against the prior release. There is no dependency
// on developer mode. Use only in a dedicated timing pass, outside FPS runs.
export function collectFrameCosts(){
 const native=requestAnimationFrame.bind(window),gl=qa.stage.gl.getContext()
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 let list=[],cpu=[],gpu=[],enabled=false,frames=0,invalid=0
 const clear=()=>{for(const q of list)gl.deleteQuery(q);list=[]}
 function drain(){
  if(!ext)return
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)){clear();invalid++;return}
  while(list.length&&gl.getQueryParameter(list[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=list.shift()
   const dt=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
   gl.deleteQuery(q)
   if(Number.isFinite(dt)&&dt>0&&dt<1e3)gpu.push(dt)
   else invalid++
  }
 }
 window.requestAnimationFrame=cb=>native(cb.name!=='frame'?cb:t=>{
   if(!enabled)return cb(t)
   const poll=ext&&frames++%4===0
   if(poll)drain()
   const q=poll&&list.length<6?gl.createQuery():null
   if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
   const at=performance.now()
   try{return cb(t)}
   finally{
    cpu.push(performance.now()-at)
    if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);list.push(q)}
   }
 })
 const stats=values=>{
  const n=values.length
  if(!n)return null
  const sorted=[...values].sort((a,b)=>a-b)
  const round=x=>+x.toFixed(3)
  return {n,mean:round(sorted.reduce((a,b)=>a+b)/n),p50:round(sorted[Math.floor(n*.5)]),p95:round(sorted[Math.floor(n*.95)]),max:round(sorted[n-1])}
 }
 window.frameCosts={
  begin(){clear();cpu=[];gpu=[];frames=invalid=0;enabled=true},
  end(){
   enabled=false;drain()
   const result={jsMs:stats(cpu),gpuMs:stats(gpu),disjointOrInvalid:invalid,pending:list.length}
   clear()
   return result
  }
 }
}
