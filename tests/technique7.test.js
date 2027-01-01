import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,demo7} from './technique7.js'
import {styles} from '../data/styles.js'
import {circuits} from '../data/circuits.js'
test('В справочнике каждому стилю и каждой связи соответствует собственная сцена',()=>{
 assert.equal(ids.length,48)
 assert.deepEqual(new Set(ids),new Set([...styles,...circuits].map(x=>x.id)))
})
for(const [i,id]of ids.entries()){
 const sample=[...styles,...circuits].find(q=>q.id===id)
 test('Приём в справочнике · '+sample.name,()=>{
  let staged=false
  const scene=demo7(id,i,s=>{
   const c=s.world.complex
   assert.equal(s.enemies.length,3)
   for(const e of [s.p,...s.enemies]){
    assert.equal(c.at(e),c.current,id)
    assert.ok(!s.blocked(e,e.r),id)
    assert.ok(s.lineOfSight(s.p,e,.04),id)
   }
   if(sample.role)assert.equal(s.role.id,sample.role)
   else assert.ok(s.linked.has(id),id)
   staged=true
  })
  assert.ok(staged&&scene.activated&&scene.fx>0&&scene.health>0,JSON.stringify(scene))
 })
}
