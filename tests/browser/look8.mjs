import {go,close,size,shot,js,wait} from './chrome.mjs'
import {click} from './actions5.mjs'
import assert from 'node:assert/strict'
try{
 await size(1440,810);await go('?qa')
 for(const [w,h] of [[1440,810],[1024,768],[1600,740]]){
  await size(w,h);await wait(250);await shot('home'+w+'.png')
  const info=await js("(()=>{const r=document.querySelector('nav').getBoundingClientRect();return [r.x+r.width/2-innerWidth/2,qa.stage.gl.info.render.calls]})()")
  assert.ok(Math.abs(info[0])<1&&info[1]>0&&info[1]<40,JSON.stringify(info))
 }
 await size(1440,810)
 for(const [action,key] of [['new','new'],['brief','brief'],['btab:duty','duty'],['back','prep'],['back','menu'],['settings','settings'],['back','home'],['academy','academy']]){
  await click(action);await shot(key+'.png')
 }
}finally{await close()}
