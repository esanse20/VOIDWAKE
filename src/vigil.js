// A regular guardian can be outplayed without a specific class, item,
// difficulty flag or charge. Optional trial arenas keep their own rules.
const {hypot,abs,min,max,sin,cos}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const vigils=[
 ['Тиски','После центрального луча вернитесь к оси','Сведите боковые лучи за спиной'],
 ['Ложная весна','После цветения войдите на место первого бутона','Войдите на место первого бутона'],
 ['Инерция','Уклонитесь от разгона и ударьте в спину','Бейте со спины после разгона'],
 ['Закалка','После заморозки займите ледяную метку','Встаньте на остывшую метку'],
 ['Слепок','При записи шагов укройтесь за опорой','Скройтесь за опорой от слепка']
]
export const hallPosts=[
 [[-6.64,-1.62,1.05],[6.64,1.62,1.05]],
 [[-5.8,2.38,1.16],[5.8,2.38,1.16]],
 [[-6.45,-2.62,.98],[6.45,2.62,.98]],
 [[-6.27,-1.73,1.12],[6.27,-1.73,1.12], [0,5.57,.82]],
 [[-5.22,.16,1.04],[5.22,.16,1.04],[-.4,-5.85,.81]]
]
const phases=[
 ['Лазер','Свод створок','Вращение'],
 ['Цветение','Выводок','Завеса'],
 ['Натиск','Охота','Бешенство'],
 ['Разлом','Стужа','Прилив'],
 ['Отпечаток','Распад','Граница']
]
export const phaseName=(s,e)=>phases[s.sector][e.phase-1]
export function stageCounter(s,e,p){
 e.open7=null
 const state={a:e.a,x:e.x,z:e.z,phase:e.phase,clock:0,wind:e.wind,hurt:s.received}
 switch(e.action){
  case 'presses':
   if(e.type==='sentinel'){
    const d=min(5,max(2.42,dist(e,p)))
    state.mark={x:e.x+sin(e.a)*d,z:e.z+cos(e.a)*d}
    if(s.blocked(state.mark,.42))return
    state.width=1.5
   }else return
   break
  case 'bloom':
   state.mark={x:p.x,z:p.z};state.width=1.46;break
  case 'rush':
   if(e.type!=='remnant')return
   break
  case 'freeze':{
   // Only the central patch is guaranteed to have fitted the pilot.
   state.mark={x:p.x,z:p.z};state.width=1.34
   break
  }
  case 'record':
   if(e.type!=='horizon')return
   break
  default:return
 }
 state.kind=e.action
 e.open7=state
}
function expose(s,e,reason){
 const k=s.stats.outplays??={}
 k[reason]=(k[reason]||0)+1
 e.open7=null
 e.weak=max(e.weak,1.82)
 e.recover=max(e.recover,.78);e.cd=max(e.cd,1.01)
 e.won7=s.t+1.82
 s.fx('wave',e.x,e.z,e.r+1.16,0xffcf74)
 s.fx('shatter',e.x,e.z,1.34,0x83ffeb)
 s.sound('shatter')
}
export function readCounter(s,e,dt){
 const q=e.open7
 if(!q||e.death)return
 if(s.received>q.hurt||q.phase!==e.phase||q.kind!==e.action){e.open7=null;return}
 // Time stops together with a stunned attacker, just like its telegraph.
 q.clock+=dt
 const p=s.p
 if(q.kind==='record'&&!s.lineOfSight(e,p,.09))q.shadow=(q.shadow||0)+dt
 if(q.kind==='presses'&&e.wind&&abs((p.x-q.x)*cos(q.a)-(p.z-q.z)*sin(q.a))>1.17)q.evaded=true
 if(e.wind)return
 const age=q.clock-q.wind
 const pending=s.warns.some(o=>o.owner===e&&o.time>0)
 if(q.kind==='record'){
  if(!pending){
   if(q.shadow>=.16)expose(s,e,q.kind)
   else e.open7=null
  }
  return
 }
 if(q.kind==='rush'){
  if(age>1.29)e.open7=null
  return
 }
 if(age>1.57){e.open7=null;return}
 if(pending)return
 if(q.kind==='presses'&&!q.evaded){e.open7=null;return}
 q.ready=true
 if(dist(p,q.mark)<=q.width&&!p.dash)expose(s,e,q.kind)
}
export function backStrike(s,e){
 const q=e.open7
 if(!q||q.kind!=='rush'||e.wind||q.phase!==e.phase)return
 const dot=(s.p.x-e.x)*sin(q.a)+(s.p.z-e.z)*cos(q.a)
 if(dot<-.24)expose(s,e,'rush')
}
export function answer(s,e){
 if(!s.guardHall)return ''
 if(e.won7>s.t&&e.weak)return 'Контрудар   ×1,6   /   '+e.weak.toFixed(1)+' с'
 const q=e.open7
 if(!q)return ''
 if(q.kind==='record')return 'Слепок   /   Скройтесь за опорой'
 if(q.kind==='rush'&&!e.wind)return 'Инерция   /   Ударьте со спины'
 if(q.ready)return 'Контрудар   /   Встаньте в ромб'
 return ''
}
