import {js,send,wait,shot} from './chrome.mjs'
import assert from 'node:assert/strict'
export const evaluate=(fn,...args)=>js('('+fn.toString()+')(...'+JSON.stringify(args)+')')
export const at=async (expr,ms=5500)=>{
 const end=Date.now()+ms
 do{if(await js(expr))return;await wait(45)}while(Date.now()<end)
 throw Error('Condition timed out '+expr+' / '+await js('document.body.className'))
}
export const page=name=>at('qa.g.page==='+JSON.stringify(name))
export async function click(a,settle=90){
 const pos=await evaluate(action=>{
  const sel=action.startsWith('_')?action.slice(1):'[data-a="'+action+'"]'
  const el=[...document.querySelectorAll(sel)].find(n=>n.getClientRects().length)
  if(!el||el.disabled)return [false,document.body.className,el?.textContent?.slice(0,20)]
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  const f=el.getBoundingClientRect(),x=f.x+f.width*.5,y=f.y+f.height*.5,p=document.elementFromPoint(x,y)
  return [el.contains(p),x,y,p?.tagName,p?.className?.baseVal||String(p?.className)]
 },a)
 assert.ok(pos[0],'Unavailable '+a+' '+JSON.stringify(pos))
 const [,x,y]=pos
 for(const type of ['mouseMoved','mousePressed','mouseReleased']){
  await send('Input.dispatchMouseEvent',{type,button:type==='mouseMoved'?'none':'left',x,y,buttons:type==='mousePressed'?1:0,clickCount:1})
 }
 await wait(settle)
}
export async function tap(code,key=code.replace('Key','').toLowerCase()){
 for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key})
 await wait(100)
}
export async function capture(name){
 await wait(160);await shot(name+'.png')
}
export async function shape(name,selector='button,h1,h2,.roleInfo,header,.keys,.slot,.card,p'){
 const bad=await evaluate(sel=>[...document.querySelectorAll(sel)].filter(n=>n.offsetWidth&&(n.scrollWidth>n.clientWidth+4||n.scrollHeight>n.clientHeight+6)).map(n=>[n.className||n.tagName,n.innerText.slice(0,36),n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]),selector)
 assert.deepEqual(bad,[],name+' '+JSON.stringify(bad.slice(0,10)))
}
