import {test} from 'node:test'
import assert from 'node:assert/strict'
import {alertPost} from '../src/director7.js'
import {stow} from '../src/airlockState.js'
import {rehearse} from './pursuit7.mjs'
for(const [id,sector,type,rank,cell]of [
 [0,3,'mortar',1,'core'],[31,4,'maw',1,'core'],[49,2,'warden',2,'port'],
 [77,3,'shell',5,'core'],[90,0,'shell',0,'core'],[221,1,'mirror',0,'spine']
]){
 test('guard reaches a clear attack without crossing walls · '+[id,sector,type].join('/'),()=>{
  const results=rehearse(id,sector,7)
  const q=results.find(v=>v.enemy===type&&v.rank===rank&&v.room===cell)
  assert.ok(q?.attack)
  assert.ok(q.clear<=q.k&&q.k<900)
  assert.ok(results.every(v=>v.stuck<=90&&v.attack))
  // New rooms have different sentries, positions and lines of sight.
  const current=rehearse(id,sector,8)
  assert.ok(current.length>0&&current.every(v=>v.attack&&v.clear<=v.k&&v.stuck<=90))
 })
}

const patrol=(role='gun')=>({x:0,z:13,hp:8,max:8,watch:true,post:{role,rank:0}})
test('a visible sentry reacts first, a concealed scout investigates, support holds',()=>{
 const s={t:1,p:{x:0,z:0},lineOfSight:()=>false}
 const scout=patrol('flank'),watch=patrol(),support=patrol('support')
 for(const e of [scout,watch,support])assert.equal(alertPost(s,e),false)
 s.t+=.42
 assert.equal(alertPost(s,watch),false)
 s.lineOfSight=()=>true
 assert.equal(alertPost(s,watch),true)
 s.lineOfSight=()=>false
 s.t=3.25
 assert.equal(alertPost(s,scout),true)
 assert.equal(alertPost(s,support),false)
 s.t=4.34
 assert.equal(alertPost(s,support),true)
})
test('leaving the room freezes the listening interval',()=>{
 const s={t:12,p:{x:0,z:0},lineOfSight:()=>true}
 const scout=patrol()
 assert.equal(alertPost(s,scout),false)
 s.t+=80
 stow(s,{},{enemies:[scout]},80)
 assert.equal(alertPost(s,scout),false)
 s.t+=.4
 assert.equal(alertPost(s,scout),true)
})
test('legacy patrols keep their trigger. An injury or close approach always counts',()=>{
 const s={t:1,p:{x:0,z:0},lineOfSight:()=>true}
 const e=patrol()
 delete e.post
 assert.equal(alertPost(s,e),false)
 s.t=15.95
 assert.equal(alertPost(s,e),false)
 s.t=16.1
 assert.equal(alertPost(s,e),true)
 for(const q of [e,patrol()]){
  q.settled=s.t
  q.hp--
  assert.equal(alertPost(s,q),true)
  q.hp++;q.z=9.95
  assert.equal(alertPost(s,q),true)
 }
})
