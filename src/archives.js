import * as T from '../vendor/three.module.min.js'
import {kit,light} from './deckKit.js'
import {exhibit} from './echoRoom.js'
import {fragments,clues,echoTag,signals,access} from '../data/transmissions.js'
import {sectors} from '../data/world.js'
import {clean,btn,num,foot,section} from './components.js'
import {ico} from './icons.js'
const found=(v,id)=>v.codex.includes(echoTag(id))||signals(v.run).includes(id)
export function archiveReader(top,{v,c}){
 const i=c.transcript||0
 const [title,text]=fragments[i],owned=found(v,i),picks=signals(v.run)
 const tabs=fragments.map(([name],j)=>{
   const has=found(v,j)
   return btn('tape:'+j,`<em>${num(j+1)}</em><div><small>${sectors[j][0]}</small><b>${has?name:'Нет сигнала'}</b></div>${ico(has?'radio':'lock',23)}`,(i===j?'pick ':'')+(has?'decoded':''))
 }).join('')
 const line=owned?'Из архива службы приёмки':'Наводка диспетчера'
 return section(top,`<div class="channels">${tabs}</div>
 <div class="recordLabel"><small>${owned?'Проекция · архивная запись':'Маяк · поиск сигнала'}</small></div>
 <div class="playback"><small>${line} &nbsp; / &nbsp; ${num(i+1)}</small><h2>${owned?title:sectors[i][0]}</h2>
 <p>${owned?text:clues[i]}</p>
 <div class="signalBars" aria-hidden="true">${Array.from({length:58},(_,k)=>`<i style="height:${owned?9+(text.charCodeAt(k)%30):3+3*(k%3)}px"></i>`).join('')}</div>
 <p>${owned?clues[i]:'Вскройте сейф в экспедиции. Если он заперт, включите реле. Пройдите по мосту и доставьте запись к выходу.'}</p>
 <span>${picks.includes(i)?'Получено в текущем спуске':owned?'Сохранено в кодексе':'Запись пока не найдена'}</span></div>`+
 foot('Соберите все пять записей за один спуск, чтобы открыть ещё один путь в эпилоге.',
 `<span>В кодексе &nbsp; ${fragments.filter((q,j)=>found(v,j)).length} / 5 &nbsp; &nbsp; • &nbsp; &nbsp; В спуске &nbsp; ${picks.length} / 5</span>`),'memoryReader')
}
export function core({r}){
 const available=access(r),collected=signals(r)
 return `<div class="decision"><div class="iris"><div class="coreRings" aria-label="Записи смены">${ico('radio',23)}${Array.from({length:5},(_,i)=>`<i class="${collected.includes(i)?'lit':''}" title="${sectors[i][0]}">${collected.includes(i)?ico('check',18):num(i+1)}</i>`).join('')}</div>
 <small>Эпилог &nbsp; / &nbsp; ${clean(r.seed)}</small><h1>Сердце разлома</h1>
 <p>За последним стеклом горит лампа диспетчерской. Чей-то голос просит оставить проход открытым.</p></div>
 <div class="answers"><small>Открыто решений &nbsp; ${available.filter(q=>q[2]).length} / 4</small>
 ${available.map(([name,hint,on],i)=>btn('end:'+i,`<div><strong>${name}</strong><p>${hint}</p></div>${ico(on?'arrow':'lock',24)}`,i===3?'secretDoor':'',!on)).join('')}</div></div>`
}
const tau=2*Math.PI
function mount(){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-12,12,8,-8,.1,80)
 const root=new T.Group();scene.add(root)
 const cold=new T.DirectionalLight(0xc4e4ff,2.4),warm=new T.PointLight(0xff9541,30,8)
 cold.position.set(1,5,4);warm.position.set(-2.2,2.9,1.3)
 scene.add(cold,warm,new T.HemisphereLight(0xc9f9ff,0x35384d,1.24))
 const base=kit(root)
 base.stem(0x0b1620,0,0,-.55,-.12,3.55,3.77,48)
 base.stem(0x325263,0,0,-.17,-.03,3.61,3.55,48)
 for(let k=0;k<48;k++){
  const a=k*tau/48
  base.loop(k%3?0x224055:light(0xffbd80),0,.017,0,3.44,k%3?.08:.23,a,.04)
 }
 base.loop(light(0x99f1df),0,.026,0,3.57,.026)
 base.finish()
 return {camera,scene,root,warm,models:new Map()}
}
function projection(id){
 const g=new T.Group()
 if(id!==-1){
  const set=new T.Group();exhibit(set,id);set.position.z=3.9;g.add(set)
 }else{
  const k=kit(g),led=light(0x91f6db),brass=light(0xffab68)
  for(let j=0;j<3;j++){
   const r=1.28+j*.5
   k.loop(j===1?led:0x5d8192,0,1.83,0,r,.056,0,tau,Math.PI*.49,-.7+j*.57)
   k.loop(j===2?brass:led,0,1.83,0,r,.134,j*2.7,.32,Math.PI*.51,-.7+j*.57)
  }
  k.stem(0x1b2b36,0,0,0,.24,1.53,1.25,8)
  for(let j=0;j<4;j++)k.stem(j===3?led:0x486573,0,0,.26+j*.17,.32+j*.17,.88-j*.1,.87-j*.1,8)
  k.stem(0x1f4756,0,0,1.24,2.1,0,.8,5)
  k.stem(brass,0,0,2.12,2.2,.81,.76,5)
  k.stem(0x437a84,0,0,2.21,3.21,.8,0,5)
  k.finish()
 }
 return g
}
export function displayRecord(stage,{v,c},time){
 const gallery=stage.gallery??=mount()
 const {scene,camera,models,root,warm}=gallery
 const i=c.transcript||0,id=found(v,i)?i:-1
 if(gallery.id!==id){
  if(gallery.current)root.remove(gallery.current)
  if(!models.has(id))models.set(id,projection(id))
  gallery.id=id;gallery.current=models.get(id);root.add(gallery.current)
 }
 const scale=Math.min(innerWidth/1440,innerHeight/810),width=innerWidth/(2*scale*59),height=innerHeight/(2*scale*59)
 Object.assign(camera,{left:-width,right:width,top:height,bottom:-height})
 camera.position.set(0,6.45,12);camera.lookAt(0,1.58,0)
 camera.setViewOffset(innerWidth,innerHeight,18*scale,-17*scale,innerWidth,innerHeight)
 camera.updateProjectionMatrix()
 const t=v.settings.reduce?0:time
 root.rotation.y=id<0?t*.41:.27*Math.sin(t*.51)+.21
 warm.position.x=2.2*Math.sin(t*.61)
 stage.gl.render(scene,camera)
}
