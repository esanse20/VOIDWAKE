import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {isolated} from './relocate.js'
import {effectLevel,voiceLimit,localSound} from '../src/audio.js'
import {beginLabels,placeHit} from '../src/impactLayout.js'
import {demonstration} from './demonstrator9.js'
import {warnings} from '../src/telegraph.js'
import * as T from '../vendor/three.module.min.js'

test('Сигнал урона сохраняет запас голосов, шаги не заглушают удар',()=>{
 const alert=effectLevel('warn',26,true,true),foot=effectLevel('step',15,true,true)
 assert.equal(alert,1)
 assert.ok(foot<effectLevel('step',15,false,true))
 assert.ok(foot<effectLevel('blade',15,true,true))
 assert.ok(voiceLimit('step')<voiceLimit('blade')&&voiceLimit('blade')<voiceLimit('warn'))
 const p={x:0,z:0},at=x=>localSound({x,z:0},p,0)
 assert.ok(at(4).pan>0&&at(-4).pan<0&&at(14).gain<at(4).gain)
})
test('Угрозы · подчёркнута только пересекающая игрока полоса без укрытия',()=>{
 const lines=[0,3,-4].map(z=>({kind:'line',x:-4,z,a:Math.PI/2,r:8,width:1.55,delay:1,time:.17,owner:{type:'coil'}}))
 const stage={root:new T.Scene()},s={w:10,h:10,t:.83,p:{x:0,z:0,r:.37},warns:lines,lineOfSight:()=>true}
 warnings(stage,s)
 const targets=()=>stage.riskPool.map(o=>o.material.uniforms.contact.value)
 assert.deepEqual(targets(),[1,0,0]);s.p.z=3;warnings(stage,s)
 assert.deepEqual(targets(),[0,1,0]);s.lineOfSight=()=>false;warnings(stage,s)
 assert.deepEqual(targets(),[0,0,0])
})
test('Числа урона учитывают четырнадцатую шкалу и вызванных существ',()=>{
 const bars=Array.from({length:20},(_,i)=>({x:i===19?0:.81,y:0,width:.06,height:.015}))
 beginLabels(bars,1440,810,{x:.34,y:.5})
 const placed=placeHit({primary:true},0,0,1440,810,2,false,false)
 assert.ok(placed&&(placed[0]!==0||placed[1]!==0))
})
function corridor(){
 const r=start('ЛАБ-1','vanguard','blade')
 r.node={id:'0-0',kind:'battle',depth:0,task:'clear'}
 const s=encounter(r),p=s.p
 Object.assign(p,{x:s.door.x,z:s.door.z+2.7,vz:-6,vx:0})
 isolated(s);s.complete=true
 return s
}
test('Шлюз после зачистки принимает одиночное нажатие в последнем полушаге',()=>{
 const s=corridor()
 tick(s,{tapUse:true,use:true,z:-1})
 assert.ok(!s.leaving)
 for(let j=0;j<7;j++)tick(s,{z:-1})
 assert.ok(s.leaving)
 for(let j=0;j<17;j++)tick(s)
 assert.equal(s.done,'reward')
 const back=corridor()
 tick(back,{tapUse:true,use:true,z:-1})
 for(let j=0;j<12;j++)tick(back,{z:1})
 for(let j=0;j<19;j++)tick(back,{z:-1})
 assert.ok(!back.leaving&&!back.done)
})
test('Перенос щита в подсказке работает после стыковки и снимает шесть секунд',()=>{
 const scene=demonstration('escort'),s=scene.s,t=s.limit
 for(let i=0;i<192;i++){
  scene.frame(i)
  if(s.target.powered)assert.ok(s.target.docked)
 }
 assert.ok(s.target.powered)
 assert.equal(t-s.limit,6)
})
