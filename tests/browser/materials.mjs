// Inspect the maps actually bound to the tiled deck. A fast approximate
// seam metric compares a texture wrap with ordinary adjacent columns/rows.
import assert from 'node:assert/strict'
import {js,close} from './chrome.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
async function check(sector){
 const {pair,decking}=await import('./src/plating.js')
 const {RepeatWrapping,SRGBColorSpace,NoColorSpace}=await import('./vendor/three.module.min.js')
 const m=decking(sector),maps=pair(sector)
 const c=document.createElement('canvas'),result=[]
 c.width=c.height=1024
 const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true})
 if(m.map!==maps[0]||m.roughnessMap!==maps[1]||m.metalnessMap!==maps[1]||m.normalMap!==maps[2])throw Error('Incorrect map binding')
 const round=n=>+n.toFixed(3)
 for(const [index,t]of maps.entries()){
  for(let i=0;i<180&&t.image.width!==1024;i++)await new Promise(ok=>setTimeout(ok,25))
  const img=t.image
  if(typeof img.decode!=='function'||img.width!==1024||img.height!==1024)throw Error('Unexpected deck dimensions')
  await img.decode()
  if(t.wrapS!==RepeatWrapping||t.wrapT!==RepeatWrapping||!t.generateMipmaps)throw Error('Missing repetition/mipmaps')
  if(!t.flipY||t.offset.x!==-1/32||t.offset.y!==1/32)throw Error('Incorrect deck phase')
  if(t.colorSpace!==(index?NoColorSpace:SRGBColorSpace))throw Error('Colour space')
  ctx.drawImage(img,0,0)
  const data=ctx.getImageData(0,0,1024,1024).data
  const x=new Float64Array(1024),y=new Float64Array(1024)
  const sum=[0,0,0],lo=[255,255,255],hi=[0,0,0]
  for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
   const k=4*(i+1024*j),l=i?k-4:k+4092,u=j?k-4096:k+4096*1023
   for(let h=0;h<3;h++){
    const v=data[k+h]
    x[i]+=Math.abs(v-data[l+h]);y[j]+=Math.abs(v-data[u+h])
    sum[h]+=v;lo[h]=Math.min(lo[h],v);hi[h]=Math.max(hi[h],v)
   }
  }
  const stat=a=>{
   const wrap=a[0]/3072
   const other=a.slice(1).sort()
   return {wrap:round(wrap),joint:round(a[992]/3072),p50:round(other[511]/3072),p95:round(other[971]/3072),peak:round(other[1022]/3072)}
  }
  const response=await fetch(img.src)
  if(!response.ok)throw Error('Missing texture on disk')
  const bytes=await response.arrayBuffer()
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  result.push({sector,name:new URL(img.src).pathname.split('/').pop(),x:stat(x),y:stat(y),min:lo,max:hi,mean:sum.map(s=>round(s/1048576)),bytes:bytes.byteLength,sha})
 }
 m.dispose()
 return result
}
try{
 let count=0
 const seams=[]
 const names=['deck','surface','normal']
 for(let i=0;i<5;i++){
  const result=await js('('+check.toString()+')('+i+')')
  assert.equal(result.length,3)
  for(const [k,row]of result.entries()){
   assert.equal(row.name,names[k]+i+'.webp')
   assert.equal(row.sha,createHash('sha256').update(readFileSync(new URL('../../assets/plates/'+row.name,import.meta.url))).digest('hex'))
   for(const axis of ['x','y'])if(row[axis].wrap>row[axis].peak+1)seams.push(row.name+' / '+axis)
   assert.ok(row.max.some((v,j)=>v-row.min[j]>12))
   if(k===2)assert.ok(row.x.joint<25&&row.y.joint<25,'Centre seam on '+row.name)
   if(k===2)assert.ok(Math.abs(row.mean[0]-128)<7&&Math.abs(row.mean[1]-128)<7&&row.mean[2]>204)
   count++
   console.log(JSON.stringify(row))
  }
 }
 assert.equal(count,15)
 assert.deepEqual(seams,[],'Strong isolated edge')
}finally{await close()}

