import {close,go,size,js,wait} from './chrome.mjs'
import {click,evaluate,page,shape,capture,tap} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1280,720);await go('?qa')
 await click('new');await click('start');await page('map');await capture('initial')
 await click('ledger');await page('ledger');await shape('ledger')
 await capture('state')
 await click('leaf:route');await click('leaf:notes');await tap('Escape','Escape');await page('map')
 const previews=await evaluate(async()=>{
  const {start,route,branches}=await import('./src/run.js')
  const {map}=await import('./src/routeUi.js')
  const root=document.querySelector('main'),over=[],words=new Set()
  let cards=0
  for(let season=0;season<4;season++)for(let k=0;k<5;k++){
   const r=start('ШЛЮЗ-'+season,'titan','hammer',season===3?10:0,{protocols:season===3?['shift','outage','hounds']:[]})
   r.sector=k
   if(season===1)Object.assign(r.contour,{spores:3,grid:-2,shelter:-1,keys:2,arm:true,flags:['charted','lens']})
   if(season===2)Object.assign(r.contour,{grid:2,shelter:1,cells:4,arm:true})
   const a=route(r)
   for(let d=0;d<8;d++)for(const n of a[d]){
    r.depth=d;r.path=[];r.cleared=k*8+d;let target=n
    for(let i=d-1;i>=0;i--){
     target=a[i].find(v=>v.next.includes(target.id)&&!v.closed)
     r.path.unshift(target.id)
    }
    const key=[n.kind,n.task,n.trial,n.branch,n.closed,n.reason,n.mutation,n.formation,n.access,k,season].join(' ')
    if(words.has(key))continue
    words.add(key)
    root.innerHTML=map({r,c:{node:n.id}});cards++
    const f=root.querySelector('.flightPlan').getBoundingClientRect()
    for(const node of root.querySelectorAll('.flightPlan>div,.flightPlan>button,.lineStrip,.logline,header,.node span')){
     const b=node.getBoundingClientRect()
     if(node.scrollWidth>node.clientWidth+4||node.scrollHeight>node.clientHeight+5||
       (node.parentElement.classList.contains('flightPlan')&&(b.bottom>f.bottom-4||b.top<f.top+2))||
       (node.parentElement.classList.contains('node')&&b.bottom>f.top))
      over.push([key,node.className,node.innerText.slice(0,32),Math.ceil(b.bottom-f.bottom),node.scrollWidth-node.clientWidth])
    }
   }
  }
  qa.render()
  return {cards,count:over.length,over:over.slice(0,8)}
 })
 console.log('cards',JSON.stringify(previews))
 const jump=(k,d,c={})=>evaluate(async(sector,depth,contour)=>{
  const {start,branches,route}=await import('./src/run.js')
  const {adjust}=await import('./src/contour.js')
  const r=qa.g.v.run=start('КОМПАС','vanguard','blade',0,{contract:'medic'})
  r.sector=sector;r.depth=depth;r.cleared=8*sector+depth
  adjust(r,'Фильтры открыты',{spores:1,grid:1})
  Object.assign(r.contour,contour)
  const a=route(r)
  for(let i=0;i<depth;i++)r.path.push(a[i][1].id)
  qa.go('map')
  return Object.fromEntries(branches(r).map(q=>[q.branch||q.id,q.id]))
 },k,d,c)
 const row=await jump(0,4)
 await click('node:'+row.shortcut);await capture('closed')
 assert.ok(await js('document.querySelector(\'[data-a="enter"]\').disabled'))
 await tap('Enter','Enter');await page('map')
 await click('node:'+row.bold);await capture('quarantine')
 const garden=await jump(2,4,{cells:4,grid:-2,spores:3,keys:0})
 await click('node:'+garden.shortcut);await capture('shortcut')
 await click('ledger');await click('leaf:notes');await capture('notes');await click('back')
 await jump(1,7)
 await click('trial');await capture('trial')
 assert.equal(await js('qa.g.r.contour.arm'),true)
 await click('trial')
 assert.equal(await js('qa.g.r.contour.arm'),false)
 assert.equal(previews.count,0)
 console.log('PASS map, decisions, keyboard guard, recovery, trial opt-in')
}finally{await close()}
