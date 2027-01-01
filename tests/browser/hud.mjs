import {go,js,shot,size,close} from './chrome.mjs'
import assert from 'node:assert/strict'
try{
 await go('?qa')
 await js(`(async()=>{
  const {g,stage,go,tick}=qa
  const {roles,weapons}=await import('./data/gear.js')
  const {start}=await import('./src/run.js'),{encounter}=await import('./src/sim.js')
  const {refresh}=await import('./src/ui.js'),{deliberate}=await import('./tests/choices.js')
  const view=(role,gun,n=0,mods=[])=>{
   const r=start('ЗАТВОР-55',role,gun)
   r.sector=n;r.depth=7;r.mods=mods
   r.node={kind:'boss',id:'7-0',depth:7,task:'boss'}
   const s=g.sim=encounter(r)
   s.tutorial=false
   g.testing=true;go('battle');g.page='frame'
   return s
  }
  const rect=e=>e.getBoundingClientRect()
  const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
  const at=id=>document.getElementById(id)
  window.checkHud=()=>{
   let cases=0,errors=[]
   for(const role of roles)for(const w of weapons){
    const s=view(role.id,w.id,2,['saving']),p=s.p
    s.t=4
    for(const ratio of [.56,1,1.3]){
     p.charge=ratio===1?100:ratio===1.3?0:56
     p.res=ratio===1.3?3.5:0;p.energy=ratio===1?1:44;p.cd=ratio===.56?2:0
     if(w.cell)s.kit.loading=ratio===.56?w.reload*.5:0
     refresh(g,stage)
     for(const id of ['res','altLine','ultimate','dash','skill','ammoText']){
      const el=at(id)
      if(!el)continue
      if(el.scrollWidth>el.clientWidth+1&&el.clientWidth||el.offsetHeight>110&&id!=='altLine')errors.push([role.id,w.id,id,el.offsetHeight,el.scrollWidth,el.clientWidth])
      if(el.matches('.skill')&&overlap(rect(el.querySelector('kbd')),rect(el.lastChild)))errors.push([role.id,w.id,id,'key'])
     }
     if(!at('altLine').textContent.includes('16 эн.')||at('altLine').classList.contains('empty')!==(p.energy<16))errors.push([role.id,w.id,'cost'])
     if(!at('ultimate').contains(at('charge')))errors.push('gauge')
     cases++
    }
   }
   return {cases,errors:errors.slice(0,8)}
  }
  window.hitTest=(role,gun,reduce,n=3)=>{
   const a=g.v.settings
   a.reduce=reduce
   const s=view(role,gun,n,['claw','fang','mirror','frost','shatter','drone','link','rapid','twin','scope','echo','prism'])
   let frames=0,dense=0,max=0,labels=0,bad=0,crit=0
   for(let j=0;j<1100&&!s.complete&&!s.p.death;j++){
    tick(s,deliberate(s))
    if(j%6)continue
    stage.draw(s,.1,a);refresh(g,stage)
    const list=Array.from(document.querySelectorAll('#numbers i:not([hidden])'))
    const slots=list.map(rect),b=at('chief')
    labels+=list.length
    if(list.some(x=>x.classList.contains('critical')))crit++
    max=Math.max(max,list.length)
    if(list.length>1)dense++
    for(let i=0;i<list.length;i++){
     if(!b.hidden&&overlap(rect(b),slots[i]))bad++
     for(let k=i+1;k<list.length;k++)if(overlap(slots[i],slots[k]))bad++
    }
    frames++
   }
   return {frames,dense,max,labels,crit,bad}
  }
  window.hitFrame=(role,gun,n)=>{
   const a=g.v.settings;a.reduce=false
   const s=view(role,gun,n,['claw','fang','frost','shatter','drone','link','twin','scope','echo','prism'])
   s.p.charge=100
   for(let j=0;j<720&&!s.complete;j++){
    tick(s,deliberate(s))
    if(j%3)continue
    stage.draw(s,.05,a);refresh(g,stage)
    if(j>181&&document.querySelectorAll('#numbers i:not([hidden])').length>=3&&document.querySelector('#numbers .critical:not([hidden])')&&s.p.res>0)return [s.t,s.p.res,s.enemies.length]
   }
   return [s.t,s.p.res,s.enemies.length]
  }
 })()`)
 for(const [w,h] of [[1440,810],[960,620],[2150,900]]){
  await size(w,h)
  const hud=await js('checkHud()')
  console.log(w,h,JSON.stringify(hud));assert.equal(hud.errors.length,0);assert.equal(hud.cases,10*11*3)
 }
 await size(1600,900)
 for(const [role,id,reduce,n] of [['sniper','plasma',false,2],['vanguard','blade',false,3],['conduit','arc',true,1],['ghost','scatter',true,4]]){
  const tally=await js(`hitTest('${role}','${id}',${reduce},${n})`)
  console.log(id,JSON.stringify(tally))
  assert.ok(tally.labels>15&&tally.dense>0&&tally.crit>0&&tally.bad===0)
  console.log('frame',await js(`hitFrame('${role}','${id}',${n})`))
  await shot('hits-'+id+'.png')
 }
 console.log('PASS controls, costs, rapid hits, reduced motion and chief warnings')
}finally{await close()}
