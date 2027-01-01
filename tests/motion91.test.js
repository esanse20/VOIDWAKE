import test from 'node:test'
import assert from 'node:assert/strict'
import {fixed} from './rigCases.js'
import {tick} from '../src/sim.js'
import {animateHero,makeHero} from '../src/hero.js'
import {armFlash,eventLight} from '../src/discharge.js'
import {flinchAt} from '../src/contact.js'

test('Сброс засчитывает последнее видимое деление, без срабатывания за такт до начала',()=>{
 for(const weapon of ['rifle','scatter','plasma'])for(const [at,ok] of [[.415,0],[.425,1],[.699,1],[.701,0]]){
  const [s]=fixed([],'sniper','',weapon)
  Object.assign(s.kit,{used:s.weapon.cell,loading:(1-at)*s.weapon.reload})
  tick(s,{reload:true})
  assert.equal(s.stats.quick,ok,weapon+' '+at)
  assert.equal(s.kit.boost,!!ok)
 }
})

test('Тяжёлое попадание сдвигает корпус уже на стоп-кадре. Рывок отменяет паузу в первый доступный такт',()=>{
 const [s,p,e]=fixed([],'titan','','hammer')
 tick(s,{alt:true,aim:e})
 for(let i=0;i<60&&!s.stop;i++)tick(s)
 assert.ok(s.stop>0&&flinchAt(e,s.t)>.3)
 assert.equal(flinchAt(e,s.t+.24),0)
 p.dashCd=1/60
 tick(s,{dash:true,x:1})
 assert.ok(p.dash>0&&s.stop===0)
})

test('Полюс · двойной замах, отложенный второй удар и полный круг. Дуга следует реальному острию и остаётся внутри сектора',()=>{
 for(const mode of ['chain','pause','heavy']){
  const [s,p,e]=fixed([],'vanguard','','blade'),hero=makeHero('vanguard','blade')
  let side=0
  const trail=[],stage={s,elevation:()=>0,intensity:1,radiance:{glow(){},line(...args){trail.push(args)},crescent(){}}}
  for(let n=0;n<94;n++){
   const input=mode==='heavy'?{alt:n===0}:{tapFire:n===0||n===(mode==='pause'?38:22)}
   tick(s,{...input,aim:e})
   hero.position.set(p.x,0,p.z);hero.rotation.y=p.a
   animateHero(hero,p,1/60,s.t)
   armFlash(stage,hero,s,1)
   const cut=s.effects.find(v=>v.edge&&v.shot===(mode==='heavy'?1:2))
   if(!cut)continue
   assert.equal(cut.reverse,mode==='chain')
   trail.length=0
   eventLight(stage,cut,s.t,1)
   if(!trail.length)continue
   const [mx,my,mz,x,,z]=trail[0]
   assert.deepEqual([mx,my,mz],stage.mouth.toArray())
   assert.ok(Math.abs(Math.hypot(x-cut.x,z-cut.z)-cut.r)<1e-6)
   const theta=Math.atan2(x-cut.x,z-cut.z)-cut.a,angle=Math.atan2(Math.sin(theta),Math.cos(theta))
   assert.ok(Math.abs(angle)<=cut.arc/2+1e-6)
   if(mode==='heavy'){
    const a=Math.atan2(mx-cut.x,mz-cut.z)-cut.a
    assert.ok(Math.abs(Math.cos(theta-a)-1)<1e-6)
    if(Math.abs(angle)>2.7)side++
   }else if((mode==='chain'?-1:1)*angle>1.1)side++
  }
  assert.ok(side>0,mode)
 }
})
