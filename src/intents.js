import {darkFan} from './patrol9.js'
import {openFan} from './threatsBoss.js'
import {mutations as variants} from '../data/threats.js'
// The preview and released projectiles share the same pattern, including elites.
// The red lanes are instantaneous hazards. Thin dots preview moving rounds.
const {PI,round}=Math
export const intent={
 clamps:['Клещи','Сойдите с оси после вспышки'],corolla:['Соцветие','Между внешними бутонами'],
 pincer:['Сжатие','После серпа внутрь кольца'],slag:['Заливка','После вспышки к оси'],
 syzygy:['Затмение','Из кольца между лучами'],
 openFan:['Просвет','После залпа — к ромбам'],
 seam:['Обратный шов','После вспышки — к ромбу'],
 memory:['Следы','Подведите Часового к метке'],
 cleave:['Серп','За спину'],beam:['Красная линия','Уйдите вбок'],split:['Трезубец','Между лучами'],
 wheel:['Маховик','По диагонали'],slam:['Ударная волна','Внутрь кольца'],
 presses:['Тиски','К оси после вспышки'],gun:['Залп','Между зарядами'],
 bloom:['Бутоны','Из круга'],frost:['Холод','Уйдите из центра'],veil:['Завеса','К оси между полос'],
 rush:['Разгон','В сторону'],leap:['Прыжок','За метку'],pulse:['Корона','За радиус волны'],
 fault:['Трещины','Сойдите с линий'],freeze:['Мерзлота','Вперёд или назад'],
 eruption:['Вулкан','Между разрывами'],coast:['Прилив','Из кольца'],
 record:['Слепок','Не повторяйте путь'],rift:['Шов','Между спицами'],
 summon:['Вахта','Идёт подкрепление'],brood:['Выводок','Идёт подкрепление'],petals:['Венчик','Между зарядами']
}
export const mutations=[
 null,
 ['Корона','Круговой залп',0xff9c66],
 ['След','Взрыв под ногами',0xff72a9],
 ['Панцирь','Броня после атаки',0xc6a0ff],
 ['Клещи','Два встречных луча',0xff6557],
 ...['prism','drift','relay'].map(k=>[variants[k].name,variants[k].short,variants[k].color])
]
export function pattern(e,d){
 const arcs=[]
 const fan=(count,gap,speed,dmg,r=.17,color=0xff4933,a=e.a)=>arcs.push({count,gap,speed,dmg,r,color,a})
 if(e.boss){
  switch(e.action){
   case 'openFan':arcs.push(openFan(e,d));break
   case 'gun':fan(3+e.phase*2,.24,5.95,round(e.dmg*.68),.2,d.glow);break
   case 'wheel':fan(4,PI*.5,5.2,e.dmg,.22,d.glow);break
   case 'petals':fan(15,2*PI/15,4.1,10,.21,d.glow);break
   case 'pulse':fan(10,PI*.2,6.1,12,.18,d.glow);break
   case 'coast':fan(7,.21,4.94,11,.24,d.glow);break
  }
 }else{
  if(d.dark)darkFan(e,d,fan)
  switch(e.type){
   case 'orb':fan(3,.26,5.4,e.dmg,.16);break
   case 'hive':fan(8,PI/4,4.6,e.dmg);break
   case 'warden':fan(1,0,6.95,e.dmg);break
   case 'morph':if(!e.molt)fan(5,.31,5.24,9,.14);break
   case 'maw':fan(4,.28,4.97,9,.21);break
  }
  if(e.elite&&e.variant===1)fan(7,2*PI/7,4.47,8)
 }
 return arcs
}
export function azimuth(fan,i){return fan.a+fan.gap*(i-(fan.count-1)*.5)}
export function launchPattern(s,e){
 for(const f of e.salvo||[])for(let i=0;i<f.count;i++){
  s.bullet(e,azimuth(f,i),f.speed,f.dmg,f.r,f.color)
 }
 e.salvo=null
}
export function stateOf(e){
 return e.death?'death':e.stun?'stun':e.watch?'watch':e.wind?'wind':e.recover?'recover':e.weak?'weak':e.flash?'hit':e.motion?'moving':'alert'
}
export const dangerKind={
 line:'Луч',ring:'Кольцо',circle:'Взрыв',cone:'Удар',bullet:'Снаряд',impact:'Удар'
}
