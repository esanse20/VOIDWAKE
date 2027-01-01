import test from 'node:test'
import assert from 'node:assert/strict'
import {probe} from './edgeProbe7.mjs'

test('Двери, узкие просветы, опоры и скаты · проекция совпадает с видимостью и зоной удара',()=>{
 const {total,byShape}=probe()
 assert.equal(total.fields,198)
 assert.equal(total.vertices,318846)
 assert.ok(total.expected>260000&&total.samples-total.expected>67000)
 for(const [shape,row]of Object.entries(byShape)){
  assert.equal(row.miss,0,shape+' пропускает опасный участок')
  assert.equal(row.leak,0,shape+' показывает опасность за укрытием')
 }
})
