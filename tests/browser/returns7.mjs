import {plate} from './bookShot7.mjs'
import {go,close,js,size,wait} from './chrome.mjs'
import {click,tap,page,shape,evaluate,capture} from './actions5.mjs'
import assert from 'node:assert/strict'
import {setupControlled} from './controlled.mjs'
try{
 await go('?qa');await size(960,620,process.argv.includes('--book')?2:1);await evaluate(setupControlled)
 await evaluate(async()=>{
   await take.startRoom({role:'vanguard',weapon:'blade',kind:'battle',sector:0,seed:'ВЕГА-1',charge:0,node:{kind:'battle',id:'0-0',depth:0,task:'clear'}})
   const {deliberate}=await import('./tests/choices.js'),{holdPosition}=await import('./tests/threshold7.js')
   const {refresh}=await import('./src/ui.js'),{g,stage}=qa,s=take.s
   window.stepUntil=stop=>{
    let n=0
    for(;n<9800&&!stop(s)&&!s.done;n++)qa.tick(s,holdPosition(s,deliberate(s)))
    if(!stop(s))throw Error('Did not arrive')
    s.resetCamera=true;take.paint();refresh(g,stage)
    return n
   }
   window.runToFlag=()=>{
    let n=0,steps=0
    // Follow the displayed guidance only. The test is not given tile
    // indices or the position of the scanner.
    for(;n<2900&&s.navigation;n++){
     const toward=s.toward(s.p,s.navigation.to)
     qa.tick(s,toward)
     if(n%4===0){refresh(g,stage);steps++}
    }
    s.resetCamera=true;take.paint()
    const {x,z}=s.world.scan
    return {n,d:Math.hypot(s.p.x-x,s.p.z-z),steps}
   }
   take.paint()
 })
 await tap('KeyM');await page('survey')
 assert.ok(await js("document.querySelector('.jumpList').innerText.includes('Неизвестный')"))
 await click('_[data-sheet=legend]');await capture('key')
 await click('_[data-sheet=log]');await click('_[data-sheet=route]')
 await click('_.jump7:first-of-type')
 assert.ok(await js("!!document.querySelector('[data-unpin]')"))
 await tap('KeyM');await page('battle')
 assert.equal(await js("!!qa.g.sim.navigation"),true)
 await js('stepUntil(s=>s.complete)')
 await tap('KeyM');await page('survey')
 await shape('Видимые действия','.sheetTabs button,.navGrid,.navInfo,.jump7,.navPlotFoot')
 const data=await js("document.querySelector('.jumpList').innerText")
 const number=await js("[...document.querySelectorAll('.jump7')].find(b=>/Сканер/.test(b.innerText))?.dataset.return")
 assert.ok(number,data)
 await click('_[data-return="'+number+'"]')
 await capture('backtrack');await plate('pilot-backtrack')
 await tap('Escape','Escape');await page('battle')
 const path=await js('runToFlag()')
 assert.ok(path.steps>=10&&path.d<1.6,JSON.stringify(path))
 await capture('scanner');await plate('pilot-scanner')
 console.log('PASS scanner reached via displayed path, small window',JSON.stringify(path))
 await size(1470,840,2)
 await tap('KeyM');await page('survey');await click('_[data-unpin]');await capture('deck');await plate('pilot-deck')
 await click('_[data-sheet=log]');await tap('KeyM');await tap('KeyM')
 assert.equal(await js("document.querySelector('[data-sheet=log]').getAttribute('aria-pressed')"),'true')
 await click('_[data-sheet=route]');await shape('Знаки','.sheetTabs button,.navGrid,.navInfo,.jump7,.navPlotFoot')
 assert.ok(await js("!document.querySelector('.returnHint').hidden"))
 console.log('PASS sheet focus and return route, Retina')
}finally{await close()}
