// Run on a loopback test server with chrome.mjs. The setup panel is the
// shipping developer panel. Running encounters receive keyboard and mouse
// events at wall-clock speed. No writes to the running game or its saves.
import {go,close,send,js,size,wait} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const cases=[
 ['grid','ОРБИТА-0',0,'vanguard','blade',1280],
 ['seal','ОРБИТА-0',1,'titan','hammer',1440],
 ['evac','ОРБИТА-0',2,'engineer','gravity',1280],
 ['echoes','ОРБИТА-3',3,'sniper','rifle',1440],
 ['wrong','ОРБИТА-0',4,'ghost','twins',1280],
 ['cool','ОРБИТА-2',0,'conduit','arc',1280],
 ['deadline','ОРБИТА-8',0,'sniper','rifle',1280],
 ['split','ОРБИТА-0',2,'engineer','gravity',1280]
]
const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':code.replace('Key','')})
const tap=async c=>{await key(c,true);await key(c,false)}
const held=new Set()
const hold=async keys=>{
 for(const k of [...held])if(!keys.includes(k)){await key(k,false);held.delete(k)}
 for(const k of keys)if(!held.has(k)){await key(k,true);held.add(k)}
}
const mouse=(down,x,y)=>send('Input.dispatchMouseEvent',{type:down?'mousePressed':'mouseReleased',button:'left',buttons:down?1:0,x,y,clickCount:1})
async function grab(file){
 const r=await send('Page.captureScreenshot',{format:'png'})
 assert.ok(r.data)
 writeFileSync(file+'.png',Buffer.from(r.data,'base64'))
}
async function set(field,value){
 const v=await js(`(()=>{
 const q=document.querySelector('[name="${field}"]')
 q.value=${JSON.stringify(value)}
 q.dispatchEvent(new Event('change',{bubbles:true}))
 return document.querySelector('[name="${field}"]').value
 })()`)
 assert.equal(v,String(value),field)
}
async function click(id,lab=true){
 const selector=id==='#seed'?'#seed':'[data-'+(lab?'lab':'a')+'="'+id+'"]:not(:disabled)'
 const [x,y]=await js(`(()=>{
  const b=document.querySelector('${selector}')
  if(!b)throw Error('Missing button ${id} / '+qa.g.page)
  b.scrollIntoView({block:'center',behavior:'instant'})
  const r=b.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.5
  if(!b.contains(document.elementFromPoint(x,y)))throw Error('Hidden button ${id}')
  return [x,y]
 })()`)
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y})
 await mouse(true,x,y);await mouse(false,x,y)
 if(!lab)await wait(105)
}
async function watch(mode){
 await js(`(async()=>{
  const {deliberate}=await import('./tests/choices.js')
  const {missionTarget}=await import('./src/missions.js')
  const {yaw}=await import('./src/view.js')
  const {steering}=await import('./tests/fieldwork.js')
  const {dist}=await import('./src/room.js')
  const move=steering(yaw),mode=${JSON.stringify(mode)}
  const get=id=>document.getElementById(id)
  function inspect(id){
   const el=get(id),b=el.getBoundingClientRect()
   return b.width>0&&(b.left<-.51||b.right>innerWidth+.51||b.top<0||b.bottom>innerHeight||
    el.scrollWidth-el.clientWidth>3&&el.clientWidth>0)
  }
  window.readJob=()=>{
   if(qa.g.page!=='battle')return {page:qa.g.page}
   const s=qa.g.sim,m=s.mission,p=s.p,i=deliberate(s)
   const target=missionTarget(s),d=target?dist(p,target):0
   if((mode==='network'||mode==='reserve')&&!s.complete&&m.stage==='carry'){
    const q=m.units.find(a=>a.line===(mode==='network'?'grid':'cells'))
    const n=dist(q,p)
    Object.assign(i,n<.95?{x:0,z:0}:s.toward(p,q))
    i.tapUse=n<1.38&&!p.interact&&!s.pressed&&!p.dash
   }
   if(mode==='wrong'&&!s.complete&&m.source.used){
    // Use a mismatch only if it has been revealed on the HUD/antenna.
    const q=m.units.find(a=>!a.used&&a.heard&&a.signal!==m.code[s.steps])||m.units.find(a=>!a.used&&!a.heard)
    if(q){
     const n=dist(q,p)
     Object.assign(i,n<.95?{x:0,z:0}:s.toward(p,q))
     i.tapUse=q.heard&&n<1.38&&!p.interact&&!s.pressed&&!p.dash
     i.dash=false
    }
   }
   if(mode==='hot'&&!m.paid&&target&&!s.complete){
    // With a faster approach the first valve may still be cold. Wait for
    // the actual offer on the HUD before attempting a shield purchase.
    i.tapUse=!!(target.hot&&!p.dash&&!p.interact&&!s.pressed&&get('hint').textContent.includes('Погасить щитом'))
    if(d<1.28){i.x=i.z=0;i.dash=false}
    else if(d<4.2){Object.assign(i,s.toward(p,target));i.dash=false}
   }
   if(mode==='cool'&&target?.hot){
    i.tapUse=false;i.dash=false
    if(d<3.36)Object.assign(i,s.toward(p,s.start))
    else if(d<4.2)i.x=i.z=0
   }
   if(mode==='deadline'&&!s.complete){
    // Fight normally but leave the instrument alone until the window
    // closes. No test-side change to the clock or threat schedule.
    i.use=false;i.tapUse=false
   }
   if(mode==='split'&&m.flying&&!s.complete){
    // Choose the visible dock immediately, even while another pod is
    // available. This tests the optional two-trip path on normal rules.
    Object.assign(i,dist(p,m.dock)<.92?{x:0,z:0}:s.toward(p,m.dock))
    i.use=false;i.tapUse=false
   }
   const [x,z]=move(i),keys=[],tap=[]
   if(x)keys.push(x<0?'KeyA':'KeyD')
   if(z)keys.push(z<0?'KeyW':'KeyS')
   if(i.tapUse||s.complete&&i.use)tap.push('KeyE')
   if(i.alt)keys.push('KeyC')
   if(i.reload)tap.push('KeyX')
   if(i.aim&&p.charge>=100)tap.push('KeyR')
   if(i.skill&&!p.cd&&p.energy>=28)tap.push('KeyQ')
   if(i.dash&&!p.dashCd)tap.push('Space')
   let cursor
   if(i.aim){
    let u=1,q
    do{
     q=qa.stage.screen(p.x+u*(i.aim.x-p.x),p.z+u*(i.aim.z-p.z))
     u*=.75
    }while(u>.02&&(q.x<.012||q.x>.988||q.y<.012||q.y>.988))
    cursor=[Math.round(q.x*innerWidth),Math.round(q.y*innerHeight)]
   }
   const t=+s.t.toFixed(2),heard=m.units.filter(q=>q.heard).map(q=>q.signal)
   let picture
   if(!s.complete&&t>.5){
    if(m.source&&!m.source.used&&d<6.9)picture='source'
    if(m.stage==='carry'&&d<6.8&&d>3.1)picture='coupler'
    if(m.stage==='hold'&&m.progress>m.hold*.57)picture='hold'
    if(target?.hot&&d<6.2)picture='vent'
    if(target?.kind==='bleed'&&!target.hot&&d<4.5)picture='cold'
    if(target?.kind==='lifeboat'&&d<5.4)picture='pod'
    if(m.flying===1&&s.steps===0&&d>6)picture='travel'
    if(m.flying===2&&d>5)picture='pair'
    if(m.flying>0&&target===m.dock&&d<3)picture='dock'
    if(heard.length&&m.errors===0)picture='signal-'+heard.at(-1)
    if(m.errors===1)picture='mistake'
    if(mode==='deadline'&&s.limit-t<=2.5)picture='closing'
    if(mode==='split'&&!m.flying&&s.steps===1&&get('hint').textContent.includes('за второй'))picture='return'
   }else if(s.complete)picture=s.failed?'failed':'success'
   return {keys,tap,cursor,fire:!!i.fire,task:s.task,world:s.world.id,wing:s.world.wing,t,steps:s.steps,
    title:get('task').textContent,hint:get('hint').textContent,count:get('count').textContent,picture,
    layout:['task','hint','count'].filter(inspect),line:m.line,errors:m.errors,paid:m.paid||0,
    hp:Math.ceil(p.hp),shots:s.shots,hits:s.hits,kills:s.kills,loss:s.source,first:m.first,flying:m.flying,heard,
    stage:m.stage,result:m.result,reason:m.reason,done:s.done,lost:qa.stage.gl.getContext().isContextLost()}
  }
 })()`)
}
async function play([id,seed,sector,role,weapon,width]){
 const task=({wrong:'echoes',cool:'seal',deadline:'grid',split:'evac'})[id]||id
 await size(width,width*9/16);await go('?dev&qa')
 for(const [name,value] of Object.entries({seed,sector,depth:2,kind:'station',task,role,weapon}))await set(name,value)
 assert.equal(await js('devForm.elements.auto.checked'),false)
 const option=await js('devForm.elements.task.selectedOptions[0].textContent')
 assert.ok(option&&!option.includes('undefined')&&option!==task)
 await watch(id==='seal'?'hot':id)
 await tap('F3');await click('start')
 await drive({id,seed,sector,role,weapon,width,task,option})
}
async function drive({id,seed,sector,role,weapon,width,task,option,route=false}){
 const file=route?'route-'+id:id
 assert.equal(await js('window.testOutputGain(qa.bus.ctx)'),0,'silent QA bus')
 assert.equal(await js('qa.g.sim?.task'),task)
 const seen=new Set(),problems=new Set(),texts=new Set(),evidence=[]
 let pressed=false,last,n=0,interactions=0
 const start=Date.now()
 while(Date.now()-start<180000){
  const o=await js('readJob()')
  if(o.page&&route){last.done=o.page;break}
  assert.ok(!o.lost)
  last=o;n++
  if(o.done)break
  for(const field of o.layout)problems.add(field+' '+o[field])
  if(o.picture&&!seen.has(o.picture)){
   seen.add(o.picture);evidence.push({at:o.t,picture:o.picture,title:o.title,count:o.count,hint:o.hint})
   await grab(file+'-'+o.picture)
  }
  const checkPlan=o.stage==='carry'||task==='echoes'&&o.heard.length>0||task==='evac'&&o.flying===2||task==='seal'&&o.steps===1
  if(route&&checkPlan&&!o.result&&!seen.has('survey')){
   await hold([])
   if(pressed){await mouse(false,640,360);pressed=false}
   await tap('KeyM');await wait(270)
   assert.equal(await js('qa.g.page'),'survey')
   const description=await js('document.querySelector(".navObjective strong").textContent')
   if(task==='grid')assert.ok(description.includes('наверху')&&description.includes('внизу'),description)
   else assert.match(description,({echoes:/сигнал [1-3]/,seal:/клапаны · 1 \/ 2/,evac:/к шлюзу/})[task])
   const frozen=await js('qa.g.sim.t')
   await grab(file+'-survey')
   assert.equal(await js('qa.g.sim.t'),frozen)
   await tap('KeyM');await wait(60)
   assert.equal(await js('qa.g.page'),'battle')
   seen.add('survey')
   continue
  }
  if(o.hint)texts.add(o.hint)
  await hold(o.keys)
  const [x,y]=o.cursor||[width*.5,width*.25]
  if(o.cursor)await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:pressed?1:0,button:pressed?'left':'none'})
  if(pressed!==o.fire){pressed=o.fire;await mouse(pressed,x,y)}
  for(const k of o.tap){
   if(k==='KeyE')interactions++
   await tap(k)
  }
  await wait(49)
 }
 if(pressed)await mouse(false,640,360)
 await hold([])
 const {t,world,wing,hp,shots,hits,kills,paid,first,line,errors,heard,done,result,reason}=last
 const row={id,task,seed,sector,role,weapon,width,world,wing,option,t,hp,shots,hits,kills,paid,first,line,errors,heard,done,result,reason,
  interactions,observations:n,seconds:(Date.now()-start)/1000,pictures:[...seen],layout:[...problems]}
 console.log(JSON.stringify(row))
 writeFileSync(file+'.json',JSON.stringify({row,evidence,texts:[...texts],last},null,2))
 const failed=id==='wrong'||id==='deadline'
 assert.equal(done,failed?'failed':'reward',JSON.stringify(last))
 assert.equal(result,failed?'failed':'success')
 assert.ok(interactions>=(id==='deadline'?1:2))
 if(id==='wrong')assert.equal(errors,2)
 if(id==='deadline')assert.ok(t>=56&&seen.has('closing')&&hp>0&&last.steps===0)
 if(id==='split')assert.ok(seen.has('return')&&!seen.has('pair')&&last.steps===2)
 if(id==='cool')assert.equal(paid,0)
 if(id==='seal'&&!route)assert.ok(paid>0)
 if(id==='evac')assert.ok(first)
 assert.ok(texts.size>=3)
 assert.equal(problems.size,0,[...problems].join(' / '))
 if(route)return row
 assert.ok(await js('qa.bench.frozen&&qa.g.testing&&!qa.g.v.run'))
 if(id==='grid'&&!process.argv.includes('--no-replay')){
  await tap('F2');await click('replay')
  const until=Date.now()+95000
  while(!await js('devState.dataset.matched')&&Date.now()<until)await wait(320)
  assert.equal(await js('devState.dataset.matched'),'true')
  console.log('PASS grid input replay')
 }
}
async function expedition(inverted=false){
 const seed=inverted?'ОРБИТА-14':'ОРБИТА-16',width=inverted?1440:1280
 const act=id=>click(id,false)
 await size(width,width*9/16);await go('?qa')
 assert.ok(await js('!qa.g.v.run&&!qa.g.testing&&!qa.bench'))
 await act('new');await act('#seed')
 await send('Input.insertText',{text:seed});await act('start')
 assert.equal(await js('qa.g.r.seed'),seed)
 const [role,weapon]=await js('[qa.g.r.role,qa.g.r.weapon]')
 const paths=inverted?[['network','grid'],['echoes','echoes'],['seal','seal']]:[['reserve','grid'],['wrong','echoes'],['evac','evac']]
 for(const [id,task] of paths){
  const node=await js(`(async()=>{const {options}=await import('./src/run.js')
    return options(qa.g.r).find(q=>q.task==='${task}')?.id})()`)
  assert.ok(node,'missing '+task+' on '+seed)
  await act('node:'+node)
  const option=await js('document.querySelector(".destination").innerText')
  assert.ok(option&&!option.includes('undefined'))
  await wait(350);await grab('route-'+id+'-brief')
  await watch(id)
  await act('enter')
  assert.ok(await js('!qa.g.testing&&qa.g.sim.tutorial'))
  const row=await drive({id,seed,sector:0,role,weapon,width,task,option,route:true})
  if(id==='network'||id==='reserve')assert.equal(row.line,inverted?'grid':'cells')
  await wait(420);await grab('route-'+id+'-result')
  const state=()=>js('({page:qa.g.page,hp:qa.g.r.hp,c:qa.g.r.contour,seed:qa.g.r.seed})')
  const before=await state()
  assert.ok(before.hp>0)
  assert.equal(before.page,row.done)
  assert.equal(before.c.jobs[task][id==='wrong'?'lost':'won'],1)
  await go('?qa');await act('resume')
  assert.deepEqual(await state(),before)
  await act(id==='wrong'?'next':'take')
  assert.equal(await js('qa.g.page'),'map')
 }
 const state=await js('({depth:qa.g.r.depth,grid:qa.g.r.contour.grid,cells:qa.g.r.contour.cells,shelter:qa.g.r.contour.shelter,keys:qa.g.r.contour.keys,failures:qa.g.r.contour.fails})')
 assert.equal(state.depth,3)
 assert.equal(state.failures,inverted?0:1)
 assert.equal(state.grid,inverted?1:0)
 assert.equal(state.cells,inverted?1:3)
 assert.equal(state.keys,inverted?1:0)
 await wait(260);await grab('route-next-map')
 console.log('PASS mission route and reloads '+seed+' '+JSON.stringify(state))
}
try{
 const selected=process.argv.slice(2).filter(s=>!s.startsWith('--'))
 if(process.argv.includes('--route'))await expedition(process.argv.includes('--alternate'))
 else{
  const rows=cases.filter(([id])=>selected.length?selected.includes(id):!['deadline','split'].includes(id))
  assert.ok(rows.length)
  for(const row of rows)await play(row)
  console.log('PASS missions '+rows.length+' real-time keyboard and mouse scenarios')
 }
}finally{await close()}
