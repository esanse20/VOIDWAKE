import {js,wait,send} from './chrome.mjs'
import {tap} from './actions5.mjs'
const held=new Set()
async function hold(desired=[]){
 for(const key of held)if(!desired.includes(key)){
  await send('Input.dispatchKeyEvent',{type:'keyUp',code:key,key:key.slice(-1)})
  held.delete(key)
 }
 for(const key of desired)if(!held.has(key)){
  await send('Input.dispatchKeyEvent',{type:'keyDown',code:key,key:key.slice(-1)})
  held.add(key)
 }
}
async function approach(label,range=1.44){
 const limit=Date.now()+32000
 let snap
 do{
  snap=await js('window.seekSite('+JSON.stringify(label)+')')
  if(snap.absent){await hold();return false}
  if(snap.d<range){
   await hold();await wait(162);return true
  }
  await hold(snap.keys);await wait(26)
 }while(Date.now()<limit)
 throw Error('Cannot reach '+label+JSON.stringify(snap))
}
async function use(label){
 if(!await approach(label))return false
 await tap('KeyE');await wait(375)
 return true
}
export {hold,approach,use}
