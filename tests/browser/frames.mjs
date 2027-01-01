// Compare the release and its reference at fixed simulation ticks.
// The CDP transport starts a clean Chrome profile. It is not part of gameplay.
import {register} from './registration.mjs'
import {go,js,send,close,wait,size} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
const ids=process.argv.slice(2)
const fits=name=>!ids.length||ids.some(i=>i===name||i.endsWith('*')&&name.startsWith(i.slice(0,-1)))
import {mount} from './frame-stage.mjs'
const seq=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+'-'+i)
const frames=['home',...seq('suit',6),'lab-4',...seq('mob',21),'collection','gun-2','gun-7','settings','map','risk','reward','journal','links','forge','shop','death',...seq('boss',5),...seq('alarm',5),'fall-4','alarm-1-365','battle-2-264','res-0-135',...seq('battle',5),...seq('res',6),'pause','plan']
for(const name of ids)if(!name.endsWith('*')&&!frames.includes(name))frames.push(name)
try{
 await size(1600,900);await go('?qa')
 await js('('+mount.toString()+')()')
 for(const name of frames.filter(fits)){
  const state=await js('captureFrame('+JSON.stringify(name)+')')
  if(/^(battle|boss|res|suit|lab|mob)-/.test(name))await register(name,/^(suit|lab|mob)-/.test(name))
  await wait(85)
  const {data}=await send('Page.captureScreenshot',{format:'png'})
  if(!data)throw Error('Missing screenshot')
  writeFileSync(name+'.png',Buffer.from(data,'base64'))
  console.log(JSON.stringify(state))
 }
}finally{await close()}
