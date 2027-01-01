// Real wall time. Scenario setup uses visible training menus. In combat only
// Chrome key/mouse events go to the running game. No test-side simulation ticks,
// grants, physics changes or writes to game state are involved.
import {go,shot,js,send,size,wait,close} from './chrome.mjs'
import assert from 'node:assert/strict'
const specialists=process.argv.includes('--specialists')
const kits=specialists?[
 ['cryo','disc','phase frost shatter'],
 ['marrow','bio','phase strain spore'],
 ['diver','scatter','phase claw fang'],
 ['beacon','plasma','phase lava fire']
]:[
 ['vanguard','blade','needle phase loop'],
 ['sniper','rifle','claw fang rapid'],
 ['titan','hammer','impact shatter pulse'],
 ['ghost','twins','frost shatter wing'],
 ['engineer','gravity','coil link drone'],
 ['conduit','arc','coil relay void'],
 ['sniper','rail','scope twin fire'],
 ['conduit','bio','strain spore frost'],
 ['ghost','scatter','claw fang phase'],
 ['sniper','plasma','lava fire claw'],
 ['vanguard','disc','anchor coil wing']
]
const act=async id=>js(`(()=>{const b=document.querySelector('[data-a="${id}"]:not(:disabled)');if(!b)throw Error('Missing ${id} on '+qa.g.page);b.click();return qa.g.page})()`)
const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':code.replace('Key','')})
const tap=async c=>{await key(c,true);await key(c,false)}
const held=new Set()
const setKeys=async codes=>{
 for(const k of [...held])if(!codes.includes(k)){await key(k,false);held.delete(k)}
 for(const k of codes)if(!held.has(k)){await key(k,true);held.add(k)}
}
const mouse=(down,x,y)=>send('Input.dispatchMouseEvent',{type:down?'mousePressed':'mouseReleased',x,y,button:'left',buttons:down?1:0,clickCount:1})
try{
 await go('?qa');await size(1440,810)
 await act('settings');await act('flag:auto');await act('back')
 await act('hangar');await act('lab')
 await js(`(async()=>{
  const {deliberate}=await import('./tests/choices.js'),{yaw}=await import('./src/view.js')
  const {displayPilot}=await import('./src/pilot6.js')
  window.observeFight=()=>{
   const s=qa.g.sim
   if(qa.g.page!=='battle'||!s)return null
   const p=s.p,i=deliberate(s),keys=[],cos=Math.cos(yaw),sin=Math.sin(yaw)
   const x=i.x*cos-i.z*sin,z=i.z*cos+i.x*sin
   if(Math.abs(x)>.38)keys.push(x<0?'KeyA':'KeyD')
   if(Math.abs(z)>.38)keys.push(z<0?'KeyW':'KeyS')
   if(i.alt)keys.push('KeyC')
   const tap=[]
   if(p.charge>=100&&i.aim)tap.push('KeyR')
   if(i.reload)tap.push('KeyX')
   // Exercise the single-target Beacon branch even if the group pilot waits for multiple tags.
   const firstSignal=s.pack6?.id==='beacon'&&s.pack6.level>0&&!s.pack6.casts
   if((i.skill||firstSignal)&&!p.cd&&p.energy>=28)tap.push('KeyQ')
   if(i.dash&&!p.dashCd)tap.push('Space')
   const e=s.enemies.find(a=>a.boss)
   return {keys,tap,fire:!!i.fire,won:s.complete,dead:!!p.death,phase:e?.phase,
    t:+s.t.toFixed(2),hp:Math.ceil(p.hp),shots:s.shots,hits:s.hits,damage:Math.floor(s.dealt),perfect:s.perfect,
    counters:s.stats.counters,links:s.stats.links,reloads:s.stats.quick,charge:s.stats.resonances,number:s.shots,
    suit:s.pack6?{level:s.pack6.level,cap:s.pack6.cap,casts:s.pack6.casts,expected:displayPilot(s),actual:document.getElementById('amount').textContent}:undefined,
    gpuLost:qa.stage.gl.getContext().isContextLost()}
  }
 })()`)
 let count=0
 for(const [role,id,list] of kits.filter(q=>specialists||process.argv.length===2||process.argv.slice(2).includes(q[1]))){
  count++
  const meter=specialists?{peak:0,cap:0,casts:0,visible:0,mismatch:0}:undefined
  await act('role:'+role);await act('gun');await act('chooseGun:'+id)
  await act('labItems');await act('clear')
  for(const item of list.split(' '))await act('mod:'+item)
  await act('back');await act('start')
  let pressed=false,last=null,n=0
  const start=Date.now(),phases=new Set()
  while(Date.now()-start<95000){
   const o=await js('observeFight()')
   if(!o)break
   last=o;n++
   if(o.phase)phases.add(o.phase)
   if(specialists){
    assert.ok(o.suit)
    const b=o.suit
    meter.casts=Math.max(meter.casts,b.casts);meter.peak=Math.max(meter.peak,b.level)
    meter.cap=b.cap
    if(b.expected){
     meter.visible++
     if(b.expected!==b.actual)meter.mismatch++
    }
   }
   if(o.dead||o.won)break
   await setKeys(o.keys)
   if(pressed!==o.fire){pressed=o.fire;await mouse(pressed,742,288)}
   for(const k of o.tap)await tap(k)
   await wait(58)
  }
  if(pressed)await mouse(false,742,288)
  await setKeys([])
  assert.ok(last)
  delete last.keys;delete last.tap;delete last.number;delete last.suit
  console.log(JSON.stringify({role,id,list,observations:n,phases:[...phases],wall:(Date.now()-start)/1000,...last,meter}))
  assert.ok(!last.gpuLost&&last.shots>0&&last.hits>0&&last.damage>0)
  assert.ok(last.won||last.dead)
  if(meter){
   assert.ok(meter.casts>0&&meter.peak>0&&meter.peak<=meter.cap&&meter.visible>0)
   assert.equal(meter.mismatch,0)
  }
  if(await js('qa.g.page==="battle"')){await tap('Escape');await act('retire')}
  assert.ok(await js('qa.g.page==="lab"&&!qa.g.v.run&&!qa.g.v.total'))
 }
 assert.ok(count>0)
 if(specialists)assert.equal(count,4)
 console.log('PASS actual input and isolated practice session',count,'kits')
}finally{await close()}
