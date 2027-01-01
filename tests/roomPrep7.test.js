import test from 'node:test'
import assert from 'node:assert/strict'
import {roomStore} from '../src/roomPrep7.js'
function fixture(){
 let time=0
 const cell=id=>({id,ports:[],visited:false,activeTime:0})
 const a=cell('a'),b=cell('b'),c=cell('c')
 const connect=(dest,x,z,di,dj)=>{
  const d={a,b:dest,x,z,di,dj,q:0}
  dest.ports.push(d);a.ports.push(d);return d
 }
 const left=connect(b,-6,0,-1,0),north=connect(c,0,-4,0,-1)
 const p={x:0,z:0,vx:-5,vz:3}
 const built=[],stopped=[],retired=[],parts=[]
 function* build(cell){
  let done=false
  try{
   for(let j=0;j<13;j++){
    parts.push(cell.id+j);time+=.25
    yield
   }
   done=true;built.push(cell.id)
   return {id:cell.id,serial:cell.ports.length}
  }finally{if(!done)stopped.push(cell.id)}
 }
 const store=roomStore(build,row=>retired.push(row.id),()=>time)
 const approach=()=>store.approach(a,p,1/60)
 return {...store,approach,built,stopped,retired,parts,a,b,c,p,left,north}
}
test('У порога продвигается только ближайший незапертый отсек и только до исчерпания бюджета',()=>{
 const f=fixture(),{a,b,c,parts}=f
 const entry=f.requireRoom(a)
 f.approach()
 assert.ok(parts.length>13&&parts.length<26)
 assert.deepEqual([...f.cache.keys()],[a])
 assert.equal(f.requireRoom(a),entry)
 f.approach();f.approach()
 assert.deepEqual(f.built,['a','b'])
 assert.equal(parts.length,26)
 const hit=f.requireRoom(b)
 assert.equal(f.requireRoom(b),hit)
 assert.equal(b.visited||c.visited,false)
 assert.equal(b.activeTime+c.activeTime,0)
})
test('Рывок до готовности завершает ту же геометрию, заготовка не создаётся дважды',()=>{
 const f=fixture()
 f.approach();assert.equal(f.parts[0],'b0')
 assert.equal(f.requireRoom(f.b).id,'b')
 assert.deepEqual(f.parts,Array.from({length:13},(_,j)=>'b'+j))
 assert.equal(f.stopped.length,0)
})
test('Разворот, смена топологии и выход освобождают прерванные буферы ровно один раз',()=>{
 const f=fixture()
 f.approach()
 f.p.vx=4;f.p.vz=-5
 f.approach()
 f.c.ports=[...f.c.ports]
 f.approach()
 f.abandon();f.abandon()
 assert.deepEqual(f.stopped,['b','c','c'])
 assert.equal(f.cache.size,0)
 assert.equal(f.requireRoom(f.c).serial,1)
 f.c.ports.push({})
 assert.equal(f.requireRoom(f.c).serial,2)
 assert.deepEqual(f.retired,['c'])
})
test('Закрытые, удалённые и пройденные проёмы не требуют фоновой работы',()=>{
 const f=fixture()
 f.north.jammed='Отразите волны';f.left.requires='Питание'
 f.approach()
 f.left.requires=null;f.north.jammed=null
 Object.assign(f.p,{x:10,z:6})
 f.approach()
 Object.assign(f.p,{x:0,z:0,vx:4,vz:5})
 f.approach()
 assert.deepEqual(f.parts,[])
})
