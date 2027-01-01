// The first two replies are always present. A third reply is a genuine
// opportunity unlocked by something in this run. Conditions are evaluated
// again at purchase, including after a change of active equipment.
import {signals} from './transmissions.js'
import {hasFlag} from './expedition.js'
const sets=[
 ['signal',0,'Лишняя пара','У шлюза стоят две пары ботинок. По ведомости вышел один человек. В одной паре светится грибница.',
  ['Включить стерилизацию',{flow:{spores:-1,grid:-1,cells:1}}],
  ['Пропустить смену',{flow:{spores:1,ship:'crew'}}],
  [r=>r.role==='engineer'||hasFlag(r,'filter'),'Отправить фильтр вместо человека',{d:2,flow:{flag:'lens',spores:-1}}]],
 ['anomaly',1,'Над трещиной','Кабина висит на одном тросе. Снизу мигают фонарём. Вы узнаёте сигнал смены — погасить свет.',
  ['Обесточить таль',{p:3,flow:{grid:-1,ship:'coil'}}],
  ['Принять груз на броню',{h:-19,flow:{keys:1,cells:2}}],
  [r=>hasFlag(r,'lamps')||r.role==='sniper','Найти второй трос в свете маяков',{flow:{grid:1,ship:'crate'}}]],
 ['cache',2,'Дежурный сад','Побег пустил корни в карусель с семенами. Повернёте её — корни оборвутся. Оставите лампу гореть — просядет сеть.',
  ['Оставить под лампой',{flow:{grid:-1,ship:'crew'},d:3}],
  ['Провернуть вручную',{c:74,flow:{spores:1,keys:1}}],
  [r=>r.contour.cells>0||r.role==='conduit','Дать лампе отдельный источник',r=>({charge:35,flow:{cells:r.role==='conduit'?0:-1,spores:-2,ship:'coil'}})]],
 ['ruin',3,'Пружина смены','Манипулятор без конца печатает одну и ту же пружину. В цехе ему найдётся дело. В лотке для брака лежит ваша тень.',
  ['Увести манипулятор в цех',{flow:{flag:'print',grid:-1}}],
  ['Сбить программу',{p:4,flow:{keys:1}}],
  [r=>hasFlag(r,'hoist')||r.mods.some(x=>x==='drone'||x==='relay'),'Поставить встречный заказ',{c:-88,a:1,flow:{ship:'crate'}}]],
 ['signal',4,'Разница хода','Левая стрелка отсчитывает ваш пульс. Правая замерла на один удар впереди. За стеной кто-то ждёт, когда они совпадут.',
  ['Остановить часы',{d:4,flow:{flag:'seam',grid:-1}}],
  ['Свести стрелки',{charge:90,ambush:true}],
  [r=>signals(r).length>=2||hasFlag(r,'memory'),'Сверить ход с записями смены',{h:42,flow:{grid:2}}]],
 ['ruin',null,'Белая дуга','Между контактами искрит дуга. Заряда в изоляторе хватит, чтобы запитать линию или пополнить резонанс.',
  ['Подключить линию',{flow:{grid:2},p:-1}],
  ['Вынуть изолятор',{charge:50,flow:{grid:-1,cells:1}}],
  [r=>r.role==='titan'||r.mods.includes('plate'),'Встать между контактами',{h:-12,flow:{grid:1,keys:1}}]],
 ['cache',null,'Стол на троих','За окном пусто. На трёх лотках иней. Два уже открыты, а на третьем горит индикатор вызова.',
  ['Оставить дежурным',{d:2,flow:{shelter:1}}],
  ['Унести термоконтейнер',{h:35,flow:{cells:1}}],
  [r=>r.contour.shelter>0&&r.sector<4,'Послать ответ через убежище',{c:-34,flow:{ship:'crate'}}]],
 ['anomaly',null,'Чужой жест','Вы подняли руку, тень осталась неподвижной. Спустя секунду она показывает на щиток в стене.',
  ['Ответить тени',{field:'tide',flow:{keys:1}}],
  ['Разомкнуть свет',{d:3,flow:{spores:-1}}],
  [r=>r.role==='ghost'||r.stats.perfect>=2,'Шагнуть в след тени',{charge:65,flow:{flag:'sender',cells:1}}]],
 ['signal',null,'Забытый виток','Из катушки рвётся сигнал бедствия. Можно передать его дальше или заглушить, заземлив катушку.',
  ['Передать импульс',{flow:{keys:1,grid:1},c:-42}],
  ['Заземлить катушку',{p:3,flow:{spores:-1}}],
  [r=>r.contour.grid<0||r.role==='vanguard','Развернуть импульс на себя',{h:-15,flow:{grid:2,cells:1}}]],
 ['cache',null,'Бумажный корабль','Из трубы выпал бумажный кораблик. На сгибах проступила схема доступа к служебным сейфам.',
  ['Развернуть схему',{flow:{flag:'sender'},d:2}],
  ['Пустить по трубе обратно',{c:54,flow:{cells:1}}],
  [r=>signals(r).length>0||r.contour.chain,'Сложить ответ по рисунку из архива',{flow:{keys:2,grid:1}}]],
 ['ruin',null,'Маяк на столе','Из линз и старых шайб кто-то построил маяк. Луч на миг цепляет далёкий корпус за стеклом.',
  ['Направить луч в док',{flow:{shelter:1,grid:-1,keys:1}}],
  ['Забрать линзу',{p:2,flow:{flag:'lens'}}],
  [r=>r.sector<4&&r.contour.keys>0,'Передать частоту найденного ключа',{flow:{keys:-1,ship:'coil'},c:66}]],
 ['anomaly',null,'Обратный ливень','Капли падают вверх. В пузыре воды к вентиляционной решётке поднимается ключ.',
  ['Дать воде уйти',{flow:{spores:-2,cells:1}}],
  ['Разбить пузырь',{field:'solar',p:4,flow:{spores:1}}],
  [r=>r.weapon==='gravity'||r.stats.quick>=3,'Удержать ключ полем',{flow:{keys:1,cells:1},d:2}]]
]
export const newSignals=sets.map(([kind,sector,name,desc,x,y,z],i)=>({
 id:'memo'+(27+i),plate:28+i,five:true,kind,sector,name,desc,options:[x,y],reply:z
}))
export function replies(r,event){
 if(!r.contour||!event?.reply)return event.options
 const [test,label,effect]=event.reply
 return test(r)?[...event.options,[label,typeof effect==='function'?effect(r):effect]]:event.options
}
export function eventDraw(r,choices,rng){
 if(!r.contour)return choices[Math.floor(choices.length*rng())]
 const c=r.contour
 const weights=choices.map(e=>{
  let value=e.five?(e.sector!==null?3:1.55):1
  if(e.reply&&e.reply[0](r))value*=1.6
  if(c.grid<0&&e.options.some(x=>x[1].flow?.grid>0))value*=1.8
  if(c.spores>=2&&e.options.some(x=>x[1].flow?.spores<0))value*=2
  return value
 })
 let choice=rng()*weights.reduce((x,y)=>x+y,0)
 for(let i=0;i<weights.length;i++)if((choice-=weights[i])<0)return choices[i]
 return choices.at(-1)
}
