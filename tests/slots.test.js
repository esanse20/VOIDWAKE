import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {read,write,fresh,key,bak,legacy} from '../src/save.js'

function storage(){
 const data=new Map()
 return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
}
test('Две вкладки · устаревшие настройки не заменяют свежий маршрут и копии',()=>{
 const h=storage(),origin=readFileSync(new URL('./fixtures/profile-2.1.json',import.meta.url),'utf8')
 h.setItem(key,origin)
 const a=read(h).save,b=read(h).save
 a.data+=17
 write(h,a,origin)
 const before=new Map(h.data)
 b.settings.auto=!b.settings.auto
 assert.throws(()=>write(h,b,origin),e=>e.name==='ProfileChanged')
 assert.deepEqual(h.data,before)
 assert.equal(h.getItem(legacy),origin)
 assert.equal(h.getItem(bak),origin)
 assert.equal(read(h).save.data,a.data)
})
test('Две вкладки · первая запись после пустого хранилища и чужого сброса',()=>{
 const h=storage(),a=fresh(),b=fresh()
 a.data=7;b.settings.master=.25
 const first=write(h,a,null)
 assert.throws(()=>write(h,b,null),e=>e.name==='ProfileChanged')
 assert.equal(first,h.getItem(key))
 assert.equal(h.getItem(bak),null)
 h.removeItem(key)
 assert.throws(()=>write(h,a,first),e=>e.name==='ProfileChanged')
 assert.equal(h.data.size,0)
})
test('Две вкладки · запись с актуальной контрольной точкой и повтор после отказа в записи',()=>{
 const h=storage(),a=fresh()
 let stamp=write(h,a,null)
 assert.equal(stamp,JSON.stringify(a))
 for(let i=0;i<5;i++){
  a.data++
  const prev=stamp,save=h.setItem
  h.setItem=(k,v)=>{if(k===key)throw Error('quota');save(k,v)}
  assert.throws(()=>write(h,a,stamp),/quota/)
  assert.equal(h.getItem(key),prev)
  h.setItem=save
  stamp=write(h,a,stamp)
  assert.equal(h.getItem(bak),prev)
  assert.equal(h.getItem(key),stamp)
  assert.equal(read(h).save.data,i+1)
 }
})

test('Поздний отказ записи не расходует предыдущую копию или исходный файл импорта',()=>{
 const imported=readFileSync(new URL('./fixtures/profile-2.1.json',import.meta.url),'utf8')
 for(const primary of ['{"broken":',JSON.stringify({...fresh(),data:11}),null]){
  for(const backup of [null,JSON.stringify({...fresh(),data:2})]){
   const h=storage()
   if(primary!=null)h.setItem(key,primary)
   if(backup!=null)h.setItem(bak,backup)
   const source=new Map(h.data),save=h.setItem,session={...fresh(),data:17}
   h.setItem=(k,v)=>{if(k===key)throw Error('quota');save(k,v)}
   for(let i=0;i<5;i++){
    assert.throws(()=>write(h,session,primary,imported),/quota/)
    assert.deepEqual(h.data,source)
   }
   h.setItem=save
   const next=write(h,session,primary,imported)
   assert.equal(h.getItem(legacy),imported)
   assert.equal(h.getItem(key),next)
   if(primary==='{"broken":')assert.equal([...h.data].filter(([k,v])=>k.startsWith(key+'.damaged.')&&v===primary).length,1)
  }
 }
})
test('Если вкладка успела записать новое прохождение между двумя записями, оно остаётся целым',()=>{
 const h=storage(),prior=JSON.stringify({...fresh(),data:1}),old=JSON.stringify({...fresh(),data:2}),foreign=JSON.stringify({...fresh(),data:30})
 h.setItem(key,old);h.setItem(bak,prior)
 const save=h.setItem
 h.setItem=(k,v)=>{save(k,v);if(k===bak)save(key,foreign)}
 assert.throws(()=>write(h,fresh(),old),e=>e.name==='ProfileChanged')
 assert.equal(h.getItem(key),foreign)
 assert.equal(h.getItem(bak),old)
})
test('Откат после переполнения не перезаписывает подменённую извне копию',()=>{
 const h=storage(),foreign=JSON.stringify({...fresh(),data:47})
 const old=write(h,fresh(),null)
 const save=h.setItem
 h.setItem=(k,v)=>{
  if(k===key){save(bak,foreign);throw Error('quota')}
  save(k,v)
 }
 assert.throws(()=>write(h,{...fresh(),data:11},old),/quota/)
 assert.equal(h.getItem(key),old)
 assert.equal(h.getItem(bak),foreign)
})
