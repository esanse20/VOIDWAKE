// No sample export. The worklet counts energy on the effects bus before
// reverb and compression. Its output and Chrome's test output are silent.
import {go,close,js,wait} from './chrome.mjs'
import {click,evaluate,at} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await go('?qa');await click('settings')
 await at('qa.bus.ctx?.state==="running"&&qa.bus.samples&&qa.bus.kit')
 assert.equal(await js('testOutputGain(qa.bus.ctx)'),0)
 await evaluate(async()=>{
   const a=qa.bus,c=a.ctx
   a.set({master:.55,music:0,ambient:0,sfx:.55})
   const code=`class Power extends AudioWorkletProcessor{
    constructor(){
     super();this.port.onmessage=()=>{
      this.port.postMessage([this.l,this.r,this.n,this.max,this.samples])
      this.reset()
     }
     this.reset()
    }
    reset(){this.l=this.r=this.n=this.max=this.samples=0}
    process(input){
     const x=input[0][0],y=input[0][1]||x
     if(!x)return true
     for(let i=0;i<x.length;i++){
      this.l+=x[i]*x[i];this.r+=y[i]*y[i]
      this.max=Math.max(this.max,Math.abs(x[i]),Math.abs(y[i]))
      if(Math.abs(x[i])+Math.abs(y[i])>1e-5)this.samples++
      this.n++
     }
     return true
    }
   };registerProcessor('power',Power)`
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   await c.audioWorklet.addModule(url)
   URL.revokeObjectURL(url)
   const meter=new AudioWorkletNode(c,'power',{channelCount:2,channelCountMode:'explicit'})
   a.fx.connect(meter).connect(c.destination)
   window.readPower=()=>new Promise(resolve=>{
    meter.port.onmessage=e=>resolve(e.data);meter.port.postMessage('get')
   })
   const {localSound}=await import('./src/audio.js')
   window.locate=(x,z=0)=>localSound({x,z},{x:0,z:0})
 })
 await wait(600)
 const trials=[['seal',-7,5],['seal',7,5],['seal',0,5],['seal',0,5,21],
  ...[-1.2,-.25,-.08,.08,.25,1.2].map(x=>['seal',x,5]),
  ...['metal','plate','fiber','ice','spore'].map(n=>['hit',0,n]),
  ['terminal',0],['step',0],['monsterStep',-7],['tapping',0,'coil'],['dogs',5,5],
  ...Array.from({length:6},(_,i)=>['hatch',0,i])]
 const rows=[]
 for(const [name,x,variant,z=0] of trials){
   const info=await evaluate(async(name,x,variant,z)=>{
    const a=qa.bus
    await readPower()
    const space=locate(x,z)
    a.play(name,space,variant)
    const voices=a.voices
    const end=performance.now()+3600
    while(a.voices&&performance.now()<end)await new Promise(r=>setTimeout(r,25))
    await new Promise(r=>setTimeout(r,60))
    const [left,right,total,peak,active]=await readPower()
    return {name,x,z,variant,space,voices,left,right,total,peak,active,cleared:a.cleared}
   },name,x,variant,z)
   rows.push(info)
   console.log('FX',JSON.stringify(info))
   assert.ok(info.voices>=1&&info.active>200&&info.peak>.001&&info.left>0&&info.right>0&&!info.cleared,name)
 }
 assert.ok(rows[0].left>rows[0].right*3&&rows[1].right>rows[1].left*3)
 assert.ok(Math.abs(rows[0].left/rows[1].right-1)<.01)
 const energy=({left,right})=>left+right
 assert.ok(Math.abs(energy(rows[3])/energy(rows[2])-rows[3].space.gain**2)<.01)
 for(const row of rows.filter(r=>r.name==='seal')){
  assert.ok(Math.abs(energy(row)/energy(rows[2])-row.space.gain**2)<.01,'constant power '+row.x)
 }
 const motors=rows.slice(-6).map(row=>row.active)
 assert.equal(new Set(motors).size,6)
 assert.equal(Math.max(...motors),motors[5])
 assert.ok(Math.max(motors[0],motors[1],motors[3])<Math.min(motors[2],motors[4],motors[5]))
 const test=await evaluate(()=>{
  const a=qa.bus,fill=id=>{for(let i=0;i<32;i++){a.last.clear();a.play(id)}return a.voices}
  return [fill('step'),fill('rifle'),fill('warn'),fill('seal'),testOutputGain(a.ctx)]
 })
 assert.deepEqual(test,[18,24,28,28,0])
 await at('qa.bus.voices===0')
 console.log('PASS',rows.length,'local stereo measurements, warning reserve, voice release and silent sink',test)
}finally{await close()}
