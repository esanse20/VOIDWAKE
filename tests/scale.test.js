import test from 'node:test'
import assert from 'node:assert/strict'
import {RenderScale} from '../src/renderScale.js'
const feed=(m,n,t)=>Array.from({length:n},()=>m.sample(t)).filter(Boolean).length
const retina=()=>new RenderScale(2,1470,2)
test('Холст • штатные частоты, пауза и разовая задержка сохраняют полную плотность',()=>{
 for(const rate of [30,60,90,120,144]){
  const m=retina()
  assert.equal(feed(m,rate*6,1/rate),0)
  assert.equal(feed(m,16,0),0)
  assert.equal(m.sample(.083),false)
  assert.equal(feed(m,rate*3,1/rate),0)
  assert.equal(Math.round(m.ratio*m.width),2880)
 }
})
test('Холст • при длительном дефиците две ступени, передышка после изменения и сброс',()=>{
 const m=retina()
 feed(m,90,1/60)
 assert.equal(feed(m,4,1/30),0)
 assert.equal(m.sample(1/30),true)
 assert.equal(Math.round(m.ratio*m.width),2480)
 assert.equal(feed(m,8,1/30),0)
 assert.equal(feed(m,63,1/30),1)
 assert.equal(Math.round(m.ratio*m.width),2160)
 assert.equal(feed(m,600,1/60),0)
 assert.equal(feed(m,60,.082),0)
 m.reset()
 assert.equal(m.ratio,m.base)
 assert.equal(Math.round(m.ratio*m.width),2880)
})
test('Холст • небольшие окна, среднее и низкое качество не трогаем',()=>{
 for(const [q,w,dpr,px] of [[2,1920,1,1920],[2,1000,2,2000],[1,1470,2,1800],[1,3440,1,1800],[0,900,2,720]]){
   const m=new RenderScale(q,w,dpr)
   feed(m,120,.016)
   assert.equal(feed(m,120,.055),0)
   assert.equal(Math.round(m.ratio*m.width),px)
 }
})
test('Холст • начальная подготовка, разрозненные пропуски и фиксированная серия',()=>{
 const m=retina()
 assert.equal(feed(m,8,.083),0)
 for(let n=0;n<40;n++){assert.equal(m.sample(.04),false);assert.equal(feed(m,10,1/60),0)}
 m.locked=true
 assert.equal(feed(m,75,.083),0)
})
