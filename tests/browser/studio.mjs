// The art viewer is a separate document, reached through local HTTP only.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {go,js,send,shot,size,close,wait} from './chrome.mjs'

async function mount(){
 const $=id=>document.getElementById(id)
 const raf=()=>new Promise(ok=>requestAnimationFrame(ok))
 const rows={items:{},steps:0,moves:0,weapons:0,forms:0,plans:0,rooms:0}
 const set=(key,v)=>{
   const el=$('opt-'+key)
   if(!el)throw Error(key+' missing for '+location.hash)
   if(el.type==='checkbox')el.checked=!!v
   else{el.value=v;if(el.value!==String(v))throw Error(key+' unavailable '+v+' '+location.hash)}
   el.dispatchEvent(new Event('change',{bubbles:true}))
 }
 const drag=t=>{
   $('frameSlide').value=t
   $('frameSlide').dispatchEvent(new Event('input',{bubbles:true}))
 }
 const tab=kind=>document.querySelector('[data-group="'+kind+'"]').click()
 const values=key=>[...$('opt-'+key).options].map(o=>o.value)
 const items=()=>[...$('shelf').querySelectorAll('button')]
 const pick=id=>document.querySelector('[data-item="'+id+'"]').click()
 const gl=$('plate').getContext('webgl2')
 async function check(what){
   await raf()
   const err=gl.getError()
   if(err||gl.isContextLost()||!$('error').hidden||!$('stats').textContent)throw Error([what,location.hash,err,$('error').textContent].join(' '))
   for(const node of [$('shelf'),$('tools'),$('frame').parentElement,document.documentElement]){
     if(node.scrollWidth>node.clientWidth+1)throw Error('overflow '+what+' '+node.id+' '+[node.scrollWidth,node.clientWidth])
   }
   if([...document.images].some(i=>i.complete&&!i.naturalWidth))throw Error('Нет изображения '+what)
   rows.steps++
 }
 $('run').click()
 const palette=[...document.querySelectorAll('.swatches i')]
 if(palette.length!==6||palette.some(x=>x.offsetWidth<17||getComputedStyle(x).backgroundImage==='none'))throw Error('Покрытия не видны')
 const address=async expected=>{
  // The model changes synchronously. Consecutive address-bar updates are coalesced.
  const limit=performance.now()+800
  while(!expected()&&performance.now()<limit)await raf()
  if(!expected())throw Error('Missing link for current item '+location.hash)
 }
 const all=async(kind)=>{
   tab(kind)
   const list=items()
   rows.items[kind]=list.length
   for(const el of list){
     el.click();drag(23);await check(el.dataset.item)
     if(!el.matches('[aria-pressed=true]'))throw Error('wrong immediate selection')
     await address(()=>location.hash.slice(1).split('?')[0]===kind+'/'+el.dataset.item)
     if(kind==='crew'){
       for(const w of values('weapon')){set('weapon',w);set('clip','attack');drag(8);await check(w);rows.weapons++}
       set('weapon','rifle')
       for(const id of values('clip')){set('clip',id);drag(21);await check(id);rows.moves++}
     }else if(kind==='boss'||kind==='beasts'){
       for(const id of values('clip')){set('clip',id);drag(42);await check(id);rows.forms++}
       if(kind==='boss'){
         set('clip','attack')
         for(const phase of [1,2,3]){
           set('phase',phase)
           for(const a of values('action')){set('action',a);drag(56);await check(a)}
         }
       }else{
         set('elite',true)
         for(const n of [1,2,3,4]){set('variant',n);drag(12);await check(n)}
         set('elite',false)
       }
     }else if(kind==='decks'){
       for(const ex of values('example').slice(1)){set('example',ex);await check(ex);rows.plans++}
       set('wing',true);await check('wing')
       if($('opt-point').value!=='echo')throw Error('no annex')
       for(const room of values('room')){set('room',room);await check(room);rows.rooms++}
       set('room','roam');set('wing',false)
     }else if(kind==='fx'){
       for(const n of [1,7,17,45,79]){drag(n);await check('pulse '+n)}
     }
   }
   return rows
 }
 // No downloads to the real Downloads folder. Validate the generated PNG
 // from the detached anchor, while retaining the actual renderer path.
 HTMLAnchorElement.prototype.click=function(){window.snap=this.href}
 Object.assign(window,{set,drag,tab,items,pick,check,all,rows,address})
 return [location.hash,document.fonts.status]
}
try{
 await js('localStorage.setItem("studio-test","eos")')
 const before=await js('JSON.stringify(localStorage)')
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`
  if(location.pathname.startsWith('/studio/')){
   window.storageAccess=[]
   for(const n of ['getItem','setItem','removeItem','clear']){
    const fn=Storage.prototype[n]
    Storage.prototype[n]=function(...args){storageAccess.push(n);return fn.apply(this,args)}
   }
  }`})
 await go('studio/#crew/vanguard')
 console.log(await js('('+mount.toString()+')()'))
 const act=s=>js('(async()=>{'+s+'})()')
 const take=async(name,s)=>{
   await act(s+';await check("'+name+'")')
   await shot(name+'.png')
 }
 await take('crew','drag(24)')
 await take('aim',`pick('sniper');set('clip','aim');set('pack',true);document.getElementById('opt-paint-tempo').click();drag(32)`)
 await take('clay',`document.getElementById('opt-light-field').click();set('material','clay')`)
 for(const m of ['wire','form','normal','real'])await act(`set('material','${m}');await check('${m}')`)
 await take('wing',`tab('decks');pick('4');set('wing',true)`)
 await act(`document.getElementById('seed').value='ОРБИТА-44';document.getElementById('generate').click();set('room','2-1');set('point','door');await check('own seed')`)
 await act("await address(()=>location.hash.includes('point=door')&&location.hash.includes('room=2-1'))")
 const link=await js('decodeURIComponent(location.hash)')
 assert.ok(link.includes('seed=ОРБИТА-44')&&link.includes('room=2-1')&&link.includes('point=door'))
 await take('effect',`tab('fx');pick('cone');drag(62)`)
 await take('beasts',`tab('beasts');pick('morph');set('phase',2);set('elite',true);set('variant',4);drag(25)`)
 await take('boss',`tab('boss');pick('horizon');set('phase',3);set('clip','attack');drag(62)`)
 await take('parts',`tab('parts');pick('echo')`)
 await take('seal',`tab('signs');pick('m7')`)
 await wait(100)
 const png=await js('document.getElementById("capture").click();snap')
 assert.ok(png.startsWith('data:image/png;base64,')&&png.length>4000)
 writeFileSync('seal-export.png',Buffer.from(png.split(',')[1],'base64'))
 await take('wide',`tab('crew');document.getElementById('wide').click();await new Promise(r=>requestAnimationFrame(r));drag(3);document.getElementById('step').click()`)
 assert.equal(await js('document.getElementById("frameSlide").value'),'4')
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'})
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape'})
 assert.equal(await js('document.body.classList.contains("expanded")'),false)
 for(const [w,h,d] of [[1024,768,1],[1470,840,2],[820,960,1],[390,844,1]]){
   await size(w,h,d)
   await take('width-'+w,`await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`)
 }
 await size()
 if(!process.argv.includes('--short')){
  for(const name of ['crew','arms','beasts','boss','parts','signs','fx','decks']){
    console.log(name,await js(`window.all("${name}")`))
  }
  const r=await js('rows')
  // 6.0 adds four pilots, their four resonances, and two original HUD icons.
  assert.deepEqual(Object.values(r.items),[10,11,16,5,66,67,22,5])
  assert.equal(r.weapons,110);assert.equal(r.moves,170);assert.equal(r.plans,60)
 }
 assert.deepEqual(await js('storageAccess'),[])
 assert.equal(await js('JSON.stringify(localStorage)'),before)
 assert.equal(await js('!!window.qa||!!window.dev'),false)
 assert.ok(await js(`performance.getEntriesByType('resource').every(e=>e.name.startsWith(location.origin+'/')||e.name.startsWith('data:'))`))
 console.log('PASS Студия',JSON.stringify(await js('rows')))
}finally{await close()}
