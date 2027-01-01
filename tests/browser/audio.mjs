import {go,js,send,close,wait} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const check=(x,t)=>{assert.ok(x,t);console.log('PASS',t)}
const action=a=>js('qa.command('+JSON.stringify(a)+')')
const scene=async(track,air=null)=>{
 for(let j=0;j<52;j++){
  const ready=await js("!qa.bus.score.loading&&!qa.bus.ambience.loading")
  if(ready)break
  await wait(100)
 }
 await wait(1050)
 const r=await js("[qa.bus.score.track?.key,qa.bus.ambience.track?.key,qa.bus.score.live.size,qa.bus.ambience.live.size,qa.bus.paused,qa.bus.voices,qa.bus.name]")
 console.log('SOUND',r.join(' / '))
 assert.deepEqual(r.slice(0,4),[track,air,1,air?1:0])
}
const activation=async()=>{
 await send('Page.bringToFront')
 await js('qa.g.v.settings.master=.001;qa.render()')
 for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,button:'left',x:3,y:3,clickCount:1})
 await wait(430)
 await js(`(async()=>{
  const a=qa.bus,c=a.ctx
  // Monitor only our isolated game's output. Never capture the system or a microphone.
  a.master.disconnect()
  const src="class Tap extends AudioWorkletProcessor{process(input){const x=input[0][0];if(x)this.port.postMessage(x);return true}};registerProcessor('tap',Tap)"
  const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
  await c.audioWorklet.addModule(u);URL.revokeObjectURL(u)
  const tap=window.tap=new AudioWorkletNode(c,'tap')
  window.samples=[]
  tap.port.onmessage=e=>{if(window.recording)samples.push(e.data)}
  a.master.connect(tap).connect(c.destination)
  qa.g.v.settings.master=.68;qa.render()
 })()`)
}
try{
 await go('?qa')
 check(await js('!qa.bus.ctx'),'Без звука до первого действия')
 await activation();await scene('menu')
 check(await js('window.testOutputGain(qa.bus.ctx)===0'),'Тестовый выход Chrome заглушён')
 check(await js("qa.bus.ctx.state==='running'&&Math.abs(qa.bus.kit.duration-20)<.02&&Math.abs(qa.bus.samples.duration-52)<.02"),'Декодированы оба банка эффектов')
 const data=await js(`(async()=>{
  const a=qa.bus,files=['belt','mist','rift','grid','edge','boss','mother','remnant','heart','horizon','hangar','victory','menu','survey','breach','air-belt','air-mist','air-rift','air-grid','air-edge']
  const rows=[]
  for(const name of files){
   const f=await fetch('assets/audio/'+name+'.ogg')
   if(!f.ok)throw Error(name)
   const z=await a.ctx.decodeAudioData(await f.arrayBuffer()),d=z.getChannelData(0)
   let rms=0,peak=0
   for(let j=0;j<d.length;j++){rms+=d[j]**2;peak=Math.max(peak,Math.abs(d[j]))}
   rows.push([name,+z.duration.toFixed(3),+Math.sqrt(rms/d.length).toFixed(4),+peak.toFixed(4)])
  }
  return rows
 })()`)
 console.log('OGG',JSON.stringify(data))
 check(data.length===20&&data.every(([id,d,rms,peak])=>rms>.003&&d>5&&peak<1),'Двадцать непустых петель без отсечённых пиков')
 await action('new');await scene('hangar')
 await js("qa.g.c.seed='ЗВУК';qa.command('start')")
 await scene('belt','air-belt')
 await js("document.querySelector('.node.active [title=Зачистка]').click();qa.command('risk');qa.command('enter')")
 await scene('breach','air-belt')
 await js("window.src=qa.bus.score.track.src;qa.bus.play('lift')")
 check(await js('!qa.bus.cleared'),'Лифт не выключает музыку боя')
 for(let j=0;j<8;j++){await js("qa.go('pause',true);qa.command('resumeBattle')")}
 await js("qa.go('pause',true)");await wait(660)
 check(await js("qa.bus.paused&&qa.bus.music.gain.value<.1&&qa.bus.filter.frequency.value<1000&&src===qa.bus.score.track.src"),'Пауза приглушает тот же источник')
 await action('resumeBattle');await wait(630)
 check(await js("!qa.bus.paused&&qa.bus.music.gain.value>.3&&src===qa.bus.score.track.src&&qa.bus.score.live.size===1"),'После паузы играет одна дорожка')
 await action('home');await action('scout');await action('hike');await scene('survey','air-belt')
 await action('home')
 for(let j=0;j<5;j++){
  await js("qa.command('home');qa.command('lab');qa.g.c.boss="+JSON.stringify(['sentinel','mother','remnant','heart','horizon'][j])+";qa.command('start')")
  await scene(['boss','mother','remnant','heart','horizon'][j],['air-belt','air-mist','air-rift','air-grid','air-edge'][j])
 }
 await action('home')
 await js("for(let i=0;i<42;i++){qa.bus.scene(i%2?'boss':'breach',i%5);qa.bus.pause(i%3===0)}qa.bus.pause(false);qa.bus.scene('victory')")
 await scene('victory')
 // A silent, disconnected gain need not tick. Feed both channels a known probe signal.
 await js(`(()=>{
    const a=qa.bus
    const source=window.testTone=a.ctx.createConstantSource()
    source.offset.value=.013
    source.connect(a.fx);source.connect(a.air);source.start()
    a.set({sfx:0,music:.9,ambient:.34})
 })()`);await wait(965)
 console.log('FADER',await js('[qa.bus.ctx.state,qa.bus.ctx.currentTime,qa.bus.master.gain.value,qa.bus.fx.gain.value,qa.bus.music.gain.value,qa.bus.air.gain.value,qa.bus.paused,qa.bus.cleared]'))
 check(await js("qa.bus.fx.gain.value===0&&qa.bus.music.gain.value>.63&&Math.abs(qa.bus.air.gain.value-.0612)<.00001"),'Независимые регуляторы')
 await js("qa.bus.play('rifle')")
 check(await js('qa.bus.voices===0&&qa.bus.levels.sfx===0'),'При нуле новые звуки не воспроизводятся')
 await js('testTone.stop();testTone.disconnect()')
 await js("qa.bus.set({sfx:.72,music:0,ambient:0})");await wait(750)
 const captured=await js(`(async()=>{
  const a=qa.bus,{sounds}=await import('./src/audio.js')
  const ids=['blade','twins','hammer','rifle','arc','bio','rail','gravity','scatter','plasma','disc','load','latched','focus','crit','shatter','pair','ready','arrival','rupture','loss']
  const sleep=n=>new Promise(r=>setTimeout(r,n))
  const voices=[]
  window.recording=true
  for(const id of ids){a.play(id);voices.push(a.voices);await sleep(id==='plasma'?130:500)}
  await sleep(1030);window.recording=false
  const n=samples.reduce((n,x)=>n+x.length,0),b=new Float32Array(n)
  let off=0,peak=0,rms=0
  for(const block of samples){b.set(block,off);off+=block.length}
  const out=[]
  for(let i=0;i<b.length;i++){rms+=b[i]**2;peak=Math.max(peak,Math.abs(b[i]))}
  // Keep the 48/44.1 kHz PCM for an optional listening pass.
  const pcm=new Int16Array(n)
  for(let i=0;i<n;i++)pcm[i]=Math.round(b[i]*32767)
  const bytes=new Uint8Array(pcm.buffer)
  let raw=''
  for(let n=0;n<bytes.length;n+=20000)raw+=String.fromCharCode(...bytes.slice(n,n+20000))
  for(const id of Object.keys(sounds)){a.last.clear();a.play(id)}
  const peakVoices=a.voices
  for(let n=0;n<24;n++){a.last.clear();for(const id of Object.keys(sounds))a.play(id)}
  return {voices,peakVoices,cap:a.voices,rate:a.ctx.sampleRate,peak,rms:Math.sqrt(rms/n),loops:a.score.live.size,pcm:btoa(raw)}
 })()`)
 const {pcm,...proof}=captured;console.log('BUS',JSON.stringify(proof))
 writeFileSync('audition-'+proof.rate+'.pcm',Buffer.from(pcm,'base64'))
 check(captured.peak<1&&captured.rms>.01&&captured.voices.every(x=>x>0)&&captured.cap<=28&&captured.cap>20,'Сигналы 11 видов оружия и эффектов записаны, предел голосов соблюдён')
 await wait(3050)
 check(await js('qa.bus.voices===0&&!qa.bus.score.loading&&qa.bus.ambience.live.size===0'),'Короткие голоса освобождены')
 await js("qa.bus.set({master:0})");await wait(300)
 check(await js("qa.bus.master.gain.value===0"),'Общее отключение')
}finally{await close()}
