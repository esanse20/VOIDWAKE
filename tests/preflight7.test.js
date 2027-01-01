import test from 'node:test'
import assert from 'node:assert/strict'
const draw=new Proxy({}, {get:()=>()=>draw})
globalThis.document={createElement:()=>({getContext:()=>draw})}
globalThis.Image=class {decode(){return Promise.resolve()}}
const T=await import('../vendor/three.module.min.js')
const {preflight}=await import('../src/preflight.js')

function renderer(enabled,fail=false){
 const initial=new T.WebGLRenderTarget(17,9),depth=[],allocated=new Set()
 let active=initial,disposed=0,scene,initialScene
 const gl={
   shadowMap:{enabled},getRenderTarget:()=>active,getActiveCubeFace:()=>4,getActiveMipmapLevel:()=>2,
   setRenderTarget(o,face,mip){
    if(o===initial)assert.deepEqual([face,mip],[4,2])
    else if(!allocated.has(o)){
     allocated.add(o)
     assert.equal(o.width*o.height,1)
     o.addEventListener('dispose',()=>disposed++)
    }
    active=o
   },
   compile(object,camera,root){
    if(object.userData.initial)initialScene=root
    else scene=root
    if(object.material.isMeshDepthMaterial){
     assert.notEqual(active,initial)
     assert.equal(root.fog,null)
     if(object.userData.initial)assert.ok(root.children[0].isAmbientLight&&root.children[0].castShadow)
     if(object.isSkinnedMesh)assert.ok(object.material.map.isTexture)
     if(fail)throw Error('interrupted')
     depth.push([object.type,object.material.side])
    }else{
     assert.ok(root.fog?.isFogExp2)
     assert.equal(active,initial)
    }
   }
 }
 const primer=preflight(gl,1,new T.Texture(),new T.MeshBasicMaterial())
 const check=()=>{
  assert.equal(active,initial)
  assert.ok(scene.fog?.isFogExp2)
  if(initialScene)assert.equal(initialScene.fog,null)
 }
 return {check,primer,depth,allocated,get disposed(){return disposed}}
}
for(const shadows of [true,false])test('Подготовка теней '+(shadows?'использует один буфер на все варианты':'отключена в экономном режиме'),()=>{
 const r=renderer(shadows)
 let n=0
 while(r.primer.step(new T.PerspectiveCamera())){
  r.check()
  assert.ok(n++<60)
 }
 r.primer.dispose()
 assert.deepEqual(r.depth,shadows?[['Mesh',T.BackSide],['Mesh',T.BackSide],['SkinnedMesh',T.BackSide],['Mesh',T.DoubleSide]]:[])
 assert.equal(r.allocated.size,Number(shadows))
 assert.equal(r.disposed,Number(shadows))
})
test('Прерванная подготовка возвращает текущий буфер и освобождает временный',()=>{
 const r=renderer(true,true)
 assert.throws(()=>{while(r.primer.step(null))r.check()},/interrupted/)
 r.check()
 r.primer.dispose()
 assert.equal(r.disposed,1)
})

const {prepareCradle,showcase}=await import('../src/showcase.js')
globalThis.innerWidth=1470;globalThis.innerHeight=840
function makeStage(todo){
 const stage={quality:1,draws:0,programs:0}
 stage.gl={getContext:()=>({getExtension:()=>({}),isContextLost:()=>false}),
   compile(){stage.programs++},
   render(scene,camera){stage.draws++;assert.ok(scene.isScene&&camera.isPerspectiveCamera)}}
 globalThis.requestIdleCallback=fn=>todo.push(()=>fn({timeRemaining:()=>10}))
 globalThis.requestAnimationFrame=fn=>todo.push(fn)
 return stage
}
for(const [steps,role]of [[0,'vanguard'],[1,'vanguard'],[3,'sniper'],[5,'vanguard'],[7,'sniper'],[7,'vanguard']]){
 test('Вход в ангар после '+steps+' тактов подготовки, '+role,()=>{
  const todo=[],stage=makeStage(todo)
  const load=()=>prepareCradle(stage,'vanguard','blade','base',()=>true)
  load();load()
  assert.equal(todo.length,1)
  for(let n=0;n<steps;n++)todo.shift()()
  const warmed=stage.display?.spare?.model
  assert.equal(stage.draws,0)
  assert.equal(stage.programs,steps===7?2:0)
  showcase(stage,{role,weapon:role==='sniper'?'rail':'blade'},.01,1)
  while(todo.length)todo.shift()()
  const {model,scene}=stage.display
  assert.equal(model.parent,scene)
  assert.equal(scene.children.filter(o=>o.name==='Экспедиционный костюм').length,1)
  if(warmed)assert.equal(model===warmed,role==='vanguard')
  assert.equal(stage.display.spare,null)
  assert.equal(stage.rackSteps,null)
  assert.equal(stage.rackTicket,null)
  assert.equal(stage.draws,1)
  const suits=new Set()
  model.traverse(o=>{if(o.material?.userData.suit)suits.add(o.material.userData.suit)})
  assert.deepEqual([...suits],[role])
 })
}

