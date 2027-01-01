import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {fanAdvice} from '../src/combatHud.js'
import {encounter,tick} from '../src/sim.js'
import {archivedDrive} from './archivedDrive.js'
const tape=JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/sentinel5.json.gz',import.meta.url))))
function replay(dash=-1){
 const s=encounter(structuredClone(tape.r)),alerts=[]
 s.steer=archivedDrive
 let hit
 for(const [i,c] of tape.commands.entries()){
  const b=s.enemies.find(v=>v.boss)
  if(b&&i>2320){
   const text=fanAdvice(s.p,b)
   if(text)alerts.push({i,t:s.t,text})
  }
  tick(s,dash===i?{...c,x:1,z:0,dash:true}:c)
  if(i===tape.impact.index)hit=s.p.hp
 }
 return {s,alerts,hit}
}
test('Смотритель · выстрел в упор предваряет замах, в веере нет зазора',()=>{
 const {s,alerts,hit}=replay()
 assert.equal(s.done,tape.expected.done);assert.equal(hit,0)
 for(const k of ['shots','hits','t','dealt','received','kills'])assert.equal(s[k],tape.expected[k])
 const first=alerts[0],last=alerts.find(x=>x.i===tape.impact.index)
 assert.ok(first&&last&&last.t-first.t>.87)
 assert.match(first.text,/Рывок за спину/);assert.match(last.text,/Рывок за спину/)
 assert.ok(alerts.every(q=>!q.text.includes('Между зарядами')))
})
test('Смотритель · одна команда защищает от залпа на ступени 10',()=>{
 const {s,hit}=replay(tape.impact.index-3)
 assert.ok(hit>0&&s.p.hp>0)
 assert.equal(s.perfect,7)
})
test('У веера различаются свободный край, доступный рывок и время восстановления',()=>{
 const b={x:0,z:0,wind:.25,action:'gun',salvo:[{gap:.24,a:0,count:9,r:.2}]},p={x:0,z:2,r:.42,dashCd:.5}
 assert.match(fanAdvice(p,b),/Уйдите за край/)
 assert.match(fanAdvice({...p,dashCd:.24},b),/Рывок/)
 assert.match(fanAdvice({...p,z:-2},b),/Вне веера/)
 assert.equal(fanAdvice({...p,z:5.3},b),'')
 assert.equal(fanAdvice(p,{...b,action:'beam'}),'')
 assert.equal(fanAdvice(p,{...b,wind:0}),'')
})
