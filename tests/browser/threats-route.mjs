// Short live-input acceptance test. Start at a prepared sector checkpoint.
// From there the test only reads the game and sends Chrome input events.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
if(process.env.VOIDWAKE3D_LOCAL_ONLY!=='1')throw Error('Local test server only')
const {size,go,send,js,wait,close}=await import('./chrome.mjs')
const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':code.replace('Key','')})
const tap=async c=>{await key(c,true);await key(c,false)}
const held=new Set()
let pressed=false
const mouse=(down,x,y)=>send('Input.dispatchMouseEvent',{type:down?'mousePressed':'mouseReleased',button:'left',buttons:down?1:0,x,y,clickCount:1})
async function steer(keys,fire){
 for(const k of [...held])if(!keys.includes(k)){await key(k,false);held.delete(k)}
 for(const k of keys)if(!held.has(k)){await key(k,true);held.add(k)}
 if(pressed!==fire){pressed=fire;await mouse(fire,712,408)}
}
async function click(id){
 const pos=await js(`(()=>{
 const b=document.querySelector('[data-a="${id}"]:not(:disabled)')
 if(!b)throw Error('Missing button ${id} on '+qa.g.page)
 b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 const r=b.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.5
 if(!b.contains(document.elementFromPoint(x,y)))throw Error('Hidden button ${id}')
 return {x,y}})()`)
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',...pos})
 await mouse(true,pos.x,pos.y);await mouse(false,pos.x,pos.y)
 await wait(92)
}
async function grab(id){
 const {data}=await send('Page.captureScreenshot',{format:'png'})
 writeFileSync(id+'.png',Buffer.from(data,'base64'))
}
async function seedCheckpoint(mother){
 const {start,route,options}=await import('./src/run.js')
 const {yaw}=await import('./src/view.js')
 const {steering}=await import('./tests/fieldwork.js')
 const {deliberate}=await import('./tests/choices.js')
 const {respond}=await import('./tests/threats-controls.js')
 const {g,stage}=qa
 const r=start('ПАМЯТЬ','titan','hammer',0)
 Object.assign(r,{sector:4,depth:6,cleared:38,bosses:4,mods:['edge','plate','rapid','wing','guard','claw','fang','renew','pulse','mirror','frost','shatter']})
 if(mother){
  Object.assign(r,{sector:1,depth:7,cleared:15,bosses:1,mods:r.mods.slice(0,4)})
  r.contour.flags.push('sample')
 }else{
  r.contour.flags.push('charted')
  r.contour.keys=1
 }
 const map=route(r)
 let n=map[0][0]
 for(let i=0;i<r.depth;i++){
  r.path.push(n.id)
  n=map[i+1].find(o=>n.next.includes(o.id)&&!o.closed)
 }
 g.muted=true;g.v.run=r
 qa.go('map')
 let previous,move
 window.readTrial=()=>{
  const {sim:s,r,page}=g
  if(page!=='battle')return {page,depth:r?.depth,sector:r?.sector,flags:r?.contour?.flags,keys:r?.contour?.keys,bosses:r?.bosses,charge:r?.charge,armed:r?.contour?.arm}
  if(s!==previous){move=steering(yaw);previous=s}
  const {p}=s
  const i=respond(s,deliberate(s)),keys=[],tap=[]
  const e=s.enemies.find(v=>v.boss)
  if(!p.death&&!s.leaving){
   const [x,z]=move(i)
   if(x)keys.push(x<0?'KeyA':'KeyD')
   if(z)keys.push(z<0?'KeyW':'KeyS')
  }
  if(i.use&&s.complete)keys.push('KeyE')
  if(i.alt)keys.push('KeyC')
  if(p.charge>=100&&i.aim)tap.push('KeyR')
  if(i.skill&&!p.cd&&p.energy>=28)tap.push('KeyQ')
  if(i.dash&&!p.dashCd)tap.push('Space')
  return {page,keys,tap,fire:!!i.fire,trial:r.node.trial,clock:+s.t.toFixed(2),hp:Math.ceil(p.hp),won:s.complete,phase:e?.phase,
   boss:e?.name,round:e?.action,charging:!!e?.wind,perfect:s.perfect,memory:!!s.memoryStrike,breaks:s.stats.ruptures||0,
   shots:s.shots,hits:s.hits,counters:s.stats.threats,errors:stage.gl.getContext().isContextLost()}
 }
 return {node:mother?options(r)[0].id:options(r).find(n=>n.trial==='echo').id,auto:g.v.settings.auto,muted:g.muted&&window.testOutputGain(qa.bus.ctx)===0}
}
async function battle(id,dest){
 const phases=new Set(),captured=new Set()
 const start=Date.now()
 let last,reads=0,after
 while(Date.now()-start<180000){
  const q=await js('readTrial()')
  if(q.page!=='battle'){after=q;break}
  assert.equal(q.trial,id);assert.ok(!q.errors)
  last=q;reads++
  if(q.phase)phases.add(q.phase)
  await steer(q.keys,q.fire)
  for(const k of q.tap)await tap(k)
  if(q.charging&&['seam','memory','openFan'].includes(q.round)&&!captured.has(q.phase)){
   await grab(id+'-'+q.phase)
   captured.add(q.phase)
  }
  await wait(45)
 }
 await steer([],false)
 console.log(JSON.stringify({id,phases:[...phases],reads,wall:(Date.now()-start)/1000,last,after}))
 assert.equal(after?.page,dest)
 assert.ok(last.won&&last.hp>0&&last.shots>0&&last.hits>0)
 assert.deepEqual([...phases],[1,2,3])
 return {after,last}
}
try{
 await size(1440,810);await go('?qa')
 await click('settings')
 if(!await js('qa.g.v.settings.auto'))await click('flag:auto')
 await click('back')
 const mother=process.argv.includes('--petals')
 const setup=await js('('+seedCheckpoint.toString()+')('+mother+')')
 assert.ok(setup.auto&&setup.muted)
 await click('node:'+setup.node)
 if(!mother){
  await grab('archive')
  assert.ok(await js("document.body.innerText.toLowerCase().includes('часовой памяти')"))
  await click('enter')
  const echo=await battle('echo','reward')
  assert.equal(echo.after.keys,0);assert.equal(echo.after.bosses,4)
  assert.ok(echo.after.flags.includes('memory'));assert.equal(echo.after.charge,100)
  await grab('memory')
  await click('take')
  assert.equal(await js('readTrial().depth'),7)
 }
 await click('trial')
 assert.equal(await js('readTrial().armed'),true)
 await grab(mother?'petals-map':'unlocked')
 await click('enter')
 if(mother){
  const first=await battle('petals','reward')
  assert.equal(first.after.bosses,2)
  assert.ok(first.after.flags.includes('petals'))
  await grab('petals-prize')
  await click('take')
  assert.deepEqual(await js('[readTrial().sector,readTrial().depth]'),[2,0])
 }else{
  const last=await battle('horizon','core')
  assert.equal(last.after.bosses,5)
  assert.ok(last.after.flags.includes('horizon'))
  await grab('core')
 }
 assert.equal(await js('testOutputGain(qa.bus.ctx)'),0)
 console.log(mother?'PASS live petals and sector transfer':'PASS live archive and optional seam')
}catch(err){await grab('failure');throw err}
finally{await close()}
