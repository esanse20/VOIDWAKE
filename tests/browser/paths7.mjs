import {go,js,send,close,wait,size,shot} from './chrome.mjs'
import {evaluate,click} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await go('?qa')
 await js("qa.command('new');qa.command('start');qa.command('journal');qa.command('kit:links')")
 for(const [w,h,d]of [[1024,640,1],[1440,810,1],[1470,870,2]]){
  await size(w,h,d);await wait(140)
  const data=await evaluate(async()=>{
   const r=qa.g.r,saved=r.weapon,{weapons}=await import('./data/gear.js')
   const {doctrine}=await import('./data/fieldcraft.js')
   const bad=[]
   for(const w of weapons){
    r.weapon=w.id;qa.render()
    const table=document.querySelector('.tactics7')
    if(table?.querySelectorAll('article').length!==2)throw Error('Missing paths '+w.id)
    for(const p of doctrine[w.id].paths)if(!table.textContent.includes(p.move))bad.push([w.id,p.title])
    for(const node of table.querySelectorAll('button,strong,p,small,.pathGear')){
     const b=node.getBoundingClientRect(),box=table.getBoundingClientRect()
     if(b.left<box.left-.5||b.right>box.right+.5||node.scrollWidth>node.clientWidth+4||node.scrollHeight>node.clientHeight+5)bad.push([w.id,node.className,node.textContent.slice(0,27)])
    }
   }
   r.weapon=saved;qa.render()
   return bad
  })
  console.log(w,h,d,data)
  assert.deepEqual(data,[])
  if(d===2)await shot('paths7.png')
 }
 await click('_.tactics7 .pathPin')
 assert.equal(await js('qa.g.r.wish'),'back')
 await go('?qa');await js("qa.command('resume');qa.command('journal');qa.command('kit:links')")
 assert.equal(await js("document.querySelector('.tactics7 .pick').textContent.trim()"),'Снять отметку')
 console.log('PASS 22 paths, persistent wish')
}finally{await close()}
