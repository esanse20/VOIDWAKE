import {go,js,shot,size,wait,close} from './chrome.mjs'
import {click,evaluate,at} from './actions5.mjs'
import {roles} from '../../data/gear.js'
import assert from 'node:assert/strict'
try{
 await go('pilots6/index.html')
 const snapshot=await js('JSON.stringify(localStorage)')
 await click('_#roster a[href="#vanguard"]')
 await click('_[id=compare]')
 await at('!old.hidden&&past.complete&&subject.complete')
 await shot('comparison.png')
 await click('_[data-pose=rear]')
 await click('_#roster a[href="#cryo"]')
 await at('old.hidden&&subject.complete')
 await shot('new.png')
 const errors=await evaluate(async()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  const errors=[]
  for(const pilot of pilots)for(const version of pilot.compare?[5,6]:[6]){
   for(const pose of version===6?['idle','rear','run','cast']:['idle','rear']){
    const img=new Image()
    const src='plates/'+[version,pilot.id,pose].join('-')+'.webp'
    img.src=src;await img.decode()
    const w=canvas.width=img.width,h=canvas.height=img.height
    ctx.drawImage(img,0,0)
    const rgba=ctx.getImageData(0,0,w,h).data
    const alpha=(x,y)=>rgba[(x+y*w)*4+3]
    for(let i=0;i<w;i++)if(alpha(i,0)||alpha(i,h-1)||alpha(0,i)||alpha(w-1,i)){
     errors.push(src);break
    }
   }
  }
  return errors
 })
 console.log('Cropped',errors)
 for(const [w,h]of [[320,720],[375,780],[769,980],[1024,768],[1440,810]]){
  await size(w,h);await wait(240)
  for(const {id} of roles){
   await js("location.hash='"+id+"'")
   await at('subject.src.includes("-'+id+'-")&&subject.complete')
   assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'),w+' '+id)
  }
  if(w===375)await shot('phone.png')
 }
 assert.equal(await js('JSON.stringify(localStorage)'),snapshot)
 assert.deepEqual(errors,[])
 console.log('PASS 52 plates, 10 cards and five widths')
}finally{await close()}
