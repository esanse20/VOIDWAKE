// Sample the interpolated geometry directly. The independent WebGL test
// footprint5.mjs uses readback, not this prediction. Values are subpixel
// locations in a 16m square. Ignore only the outside antialias band.
import {Group} from '../vendor/three.module.min.js'
import {warnings} from '../src/telegraph.js'
import {start} from '../src/run.js'
import {encounter,inside} from '../src/sim.js'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

export function probe(extra=false,verbose=false){
 const cases=extra?Array.from({length:48},(_,i)=>'A'+i):['A0','A1','A7','A24']
 const controls=[
  ['circle',2.52],['line',7.6,1.55],['ring',4.05,2.55],
  ['cone',5.24,0,1.78],['ring',5.35,1.58],['ring',6.34,1.75]
 ]
 const stage={root:new Group()}
 const row=()=>({fields:0,samples:0,expected:0,miss:0,leak:0,vertices:0})
 const byShape={},total=row()
 const counts=(d,r)=>{for(const key of Object.keys(d))d[key]+=r[key]}
 let count=0
 for(const seed of cases){
  const run=start(seed,'vanguard','blade',0,{})
  Object.assign(run,{stage:'battle',sector:Number(seed.slice(1))%5,depth:3,node:{kind:'battle',id:'3-2',depth:3,task:'clear'}})
  const s=encounter(run),ramp=s.world.tiles.find(t=>t.style==='ramp'&&!s.blocked(t,.65))
  const points=[...(ramp?[{x:ramp.x,z:ramp.z}]:[]),{x:1.26,z:3.88},{x:-1.9,z:-.46}]
  if(extra){
   const door=s.world.complex.doors.find(d=>!s.blocked({x:d.x+.72*d.di,z:d.z+.72*d.dj},.5))
   if(door)points.push({x:door.x+.72*door.di,z:door.z+.72*door.dj})
  }
  for(const p of points){
   if(s.blocked(p,.42))continue
   for(const [kind,r,width=0,arc] of controls)for(const a of [.37,1.2658,2.3578]){
    const line=kind==='line'
    s.warns.length=0
    s.warn({type:'coil',name:'Проверка',...p},{kind,r,width,arc,...p,a,delay:1.2,dmg:12})
    const o=s.warns[0]
    assert.ok(o)
    warnings(stage,s)
    const m=stage.riskPool.find(q=>q.visible)
    const sx=m.material.uniforms.size.value.x,sz=m.material.uniforms.size.value.y
    const {widthSegments:n,heightSegments:k}=m.geometry.parameters
    const raw=m.geometry.attributes.coverage.array
    const pos=m.geometry.attributes.position
    const dx=Math.cos(a),dz=Math.sin(a)
    const hitAt=(u,v)=>{
     const x=(.5+u/sx)*n,y=((line?1:.5)-v/sz)*k,i=Math.floor(x),j=Math.floor(y),b=j*(n+1)+i
     if(i<0||j<0||i>=n||j>=k)return false
     const t=x-i,l=y-j
     const light=ch=>{
      const at=i=>raw[2*i+ch]
      return (t+l<=1?at(b)*(1-t-l)+at(b+n+1)*l+at(b+1)*t:at(b+n+2)*(t+l-1)+at(b+n+1)*(1-t)+at(b+1)*(1-l))>=.45
     }
     return light(0)&&light(1)
    }
    const stat=row()
    stat.fields=1;stat.vertices=pos.count
    for(let i=2;i<1024;i+=extra?12:8)for(let j=3;j<1024;j+=extra?12:8){
     const x=(i+.5-512)/64,z=-(j+.5-512)/64,q={x:p.x+x,z:p.z+z,r:0}
     const d=Math.hypot(x,z),u=x*dx-z*dz,v=x*dz+z*dx
     const dist=kind==='ring'?Math.abs(d-r)-width/2:line?Math.max(Math.abs(u)-width/2,-v,v-o.r):
       kind==='cone'?Math.max(d-r,d*(Math.cos(arc*.5)-v/(d||1))):d-r
     if(dist>=-2/64||s.blocked(q,s.p.r))continue
     stat.samples++
     if(!inside(o,q))continue
     const hit=s.lineOfSight(o,q,.01),painted=hitAt(u,v)
     if(hit)stat.expected++
     if(hit===painted)continue
     if(hit)stat.miss++
     else stat.leak++
     if(verbose&&count++<15)console.log(seed,r,a,p,q,hit,s.world.complex.at(p)?.id,s.world.complex.at(q)?.id)
    }
    counts(byShape[kind+'-'+r]??=row(),stat)
    counts(total,stat)
   }
  }
 }
 return {total,byShape}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const extra=process.argv.includes('--wide')
 const {total,byShape}=probe(extra,process.argv.includes('--list'))
 console.log(JSON.stringify({total,byShape}))
 if(!extra){
  assert.equal(total.fields,198)
  assert.equal(total.expected,261987)
  assert.equal(total.leak,0)
  assert.equal(total.miss,0)
 }
 assert.ok(total.miss+total.leak<.001*total.expected)
}
