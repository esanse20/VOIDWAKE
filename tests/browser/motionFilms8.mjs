import {go,close,size,send,shot,js} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await size(1366,850)
 await go('motion8/')
 assert.equal(await js("document.getElementById('clips').options.length"),12)
 for(let i=0;i<12;i++){
  const result=await js(`(async()=>{
    const v=document.querySelector('video')
    const until=async fn=>{const end=performance.now()+3600;while(!fn()){if(performance.now()>end)throw Error('Playback timeout '+v.currentSrc);await new Promise(r=>setTimeout(r,36))}}
    if(${i})document.querySelector('#next').click()
    await until(()=>v.readyState>=2)
    if(v.paused)document.querySelector('#toggle').click()
    await until(()=>v.currentTime>.048)
    const seek=document.querySelector('#seek')
    seek.value=${i>9?51:29}
    const expected=(Number(seek.value)+.05)/30
    seek.dispatchEvent(new Event('input'))
    await until(()=>!v.seeking&&Math.abs(v.currentTime-expected)<.01)
    const c=document.createElement('canvas'),ctx=c.getContext('2d')
    c.width=1152;c.height=480;ctx.drawImage(v,0,0)
    const raw=ctx.getImageData(0,0,c.width,c.height).data
    let changed=0,light=0
    for(let y=0;y<480;y+=2)for(let x=0;x<576;x+=2){
     const idx=(1152*y+x)*4
     if(Math.abs(raw[idx+1]-raw[idx+1+576*4])>24)changed++
     if(raw[idx+1]>100)light++
    }
    return {duration:v.duration,width:v.videoWidth,height:v.videoHeight,muted:v.muted,closed:v.paused,index:document.querySelector('#clips').selectedIndex,changed,light}
  })()`)
  console.log('Film',i,JSON.stringify(result))
  assert.equal(result.index,i)
  assert.ok(result.duration===3&&result.width===1152&&result.height===480&&result.muted&&result.closed)
  assert.ok(result.changed>30&&result.light>80)
  if([0,1,10].includes(i))await shot('motion-'+i+'.png')
 }
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await size(850,740)
 await go('motion8/index.html')
 assert.ok(await js("document.querySelector('video').paused"))
 for(const [w,h] of [[1440,810],[1024,768],[640,480],[375,800]]){
  await size(w,h)
  assert.ok(await js('document.body.scrollWidth<=innerWidth'),String(w))
 }
 console.log('PASS 12 silent pairs, seeks, reduced motion, viewport width')
}finally{await close()}
