// Supplementary real routes for legacy station missions. Choose by map
// topology only. No encounter is started or outcome tested during selection.
import {engine,flight} from '../flight.mjs'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [path,count='2',first='1',resume]=process.argv.slice(2)
assert.ok(path&&+first>0&&+count>0)
const A=await engine(path)
assert.equal(A.tag,'5.0')
const level=5
const tasks=['collect','destroy','lasers','escape']
const picked=Object.fromEntries(tasks.map(task=>[task,[]]))
const needed=+first+(+count)-1
for(let n=1;n<10000&&tasks.some(t=>picked[t].length<needed);n++){
 const seed='ЛАБОРАТОРИЯ-'+String(n).padStart(4,'0')
 const graph=A.route(A.start(seed,'vanguard','blade',level))
 const target=graph[2].find(x=>x.kind==='station'&&tasks.includes(x.task)&&!x.closed)
 if(!target||picked[target.task].length>=needed)continue
 const access=graph[1].filter(o=>!o.closed&&o.next.includes(target.id))
 if(!graph[0].some(o=>!o.closed&&access.some(a=>o.next.includes(a.id))))continue
 picked[target.task].push({seed,node:target.id})
}
const completed=new Set(resume&&existsSync(resume)?readFileSync(resume,'utf8').trim().split('\n').filter(Boolean).map(row=>JSON.parse(row).id):[])
const standard=A.control.chooseNode
for(const task of tasks){
 assert.equal(picked[task].length,needed)
 for(const selected of picked[task].slice(+first-1)){
  const {seed,node}=selected
  for(const {id:role,weapon:gun}of A.roles){
   const id=[A.tag,'annex',seed,level,role,gun,task].join('/')
   if(completed.has(id))continue
   A.control.chooseNode=(r,candidates,bold)=>{
    if(r.sector!==0||r.depth>2)return standard(r,candidates,bold)
    const map=A.route(r)
    const way=candidates.filter(n=>r.depth===0
     ?map[1].some(a=>!a.closed&&n.next.includes(a.id)&&a.next.includes(node))
     :r.depth===1?n.next.includes(node):n.id===node&&n.task===task)
    assert.ok(way.length,'No legal route to '+id)
    return standard(r,way,false)
   }
   const result=flight(A,{id,seed,role,level,gun,job:'annex',policy:'supply',target:task})
   if(result.rooms.length>=3){
    assert.equal(result.map[2],node)
    assert.equal(result.doors[2][1],task)
   }
   console.log(JSON.stringify(result))
  }
 }
}
