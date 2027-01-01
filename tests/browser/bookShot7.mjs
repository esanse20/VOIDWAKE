// A direct game capture, plus a small browser-rendered thumbnail.
// Called only for the handbook or report, never a renderer benchmark.
import {send,js} from './chrome.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
export async function plate(id,mode='guide'){
 if(!process.argv.includes('--book'))return
 assert.match(id,/^[a-z0-9-]+$/)
 const [width,height,dpr]=await js('[innerWidth,innerHeight,devicePixelRatio]')
 mkdirSync('plates/small',{recursive:true})
 for(const size of [0,1]){
  const scale=size?576/(width*dpr):mode==='compare'?1:Math.min(1,1920/(width*dpr))
  const {data}=await send('Page.captureScreenshot',{format:'webp',quality:size?88:95,fromSurface:true,clip:{x:0,y:0,width,height,scale}})
  assert.ok(data)
  const bytes=Buffer.from(data,'base64')
  assert.equal(bytes.subarray(8,12).toString(),'WEBP')
  writeFileSync('plates/'+(size?'small/':'')+id+'.webp',bytes)
 }
}
