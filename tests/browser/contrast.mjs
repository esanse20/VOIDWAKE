// Relative luminance where Chrome actually paints text. Sampling the background
// again, with glyph fills hidden, accounts for translucent HUD panels and art.
// Diagnostic values are not a formal accessibility certification.
import {mount} from './frame-stage.mjs'
import {js,send,go,close,size,wait} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const targets=['home','suit-4','lab-4','gun-7','mob-10','collection','settings','map','risk','reward',
 'journal','links','forge','shop','death','boss-3','alarm-4','battle-3','res-2','pause','plan','scout-2']
const args=process.argv.slice(2)
const pages=args.filter(s=>!s.startsWith('-'))
const [w,h,dpr]=args.includes('--retina')?[1470,840,2]:args.includes('--compact')?[1280,720,1]:[1440,810,1]
async function setup(){
 const mask=document.createElement('style')
 mask.textContent='body,body *{-webkit-text-fill-color:transparent!important;caret-color:transparent!important}'
 const c=document.createElement('canvas'),ctx=c.getContext('2d',{alpha:false,willReadFrequently:true})
 const round=n=>+n.toFixed(2)
 const cssPx=()=>document.getElementById('game').getBoundingClientRect().width/1440
 const pause=()=>document.getAnimations().forEach(a=>a.pause())
 const raster=async encoded=>{
  const img=new Image()
  img.src='data:image/png;base64,'+encoded
  await img.decode()
  if(c.width!==img.naturalWidth||c.height!==img.naturalHeight){
   c.width=img.naturalWidth;c.height=img.naturalHeight
  }
  ctx.drawImage(img,0,0)
  return ctx.getImageData(0,0,c.width,c.height).data
 }
 const linear=Float64Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
 const y=(data,i)=>.2126*linear[data[i]]+.7152*linear[data[i+1]]+.0722*linear[data[i+2]]
 const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
 const p=(x,q)=>x[Math.floor(q*(x.length-1))]
 const locator=el=>{
  const list=[]
  while(el&&list.length<3){
    list.unshift(el.id?'#'+el.id:el.nodeName.toLowerCase()+[...el.classList].map(s=>'.'+s).join(''))
    if(el.id)break
    el=el.parentElement
  }
  return list.join(' ')
 }
 window.probeText=async (name)=>{
  mask.remove()
  const state=await captureFrame(name)
  pause()
  return state.page
 }
 let before
 window.textOff=async encoded=>{
  before=await raster(encoded)
  document.head.append(mask)
  pause()
  return [c.width,c.height]
 }
 window.checkContrast=async encoded=>{
  const bg=await raster(encoded)
  mask.remove()
  const output=[],D=c.width/innerWidth,scale=cssPx()
  const nodes=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
  for(let n=nodes.nextNode();n;n=nodes.nextNode()){
   const t=n.textContent.trim()
   if(!t||!/[а-яёa-z0-9]/i.test(t))continue
   const el=n.parentElement
   if(!el||/^(STYLE|SCRIPT|SVG|TITLE|OPTION|TEXTAREA)$/.test(el.tagName)||!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue
   const css=getComputedStyle(el)
   const range=document.createRange()
   range.selectNodeContents(n)
   const boxes=[...range.getClientRects()]
   const diff=[],est=[]
   const rgb=css.webkitTextFillColor.match(/[.\d]+/g)?.map(Number)
   if(!rgb||rgb.length<3||!css.fontSize)continue
   const color=y(rgb,0)
   let opacity=rgb[3]??1
   for(let v=el;v;v=v.parentElement)opacity*=+getComputedStyle(v).opacity
   if(opacity<.028)continue
   for(const box of boxes){
    const l=Math.max(0,Math.floor(box.left*D)),r=Math.min(c.width,Math.ceil(box.right*D))
    const b=Math.min(c.height,Math.ceil(box.bottom*D)),a=Math.max(0,Math.floor(box.top*D))
    if(l>=r||a>=b)continue
    for(let v=a;v<b;v++)for(let u=l;u<r;u++){
     const i=4*(u+v*c.width),back=y(bg,i),ink=y(before,i)
     if(Math.abs(ink-back)<.008)continue
     diff.push(ratio(ink,back))
     if(opacity>.999)est.push(ratio(color,back))
     else{
      const k=j=>linear[Math.round(bg[i+j]*(1-opacity)+rgb[j]*opacity)]
      est.push(ratio(.2126*k(0)+.7152*k(1)+.0722*k(2),back))
     }
    }
   }
   if(diff.length<7*D)continue
   diff.sort((a,b)=>a-b);est.sort((a,b)=>a-b)
   const size=parseFloat(css.fontSize)*(el.closest('#game')?scale:1)
   output.push({node:locator(el),text:t.slice(0,55),css:css.webkitTextFillColor,opacity:round(opacity),size:round(size),pixels:diff.length,
     disabled:!!el.closest(':disabled,[aria-disabled=true]'),ink90:round(p(diff,.90)),estimated10:round(p(est,.1)),estimated50:round(p(est,.5))})
  }
  before=null
  return output
 }
}
async function grab(){
 const {data}=await send('Page.captureScreenshot',{format:'png'})
 assert.ok(data)
 return JSON.stringify(data)
}
const sample=[]
try{
 await size(w,h,dpr);await go('?qa')
 await js('('+mount.toString()+')()')
 await js('('+setup.toString()+')()')
 for(const name of pages.length?pages:targets){
  const scene=await js('probeText('+JSON.stringify(name)+')')
  await wait(96)
  assert.deepEqual(await js('textOff('+await grab()+')'),[w*dpr,h*dpr])
  await wait(74)
  const rows=await js('checkContrast('+await grab()+')')
  assert.ok(rows.length>=4,name)
  sample.push({name,scene,w,h,dpr,rows})
  const active=rows.filter(v=>!v.disabled)
  const copy=active.filter(r=>!r.node.includes('#numbers'))
  if(!pages.length)assert.ok(copy.length>=4&&copy.every(r=>r.size>=14*Math.min(w/1440,h/810)-.02&&r.estimated10>=4.5),
   'Check type size and contrast at '+name+' · '+JSON.stringify(copy.filter(r=>r.estimated10<4.5||r.size<14*Math.min(w/1440,h/810)-.02)))
  const weakest=active.sort((a,b)=>a.estimated10-b.estimated10)[0]
  console.log(name,active.length,rows.length-active.length,round(Math.min(...active.map(x=>x.size))),active.filter(r=>r.estimated10<4.5).length,active.filter(r=>r.ink90<3).length,weakest.estimated10,weakest.text)
 }
 writeFileSync('contrast.json',JSON.stringify(sample))
}finally{await close()}
function round(n){return +n.toFixed(2)}

