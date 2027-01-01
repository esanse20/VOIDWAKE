// GPU timers are optional. Never force a synchronous readback for a missing metric.
export function gpuTimer(renderer){
 const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 let current=null,last=null
 const pending=[]
 function consume(){
   if(!ext)return
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
     for(const q of pending)gl.deleteQuery(q)
     pending.length=0;last=null;return
   }
   while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
    const q=pending.shift(),v=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
    gl.deleteQuery(q)
    if(v>0&&v<1000)last=v
   }
 }
 return {
  available:!!ext,
  begin(){
   if(!ext||current)return
   consume()
   if(pending.length>4)return
   const q=gl.createQuery()
   if(q){current=q;gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
  },
  end(){
   if(current){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(current);current=null}
   return last
  },
  dispose(){
   if(current){gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(current);current=null}
   for(const q of pending)gl.deleteQuery(q)
   pending.length=0
  }
 }
}
export function instruments(stage,report){
 const timer=gpuTimer(stage.gl)
 let start,begin,frames=0,ms=0,gpu=0,measured=0
 return {
  reset(){frames=ms=gpu=measured=0;begin=performance.now()},
  start(){start=performance.now();if(!begin)begin=start;timer.begin()},
  end(s){
   if(!start)return
   const now=performance.now(),g=timer.end()
   if(g){gpu+=g;measured++}
   ms+=now-start;start=0;frames++
   if(now-begin<450)return
   const {render:r,memory:m}=stage.gl.info
   report({fps:Math.round(1000*frames/(now-begin)),cpu:(ms/frames).toFixed(2),gpu:measured?(gpu/measured).toFixed(2):'—',draws:r.calls,tri:r.triangles,
    geo:m.geometries,tex:m.textures,heap:performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1):'—',
    units:s.enemies.length,bullet:s.bullets.length,fx:s.effects.length,zone:s.zones.length,warn:s.warns.length})
   frames=ms=gpu=measured=0;begin=now
  },
  dispose(){timer.dispose()}
 }
}
