import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {beasts,bosses} from '../data/beasts.js'
import {makeMob,animateMob,previewMobState} from '../src/monsters.js'
import {figureBounds} from '../src/showcase.js'

const forms=[...beasts,...bosses]
const devices={
  ...Object.fromEntries(beasts.filter(d=>d.dark).map(d=>[d.id,'act'])),
  hound:'hackle1',orb:'petalGun0',suit:'rescueMask',shell:'dog1',
  spider:'loom1',leaper:'shoe1',mirror:'plane1',hive:'husk0',
  warden:'relayArch1',morph:'molars1',cutter:'hood1',mortar:'round1',
  coil:'contact1',shade:'wake1',scribe:'measure1',maw:'gill1',
  sentinel:'gauge1:1',mother:'filament1',remnant:'rake1',heart:'pick1:1',horizon:'diadem1'
}
const size=geo=>geo.index.array.byteLength+Object.values(geo.attributes).reduce((s,a)=>s+a.array.byteLength,0)
const visible=m=>{const parts=[];m.traverseVisible(p=>{if(p.isMesh)parts.push(p)});return parts}
function pose(m,state,t=1.5){
  const before=structuredClone(state)
  animateMob(m,Object.freeze(state),1/60,t)
  m.updateMatrixWorld(true)
  assert.deepEqual(state,before)
  return m.getObjectByName(devices[state.type]).matrix.toArray()
}

test('Силуэты 6.0 · каждый механизм отвечает на замах при неподвижных часах',()=>{
  assert.equal(forms.length,Object.keys(devices).length)
  for(const {id,delay} of forms){
    const g=makeMob(id)
    const begin=previewMobState(id,'attack',0,{phase:3})
    const end={...begin,wind:.017*delay}
    const open=pose(g,end),shut=pose(g,begin)
    assert.ok(open.some((q,i)=>Math.abs(q-shut[i])>.015),id)
    assert.deepEqual(pose(g,end),open,id)
    const boneIndex=visible(g)[0].skeleton.bones.findIndex(b=>b.name===devices[id])
    assert.ok(boneIndex>=0,id)
    const weights=visible(g)[0].geometry.attributes.skinIndex
    let linked=0
    for(let i=0;i<weights.count;i++)if(weights.getX(i)===boneIndex)linked++
    assert.ok(linked>48,id)
  }
})
test('Силуэты 6.0 · отложенная поза и аварийный стоп не изменяют часы обычной атаки',()=>{
  for(const {id,delay} of beasts){
    const g=makeMob(id),state=previewMobState(id,'attack',delay*.51)
    const held={...state,stun:1,frozen:4}
    const first=pose(g,held,1)
    assert.deepEqual(pose(g,held,2),first,id)
    const released=previewMobState(id,'attack',delay+.09)
    assert.equal(released.wind,0)
    assert.ok(released.recover>0)
    assert.notDeepEqual(pose(g,released),first,id)
  }
})
test('Силуэты 6.0 · все атаки боссов помещаются в объём отсечения',()=>{
  const p=new T.Vector3()
  for(const {id,delay,patterns} of bosses){
    const m=makeMob(id),g=visible(m)[0]
    for(const [phase,moves] of patterns.entries())for(const action of new Set(moves)){
      for(const t of [delay*.64,delay*.987,delay+.094]){
        const e=previewMobState(id,'attack',t,{phase:phase+1,action})
        assert.equal(e.action,action)
        pose(m,e,t)
        let low=Infinity,extent=0
        for(let i=0;i<g.geometry.attributes.position.count;i++){
          g.getVertexPosition(i,p).applyMatrix4(g.matrixWorld)
          low=Math.min(low,p.y);extent=Math.max(extent,p.distanceToSquared(g.boundingSphere.center))
        }
        assert.ok(low>-.04,id+'/'+action+' y='+low)
        assert.ok(extent<=g.boundingSphere.radius**2,id+'/'+action+' r='+Math.sqrt(extent))
      }
    }
  }
})
test('Силуэты 6.0 · семь накладок у каждого вида переиспользуются во всех отсеках',()=>{
  const crests=new Set()
  for(const {id,delay} of beasts){
    const m=makeMob(id),base=visible(m)[0].geometry
    const here=new Set()
    for(let variant=1;variant<=7;variant++){
      for(const t of [delay*.956,delay+.089]){
        pose(m,previewMobState(id,'attack',t,{elite:true,variant}),t)
        const parts=visible(m)
        assert.equal(parts.length,2,id)
        assert.ok(parts.some(p=>p.geometry===base))
        const g=m.getObjectByName('мутация')
        assert.ok(g.geometry.index.count<3*1450)
        assert.ok(figureBounds(m).min.y>-.05,id+' / '+variant)
        crests.add(g.geometry);here.add(g.geometry)
      }
    }
    assert.equal(here.size,7)
    pose(m,previewMobState(id,'idle',1))
    assert.equal(visible(m).length,1)
  }
  assert.equal(crests.size,7)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
  for(const geo of crests){
    const {index,attributes:{position,normal}}=geo
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(position,index.getX(i))
      b.fromBufferAttribute(position,index.getX(i+1)).sub(a)
      c.fromBufferAttribute(position,index.getX(i+2)).sub(a)
      b.cross(c)
      for(let j=0;j<3;j++)assert.ok(b.dot(n.fromBufferAttribute(normal,index.getX(i+j)))>0)
    }
  }
})
test('Силуэты 6.0 · один покров на вид и общий бюджет сеток',()=>{
  let bytes=0,triangles=0,newBytes=0,newTriangles=0
  for(const {id,dark} of forms){
    const [a]=visible(makeMob(id)),[b]=visible(makeMob(id))
    assert.equal(a.geometry,b.geometry)
    assert.notEqual(a.skeleton,b.skeleton)
    if(dark){newBytes+=size(a.geometry);newTriangles+=a.geometry.index.count/3}
    else{bytes+=size(a.geometry);triangles+=a.geometry.index.count/3}
    for(const key of ['uv','color','bio']){
      const attr=a.geometry.attributes[key]
      assert.ok(attr.isFloat16BufferAttribute)
      const raw=attr.array
      for(let k=0;k<raw.length;k++)assert.notEqual(raw[k]&0x7c00,0x7c00)
    }
  }
  assert.ok(newBytes<3_000_000&&newTriangles<41_000,'dark layer '+newBytes+' bytes, '+newTriangles+' triangles')
  assert.ok(bytes<9_500_000,'buffers '+bytes)
  assert.ok(triangles<125_000,'triangles '+triangles)
})
