import {test} from 'node:test'
import assert from 'node:assert/strict'
import {toggleDay,leaveDay,preferences,readySign} from '../src/briefing.js'
import {roles} from '../data/gear.js'
import {matching} from '../data/styles.js'
import {protocols} from '../data/expedition.js'
const v={wins:1}
const kit=(r,style)=>({role:r.id,weapon:r.weapon,level:7,seed:'СЕВЕР-3',daily:false,
 specialty:style.id,protocols:Object.keys(protocols),contract:'abyss'})
test('Просмотр условий дня и возврат сохраняют код, оружие, уровень и все стили',()=>{
 for(const r of roles)for(const style of matching(r.id)){
  const c=kit(r,style),before=structuredClone(c)
  toggleDay(c,'2026-12-31')
  assert.deepEqual(preferences(v,c),{})
  assert.equal(c.role,'vanguard');assert.equal(c.weapon,'blade')
  assert.equal(c.level,0);assert.equal(c.seed,'2026-12-31')
  assert.match(readySign(v,c),/disabled/)
  toggleDay(c,'2027-01-01')
  assert.deepEqual(c,before)
  assert.equal(preferences(v,c).specialty,style.id)
 }
})
test('Своя настройка после открытия условий дня использует только видимые параметры',()=>{
 const r=roles[1],c=kit(r,matching(r.id)[0])
 toggleDay(c,'2026-12-31')
 c.seed='ЯДРО-7';leaveDay(c)
 assert.equal(c.seed,'ЯДРО-7')
 assert.deepEqual(preferences(v,c),{specialty:'',contract:'',protocols:[]})
 assert.doesNotMatch(readySign(v,c),/disabled/)
 assert.equal(c.dayReturn,undefined)
 toggleDay(c,'2026-12-31');toggleDay(c,'2026-12-31')
 assert.equal(c.role,'vanguard');assert.equal(c.seed,'ЯДРО-7')
})
test('Повтор испытания из истории без сохранённого черновика не поднимает старые правила',()=>{
 const c={daily:true,seed:'2026-12-30',role:'vanguard',weapon:'blade',level:0,specialty:'',contract:'',protocols:[]}
 toggleDay(c,'2026-12-31')
 assert.equal(c.daily,false)
 assert.equal(c.seed,'')
 assert.deepEqual(preferences(v,c),{specialty:'',contract:'',protocols:[]})
})
