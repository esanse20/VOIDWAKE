import {js,send,close,shot,go,size} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await size(1600,1032)
 await send('DOM.enable');await send('CSS.enable')
 const verify=async(expected)=>{
   await js("document.fonts.ready.then(()=>true)")
   const root=(await send('DOM.getDocument')).root.nodeId
   for(const [selector,face] of expected){
    const {nodeId}=await send('DOM.querySelector',{nodeId:root,selector})
    assert.ok(nodeId,selector)
    const {fonts}=await send('CSS.getPlatformFontsForNode',{nodeId})
    console.log(selector,JSON.stringify(fonts))
    assert.ok(fonts.length&&fonts.every(f=>f.isCustomFont&&f.familyName===face),selector)
   }
 }
 await go('fonts/index.html')
 assert.equal(await js("document.documentElement.dataset.fonts"),'ok')
 const downloaded=await js("performance.getEntriesByType('resource').filter(e=>e.name.includes('woff2')).map(e=>[e.name.split('/').pop(),e.decodedBodySize])")
 console.log('WOFF2',downloaded)
 assert.equal(downloaded.length,2)
 await verify([['.abc.display p:first-child','VOIDGLYPH'],['.abc:not(.display) p:nth-child(2)','VOIDGLYPH UI'],['.abc.display p:last-child','VOIDGLYPH'],['.abc:not(.display) p:last-child','VOIDGLYPH UI']])
 await shot('sample.png')
 assert.equal(await js("document.querySelectorAll('#sheet>div').length"),225)
 const {width,height}=await js(`(()=>{const a=document.querySelector('#matrix');return {width:a.offsetWidth,height:a.offsetHeight}})()`)
 console.log('225 code points',width,height)
 for(const [mode,family] of [['display','VOIDGLYPH'],['ui','VOIDGLYPH UI']]){
  await js(`document.querySelector('[data-mode=${mode}]').click()`)
  await verify([['#sheet div:last-child span',family]])
  const over=await js(`[...document.querySelectorAll('#sheet>div')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.title)`)
  assert.deepEqual(over,[])
  const clip=await js(`(()=>{const e=document.querySelector('#matrix').getBoundingClientRect();return {x:e.x,y:e.y+scrollY,width:e.width,height:e.height,scale:1}})()`)
  const {data}=await send('Page.captureScreenshot',{format:'png',clip,captureBeyondViewport:true})
  const {writeFileSync}=await import('node:fs')
  writeFileSync('table-'+mode+'.png',Buffer.from(data,'base64'))
 }
 await go()
 // 8.0 moved the version numeral out of the wordmark. Check the
 // vector title and verify real rendered glyphs for both lines of copy.
 assert.ok(await js(`(async()=>{
  const wordmark=document.querySelector('.brand img')
  await wordmark.decode()
  return wordmark.alt==='VOIDWAKE'&&wordmark.naturalWidth>0&&wordmark.width>0&&
   wordmark.src.endsWith('/assets/wordmark.svg')&&document.querySelector('.homeFoot>span:last-child').textContent.includes('8.0')
 })()`))
 await verify([['.homeFoot>span:last-child','VOIDGLYPH UI'],['.homeBody .sub','VOIDGLYPH UI'],['[data-a="new"]','VOIDGLYPH'],['.index','VOIDGLYPH UI']])
 const missing=await js(`(async()=>{
  for(const name of ['VOIDGLYPH','VOIDGLYPH-UI']){
   const f=new FontFace('Test-'+name,"url(fonts/"+name+".ttf)")
   if((await f.load()).status!=='loaded')return true
  }
  return false
 })()`)
 assert.equal(missing,false)
 console.log('PASS независимая загрузка TTF и WOFF2')
}finally{await close()}
