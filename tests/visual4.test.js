import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {beginLabels,placeHit} from '../src/impactLayout.js'
import {lightRig,atmospheres} from '../src/lightRig.js'

const freeze=Object.freeze
function separated([x,y,w,h],[a,b,c,d]){
 return Math.abs(x-a)>=w+c||Math.abs(y-b)>=h+d
}

test('Привязка цифр к экрану при смене формата, защита последней шкалы и визора',()=>{
 for(const [w,h] of [[1440,810],[1800,810],[1440,1080]]){
  const bar=freeze({x:.25,y:.22,width:.14,height:.021})
  const hero=freeze({x:.42,y:.73})
  const bars=freeze([...Array(9).fill(freeze({...bar,x:-1})),bar])
  const p=freeze({crit:true})
  const target=[bar.x*w/2,-bar.y*h/2,bar.width*w/4+2,bar.height*h/4+2]
  const visor=[(hero.x-.5)*w,(hero.y-.5)*h,24,25]
  beginLabels(bars,w,h,hero)
  const pos=placeHit(p,...target.slice(0,2),w,h,7,true,true)
  const num=placeHit(freeze({}),...visor.slice(0,2),w,h,2,true,true)
  for(const a of [pos,num]){
   assert.ok(a)
   assert.ok(separated(a,target)&&separated(a,visor))
  }
  assert.ok(separated(pos,num))
  const lane=[...pos]
  beginLabels(null,w,h,null)
  // Reusing the event does not snap it back to lane zero.
  assert.deepEqual([...placeHit(p,...target.slice(0,2),w,h,7,true,true)],lane)
  beginLabels([],w,h)
  const center=placeHit(freeze({crit:true}),...target.slice(0,2),w,h,7,true,true)
  assert.ok(Math.abs(center[0]-target[0])<.001&&Math.abs(center[1]-target[1])<.001)
 }
})

test('Ограниченный пул цифр. Индикаторы босса, навигация, края экрана',()=>{
 const w=1440,h=810,put=(x,y,b=true,m=true)=>placeHit(freeze({primary:true}),x,y,w,h,2,b,m)
 const group=[]
 beginLabels(null,w,h)
 for(let row=0;row<2;row++)for(let col=0;col<5;col++){
  const num=put(-210+col*100,row*80)
  assert.ok(num)
  for(const n of group)assert.ok(separated(n,num))
  group.push(num)
 }
 assert.equal(put(0,-150),undefined)
 beginLabels([],w,h)
 assert.equal(put(0,-323),undefined)
 assert.equal(put(-563,-136),undefined)
 assert.equal(put(0,-402),undefined)
 assert.ok(put(0,-323,false))
 assert.ok(put(-563,-136,false,false))
 for(let i=0;i<5;i++){
  const a=put(684-i*4,185)
  if(a)assert.ok(Math.abs(a[0])+a[2]<w/2-5&&Math.abs(a[1])+a[3]<h/2-5)
 }
})

const point=freeze({x:-2,z:5}),door=freeze({x:1,z:-15})
function fixture(props){
 const scene=new T.Scene(),group=new T.Group()
 scene.add(group)
 const state=freeze({w:26,h:24,door,kind:'boss',enemies:freeze([]),...props})
 const light=lightRig(scene,group,state,0x68ceff)
 const lamps=group.children.filter(x=>x.isPointLight)
 assert.equal(lamps.length,2)
 const [gate,core]=lamps
 const check=(t,q=1,reduce=false,busy=false)=>{
  light.update(t,point,q,1/60,reduce,busy)
  for(const lamp of [gate,core,light.key,light.rim,light.hemi]){
   assert.ok([lamp.intensity,...lamp.position.toArray(),...lamp.color.toArray()].every(Number.isFinite))
   assert.ok(lamp.intensity>=0)
  }
  return core.intensity
 }
 return {gate,core,light,check}
}
test('Дежурный свет пяти стражей следует видимому ядру. При отсутствии цели луч гаснет',()=>{
 assert.equal(atmospheres.length,5)
 const colors=new Set()
 for(let sector=0;sector<5;sector++){
  const enemy=freeze({boss:true,x:2,z:-3,r:1.55,jump:.31,a:Math.PI/2,age:4,phaseTime:4})
  const context={sector,enemies:freeze([freeze({}),enemy])}
  const {core,check}=fixture(context)
  const phase=check(4)
  assert.ok(core.position.x>enemy.x&&Math.abs(core.position.z-enemy.z)<.001)
  colors.add(core.color.getHex())
  const low=check(4,1,true)
  assert.ok(low<phase)
  assert.equal(check(1.2,1,true),low)
  assert.ok(check(1.2,1,false)>phase)
  assert.ok(check(4,1,true,true)<low)
  assert.ok(check(4,0,true)<low)
  const weak=fixture({sector,enemies:freeze([freeze({...enemy,weak:1})])})
  assert.ok(weak.check(4)>phase)
  assert.equal(fixture({sector}).check(0),0)
  const {gate,check:end}=fixture({...context,climax:freeze({x:-1,z:-2,at:8}),complete:true})
  const first=end(8,1,true),start=gate.intensity
  assert.ok(first>0&&end(8.7,1,true)<first)
  assert.equal(end(10,1,true),0)
  assert.ok(gate.intensity>start)
 }
 assert.equal(colors.size,5)
})
test('Каждый переход качества меняет только одну карту теней и освобождает старую',()=>{
 let frees=0
 const world=freeze({floor:()=>3,tileAt:()=>freeze({style:'hall'})})
 const {light,check,core}=fixture({sector:2,kind:'battle',world})
 const key=light.key
 for(const q of [1,2,2,0,0,1,2,1]){
  const old=key.shadow.mapSize.x,next=q===2?1536:1024
  const released=frees
  if(key.castShadow&&!key.shadow.map)key.shadow.map={dispose:()=>frees++}
  const expected=!!key.shadow.map&&(old!==next||q===0)
  check(5,q)
  assert.equal(frees-released,Number(expected))
  assert.equal(key.castShadow,q!==0)
  assert.deepEqual(key.shadow.mapSize.toArray(),[next,next])
  assert.ok(Math.abs(key.target.position.y-3)<.03)
  assert.ok(core.position.y>3)
 }
})
