// 3 live renders of the same view to illustrate the graphics menu.
import {go,js,send,close,wait,size} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
async function mount(tickAt,sector){
 const {g,stage,go,tick}=qa
 const {start}=await import('./src/run.js')
 const {encounter}=await import('./src/sim.js')
 const {pilot}=await import('./tests/pilot.js')
 const req=requestAnimationFrame
 window.requestAnimationFrame=f=>f.name==='frame'?0:req(f)
 await new Promise(resolve=>req(()=>req(resolve)))
 const r=start('ПОЛЮС-'+sector,'vanguard','blade')
 Object.assign(r,{stage:'battle',sector,depth:7,node:{kind:'boss',id:'7-0',depth:7,task:'boss'}})
 const s=encounter(r,()=>{})
 g.sim=s;g.muted=true;go('battle')
 for(let j=0;j<tickAt;j++)tick(s,pilot(s))
 const cfg={...g.v.settings,shake:0,particles:2}
 const render=()=>stage.draw(s,1/60,cfg)
 for(let j=0;j<8;j++)render()
 window.grade=async quality=>{
   cfg.quality=quality;stage.resize(quality)
   for(let j=0;j<9;j++)render()
   await new Promise(resolve=>req(()=>req(resolve)))
   render()
   const {canvas}=stage
   const c=document.createElement('canvas'),ctx=c.getContext('2d')
   const sw=canvas.width*.44,sh=sw*9/16,px=(canvas.width-sw)*.5,py=(canvas.height-sh)*.44
   c.width=640;c.height=360
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(canvas,px,py,sw,sh,0,0,c.width,c.height)
   return {webp:c.toDataURL('image/webp',.94).split(',')[1],dimensions:[canvas.width,canvas.height]}
 }
}
try{
 await size(1440,810,2);await go('?qa')
 await js('('+mount.toString()+')('+(Number(process.argv[2])||93)+','+(Number(process.argv[3])||0)+')')
 await wait(340)
 for(const i of [0,1,2]){
  const {webp,dimensions}=await js('grade('+i+')')
  writeFileSync('mode'+i+'.webp',Buffer.from(webp,'base64'))
  console.log(i,dimensions)
 }
}finally{await close()}
