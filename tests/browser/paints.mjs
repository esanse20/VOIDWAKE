import {js,send,close,shot,wait,go,size} from './chrome.mjs'
import assert from 'node:assert/strict'
const act=a=>js(`document.querySelector('[data-a="${a}"]:not(:disabled)').click()`)
const tap=async code=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key:code.replace('Key','')})}
const snap=async name=>{await wait(245);await shot(name+'.png')}
const textureCounts=()=>js(`[qa.stage.gl.info.memory.geometries,qa.stage.gl.info.memory.textures,qa.stage.gl.info.programs.length]`)
try{
 await go('?qa');await size(1600,900)
 await act('hangar');await act('paints');await tap('ArrowDown');await snap('locked')
 assert.ok(await js('document.querySelector("[data-a=applyPaint]").disabled&&qa.g.c.paint==="bold"'))
 await js('qa.command("applyPaint")')
 assert.equal(await js('qa.g.v.paint||"base"'),'base')
 console.log('PASS locked enamel preview')
 await js(`(async()=>{
  const {start,finish}=await import('./src/run.js')
  const r=start('ЦВЕТ-4')
  Object.assign(r,{stage:'death',risks:1,secrets:3,source:'Тест'})
  Object.assign(r.stats,{quick:3,counters:1,links:{fuse:1,pierce:1,guard:3}})
  finish(qa.g.v,r);qa.render()
 })()`)
 await tap('ArrowUp');await snap('base')
 const stored=await textureCounts()
 for(const id of ['bold','tempo','foil','interlock','return']){
  await act('paint:'+id);await snap(id)
  const state=await js(`(()=>{
    let paint,material
    qa.stage.display.model.traverse(m=>{if(m.isMesh&&m.material.userData.suit){paint=m.material.userData.paint;material=m.material.uuid}})
    return [paint,!!material,document.querySelector("[data-a=applyPaint]").disabled]
  })()`)
  assert.deepEqual(state,[id,true,false])
 }
 for(let k=0;k<4;k++)for(const id of ['base','bold','tempo','foil','interlock','return']){
  await act('paint:'+id);await js('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
 }
 assert.deepEqual(await textureCounts(),stored)
 console.log('PASS 5 skins and 24 further switches, same WebGL resources',stored)
 await act('paint:foil');await act('applyPaint')
 await go('?qa')
 assert.equal(await js('qa.g.v.paint'),'foil')
 await act('hangar');await act('merits');await snap('licenses');await act('back')
 await act('new');await snap('select');await act('start');await act('enter');await wait(510)
 const battle=await js(`(()=>{
  const {sim:s}=qa.g
  let paint=''
  qa.stage.root.traverse(m=>{if(m.isMesh&&m.material.userData.suit)paint=m.material.userData.paint})
  return [s.paint,paint,s.max,s.power,qa.g.v.run.paint||null]
 })()`)
 assert.deepEqual(battle,['foil','foil',128,1,null])
 console.log('PASS persistence, gameplay mesh and unchanged build',battle)
 await snap('battle')
}finally{await close()}
