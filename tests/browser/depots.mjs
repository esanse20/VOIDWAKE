// Set only the arrival snapshot before the first playable frame. From
// there the player, sites, lift, and grant must respond to WASD / E / M.
import {go,js,send,size,wait,close} from './chrome.mjs'
import {click,evaluate,page,tap,capture,at} from './actions5.mjs'
import assert from 'node:assert/strict'
import {hold,approach,use} from './footsteps.mjs'
try{
 await size(1280,720);await go('?qa')
 const node=await evaluate(async()=>{
  const {start,route}=await import('./src/run.js')
  const {yaw}=await import('./src/view.js')
  const {steering}=await import('./tests/fieldwork.js')
  const {dist}=await import('./src/room.js')
  const pick=steering(yaw),r=qa.g.v.run=start('ЛАСКА-19')
  r.depth=r.cleared=3;r.path=['0-0','1-1','2-1']
  r.contour.chain={at:2,tone:0,from:'Сканер палубы'}
  const a=route(r)[3].find(q=>q.kind==='shop')
  qa.go('map')
  window.seekSite=label=>{
   const s=qa.g.sim,p=s.p,w=s.world
   const ref={first:w.depot?.pads[0],last:w.depot?.pads[2],mid:w.depot?.pads[1],
    left:w.depot?.panels[0],right:w.depot?.panels[1],back:w.express,exit:s.terminal}
   const q=ref[label]||w.sites.find(q=>q.kind===label)
   if(!q)return {absent:true}
   const [x,z]=pick(s.toward(p,q)),keys=[]
   if(x)keys.push(x<0?'KeyA':'KeyD')
   if(z)keys.push(z<0?'KeyW':'KeyS')
   return {d:dist(p,q),keys,x:p.x,z:p.z,to:[q.x,q.z],t:s.t}
  }
  return a.id
 })
 await click('node:'+node);await click('enter');await page('battle')
 await use('relay');assert.ok(await use('cache'))
 await at('!!qa.g.sim.world.depot');await capture('bridge')
 await tap('KeyM');await capture('stairs');await tap('KeyM')
 await approach('echo',1.72);await capture('arrival')
 await approach('mid',.48);await capture('plates')
 await approach('first',.53)
 await approach('last',.57)
 await at('qa.g.sim.world.depot.open')
 await approach('right');await capture('choice')
 await tap('KeyE');await wait(470)
 assert.equal(await js('qa.g.r.contour.found'),0)
 assert.ok(await js('qa.g.sim.world.depot.panels.every(q=>q.used)'))
 await capture('taken')
 await use('echo');await at('qa.g.sim.world.echo.used')
 await use('back');await wait(930);await use('exit');await page('shop')
 assert.ok(await js('qa.g.v.run.contour.found===1&&qa.g.v.run.contour.keys===1&&qa.g.v.run.contour.chain===null'))
 console.log('PASS physical bridge, wrong plate, two right plates, single choice, echo, lift, banking at shop',await js('qa.g.r.contour.changes.slice(-3)'))
}finally{await hold();await close()}
