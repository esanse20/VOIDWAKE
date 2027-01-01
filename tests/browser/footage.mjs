// Two fixed simulation ticks per output frame. Only the game tab
// is captured, in two temporary profiles on the same local build servers.
import {go,js,send,size,close} from './chrome.mjs'
import {setupControlled} from './controlled.mjs'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,constants} from 'node:fs'
import {join,isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const get=name=>JSON.parse(readFileSync(new URL('../fixtures/'+name+'.json',import.meta.url)))
const shots=get('footage'),storm=get('storm')[4]
const filter=process.argv.slice(2)
const ports=[process.env.VOIDWAKE3D_REFERENCE_PORT,process.env.VOIDWAKE3D_PORT]
assert.ok(ports.every(p=>/^\d{1,5}$/.test(p)&&+p<=65535)&&ports[0]!==ports[1])
const mods=['edge','plate','prism','twin','frost','drone','mine','coil','link','phase','scope']
const manifest={}
const saved=process.env.VOIDWAKE3D_REFERENCE_TAKE
if(saved)assert.ok(isAbsolute(saved))
async function setup(p){
 await take.startRoom(p)
 take.advance(Math.max(0,p.start-40))
 take.advance(p.start,1)
 await take.settle(3)
 // Follow simulated time rather than time spent transferring each bitmap.
 const clocks=new Map()
 window.advanceFrame=n=>{
  take.advance(n,1)
  const {s}=take
  for(const a of document.getAnimations()){
   if(!clocks.has(a)){a.pause();clocks.set(a,s.t)}
   a.currentTime=(s.t-clocks.get(a))*1000
  }
  return {n:take.n,x:s.p.x,z:s.p.z,hp:s.p.hp,shield:s.p.shield,res:s.p.res,score:s.kills,t:s.t,
   actions:s.shots,enemies:s.enemies.map(e=>[e.type,e.hp,e.phase,e.action,e.wind,e.x,e.z]),warnings:s.warns.map(w=>[w.kind,w.x,w.z,w.r,w.time]),
   impacts:s.effects.map(v=>[v.kind,v.time]),bullets:s.bullets.length,done:s.done}
 }
}
try{
 await size(1280,720)
 for(const [j,port] of ports.entries()){
  if(!j&&saved){
   // Local re-encode after a visual correction. The reference release
   // remains byte-identical. Reuse its tab-only captures and rehash every
   // recorded state instead of launching a repeat run of that version.
   for(const {id,start,frames} of shots){
    if(filter.length&&!filter.includes(id))continue
    const dir=id+'-3',rows=JSON.parse(readFileSync(join(saved,dir,'state.json')))
    assert.equal(rows.length,frames)
    const checksum=createHash('sha256')
    mkdirSync(dir)
    const copy=name=>copyFileSync(join(saved,dir,name),join(dir,name),constants.COPYFILE_FICLONE)
    copy('state.json')
    for(let i=0;i<frames;i++){
     assert.equal(rows[i].n,start+2*(i+1))
     checksum.update(JSON.stringify(rows[i])+'\n')
     copy(String(i).padStart(4,'0')+'.jpg')
    }
    const hash=checksum.digest('hex')
    assert.equal(hash,JSON.parse(readFileSync(join(saved,id+'.json'))).hash)
    manifest[id]={hash}
    console.log(id,'3.0 archive',frames)
   }
   continue
  }
  process.env.VOIDWAKE3D_PORT=port
  await go('?qa')
  const info=await js('('+setupControlled.toString()+')()')
  assert.equal(info.version,j?'4.0':'3.0')
  for(const item of shots){
   if(filter.length&&!filter.includes(item.id))continue
   const plan=item.id==='storm'?{...item,mods:storm.mods}:{...item,mods}
   const {id,frames,start}=plan,dir=id+'-'+(j+3)
   mkdirSync(dir)
   await js('('+setup.toString()+')('+JSON.stringify(plan)+')')
   const records=[],checksum=createHash('sha256')
   for(let i=0;i<frames;i++){
    const n=start+(i+1)*2
    const state=await js('advanceFrame('+n+')')
    assert.equal(state.n,n,'Unexpected end of take '+id)
    assert.ok(!state.done)
    const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:98,optimizeForSpeed:true})
    if(!data)throw Error('Missing capture '+id+' / '+n)
    writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
    records.push(state)
    checksum.update(JSON.stringify(state)+'\n')
    if(i%90===0)console.log(id,info.version,i,n,state.actions,state.score)
   }
   writeFileSync(dir+'/state.json',JSON.stringify(records))
   const hash=checksum.digest('hex')
   if(j)assert.equal(hash,manifest[id].hash,id)
   const best=records.reduce((a,b)=>a.warnings.length+a.impacts.length>b.warnings.length+b.impacts.length?a:b)
   manifest[id]={...plan,hash,fps:30,width:1280,height:720,first:start+2,last:start+frames*2,
     kills:records.at(-1).score-records[0].score,shots:records.at(-1).actions-records[0].actions,
     maxAttacks:Math.max(...records.map(r=>r.warnings.length)),peak:best.n}
   writeFileSync(id+'.json',JSON.stringify(manifest[id],null,2))
   console.log(JSON.stringify(manifest[id]))
  }
 }
 console.log('MATCH',Object.keys(manifest))
}finally{await close()}
