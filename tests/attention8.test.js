import {test} from 'node:test'
import assert from 'node:assert/strict'
import {acknowledge,sources,validRead} from '../src/attention8.js'
import {fresh,parse} from '../src/save.js'
import {pages} from '../src/receipts7.js'
test('Внимание • пустой профиль, доступность, повторный вход и новые цены',()=>{
 const p=fresh()
 assert.ok(Object.values(sources(p)).flat().length===0)
 p.data=3
 const a=sources(p)
 assert.ok(a.hangar.length&&a.academy.length)
 assert.ok(acknowledge(p,a.hangar))
 assert.ok(!acknowledge(p,a.hangar))
 const copy=parse(JSON.stringify(p))
 assert.equal(sources(copy).hangar.length,0)
 assert.ok(sources(copy).academy.length)
 copy.data=8
 assert.ok(sources(copy).hangar.length)
 copy.run={}
 assert.equal(sources(copy).academy.length,0)
})
test('Внимание • разные вкладки, карточка, награда и подтверждённая выплата',()=>{
 const v=fresh();v.read8=[]
 v.medals=[0];v.codex=[...pages.keys()]
 v.lessons8={seen:['beacon'],waiting:[]};v.run={dutyPaid8:55}
 const a=sources(v)
 for(const k of ['ledger','tab:0','tab:1','tab:2','tab:3','fieldbook'])assert.ok(a[k].length,k)
 acknowledge(v,a.ledger);acknowledge(v,a['tab:0'])
 assert.equal(sources(v)['tab:0'].length,0)
 assert.equal(sources(v)['tab:1'].length,a['tab:1'].length)
 v.total++;v.history=[v.run];v.run=null
 assert.ok(!sources(v).history.length)
 v.total++;v.history.unshift({dutyNext8:35})
 assert.ok(sources(v).history.length)
 assert.ok(!validRead(['learn:html<script>'])&&!validRead(['a:b','a:b'])&&!validRead({}))
})
