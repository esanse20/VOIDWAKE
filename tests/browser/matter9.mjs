import {go,js,send,size,wait,shot,close} from './chrome.mjs'
import {click,tap,at,page,evaluate} from './actions5.mjs'
import {setupControlled} from './controlled.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dialog='document.querySelector("#lesson8[open]")'
const until=async()=>at('!!'+dialog)
const capture=async id=>{
 await wait(340)
 const r=await send('Page.captureScreenshot',{format:'webp',quality:92,fromSurface:true})
 writeFileSync(id+'.webp',Buffer.from(r.data,'base64'))
}
async function cursor(){
 const q=await evaluate(()=>{
  const el=document.querySelector('[data-learn=ok]'),r=el.getBoundingClientRect()
  return [getComputedStyle(el).cursor,getComputedStyle(document.body).cursor,
     document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el,
     !!document.fullscreenElement,document.querySelector('dialog video').muted]
 })
 console.log('Cursor',q);assert.deepEqual(q.slice(0,3),['pointer','default',true]);assert.ok(q[4])
}
try{
 await size(1600,900);await go('?qa')
 await wait(600);await capture('home')
 await click('new');await click('role:sniper');await click('_#seed')
 await send('Input.insertText',{text:'ВЕГА-1'})
 await click('start');await page('map');await click('_.node.active button[title="Зачистка"]');await click('enter');await page('battle')
 await until()
 const head=await js(dialog+'.dataset.lesson')
 const frozen='[qa.g.sim.t,qa.g.sim.p.hp,qa.g.sim.p.shield,qa.g.sim.p.x,qa.g.sim.p.z,qa.g.sim.shots]'
 const ref=await js(frozen)

 await at('document.querySelector("#lesson8 video").currentTime>0.15')
 await cursor()
 await js("document.querySelector('#lessonTitle').addEventListener('click',()=>document.documentElement.requestFullscreen(),{once:true});true")
 await click('_#lessonTitle')
 await at('!!document.fullscreenElement');await cursor()
 await js('document.exitFullscreen()');await at('!document.fullscreenElement')
 await tap('KeyF');await tap('KeyW');await tap('KeyM')
 assert.deepEqual(await js(frozen),ref)
 assert.equal(await js("document.querySelectorAll('dialog[open]').length"),1)
 await capture('lesson')
 await click('_[data-learn="ok"]')
 await at('qa.g.sim.t>'+ref[0])
 assert.ok(await js('qa.g.v.lessons8.seen.includes('+JSON.stringify(head)+')'))

 assert.ok(await js("getComputedStyle(document.body).cursor==='none'&&qa.g.sim.shots==="+ref[5]))
 console.log('Lesson',head,'resume without shooting')
 await tap('Escape','Escape');await page('pause')
 await click('fieldbook')
 await at("document.querySelector('#fieldbook iframe')?.contentDocument?.querySelector('[data-v=training]')")
 await js("document.querySelector('#fieldbook iframe').contentDocument.querySelector('[data-v=training]').click()")
 await wait(300)
 assert.ok(await js("!!document.querySelector('#fieldbook iframe').contentDocument.querySelector('.lessonFilm video')"))

 await at("document.querySelector('#fieldbook iframe').contentDocument.querySelector('.lessonFilm video')?.readyState>=2")
 await js("document.getElementById('fieldbook').close()")
 const media=await evaluate(async()=>{
  const {cards,cardView}=ProtocolLessons,box=document.createElement('div'),issues=[]
  for(const id of Object.keys(cards)){
   box.innerHTML=cardView(id,{reduce:true})
   const v=box.querySelector('video')
   await new Promise(resolve=>{
    const timer=setTimeout(()=>{issues.push([id,'timeout']);resolve()},4000)
    v.onloadeddata=v.onerror=()=>{clearTimeout(timer);resolve()}
    v.load()
   })
   if(v.videoWidth!==960||v.videoHeight!==540||!(v.duration>=2.8)||!v.muted||!v.controls||v.autoplay||!v.src.endsWith('/'+id+'.mp4'))issues.push([id,v.videoWidth,v.videoHeight,v.duration,v.error?.message])
   v.onerror=v.onloadeddata=null;v.removeAttribute('src');v.load()
  }
  return [Object.keys(cards).length,issues]
 })
 console.log('Video',JSON.stringify(media));assert.deepEqual(media,[57,[]])
 await go('?qa');await js('qa.manualCards=true');await evaluate(setupControlled)
 for(const spec of [
  {id:'reactor',title:'Реактор · Трап второго яруса',seed:'НАБЛЮДЕНИЕ-32',sector:4,x:-10,z:5.6,frames:148,role:'cryo',weapon:'disc'},
  {id:'crowd',title:'Засада · 12 противников',seed:'ПИК-2',sector:4,x:0,z:4,frames:162,role:'titan',weapon:'hammer',infected:true},
 ]){
  const stats=await evaluate(async p=>{
   const {forms}=await import('./data/beasts.js'),{localize}=await import('./src/compartments.js'),{observe}=await import('./src/discovery.js')
   await take.startRoom({kind:'battle',quality:2,...p,...(p.infected?{kind:'elite',node:{id:'4-0',kind:'elite',depth:4,task:'clear'}}:{})})
   const s=take.s
   Object.assign(s.p,{x:p.x,z:p.z});s.move(s.p,0,0);s.resetCamera=true;localize(s)
   if(s.world)observe(s)
   take.paint()
   for(let j=0;j<p.frames&&!s.done;j++){
    const aim={x:p.id==='reactor'?-4:0,z:p.id==='reactor'?5:-5}
    qa.tick(s,{aim,fire:p.id==='cargo-deck'&&j>p.frames-9})
    if(j%15===0||j>p.frames-19)take.paint()
   }
   await take.settle(3)
   const alive=s.enemies.filter(e=>e.hp>0&&!e.death)
   const inView=alive.filter(e=>{
    const {x,z}=e,b=qa.stage.screen(x,z,.67)
    return b.x>0&&b.x<1&&b.y>0&&b.y<1
   })
   return {cell:s.world?.complex.current.title||'Камера стража',plan:s.world?.expansion.name,
     dark:alive.filter(e=>forms[e.type]?.dark).length,alive:alive.length,projected:inView.length,seed:p.seed,frames:p.frames}
  },spec)
  console.log('FLOOR',spec.id,JSON.stringify(stats))

  assert.ok(stats.alive&&stats.projected);await capture(spec.id)
 }
 const items=await evaluate(async()=>{
  const {loadout}=await import('./tests/demonstrator9.js'),{modules}=await import('./data/gear.js')
  const {enter,options}=await import('./src/run.js')
  qa.g.sim=null;const r=qa.g.v.run=loadout()
  enter(r,options(r)[0].id)
  const offers=[2,3,4].map(rank=>modules.find(m=>m.nine&&m.rarity===rank).id)
  Object.assign(r,{stage:'reward',last:{kills:14,seconds:48,perfect:2},prize:76,offers})
  qa.go('reward');return offers
 })
 await wait(620);await capture('reward')
 const ranks=await js('[...document.querySelectorAll(".lootCard.module")].map(x=>[x.className,x.querySelector(".matter9")?.dataset.module])')
 console.log('Loot',ranks);assert.deepEqual(ranks.map(r=>r[1]),items)
 await click('take:'+items[2])
 assert.ok(await js('qa.g.r.mods.concat(qa.g.r.cargo).includes('+JSON.stringify(items[2])+')'))
}finally{await close()}
