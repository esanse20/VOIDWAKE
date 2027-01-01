import {darkBeasts} from './darkBeasts9.js'
// A score is authored around a *pair* of actions. Extra slots reinforce
// or flank that pair. The room director may split the rear pair downstairs.
const set=(name,call,members,split=false)=>({name,call,roster:members.split(' '),split})
export const watches=[
 [set('Дозор','Мимо Гончаков к Фонарю','hound orb hound suit shell'),
  set('Таран','Пропустите рывок мимо','suit hound orb hound suit'),
  set('Бастион','Ударьте в раскрывшийся панцирь','shell orb hound suit hound'),
  set('Две вахты','Выберите фланг для прорыва','orb hound suit orb hound',true)],
 [set('Нить','Шагните за светлую нить','spider leaper hound mirror shell'),
  set('Отражение','Уходите от стены','mirror orb leaper spider suit'),
  set('Скол','Освободите центр до прыжка','leaper spider suit leaper hound'),
  set('Перемычка','Выберите сторону до отражения','mirror leaper spider orb hound',true)],
 [set('Садовник','Прервите защиту Покровителя','morph warden spider hound leaper orb'),
  set('Корневая сеть','Срубите матку до выводка','hive morph hound spider suit leaper'),
  set('Сброс оболочки','Держите дистанцию после линьки','morph spider warden leaper hound orb'),
  set('Два гнезда','Начните с изолированной пары','warden morph hive hound leaper spider',true)],
 [set('Накат','Смените курс после первой метки','cutter mortar suit orb leaper hound'),
  set('Обмотка','Уйдите в зазор между кольцами','coil cutter spider hound morph suit'),
  set('Шлаковый жёлоб','Уйдите за укрытие между залпами','mortar warden cutter hound suit orb'),
  set('Двойная смена','Оставьте один расчёт за переборкой','cutter mortar coil suit hound leaper',true)],
 [set('Калька','Не возвращайтесь на свой след','scribe shade cutter orb suit hound'),
  set('Слепое пятно','Держите точку скачка в поле зрения','shade maw leaper orb cutter hound'),
  set('Поглощение','Обойдите веер сбоку','maw scribe warden shade hound suit'),
  set('Расхождение','Разделите бой перегородкой','shade scribe maw cutter orb hound',true)]
]
// Relative intensity by depth. A quiet stop can reset accumulated pressure.
// 0 denotes supplies, 4 a guardian. Values do not multiply any actor's HP.
export const pulse=[
 [1,2,1,0,2,2,1,4],[1,2,2,0,3,1,1,4],
 [1,2,1,0,2,3,1,4],[2,2,1,0,3,2,1,4],[2,3,1,0,3,2,1,4]
]
export const jobs={
 ...Object.fromEntries(darkBeasts.map(b=>[b.id,b.job])),
 hound:'chase',orb:'gun',suit:'flank',shell:'heavy',
 spider:'hold',leaper:'flank',mirror:'gun',
 hive:'nest',warden:'support',morph:'gun',
 cutter:'flank',mortar:'gun',coil:'hold',
 shade:'flank',scribe:'gun',maw:'heavy'
}
export function pressure(r,n=r.node){
 if(!n?.task)return 0
 if(n.kind==='boss')return 4
 const history=(r.contour?.track||[]).filter(v=>v.sector===r.sector&&v.depth<n.depth)
 const tired=history.length>=2&&history.slice(-2).every(v=>v.task&&v.kind!=='rescue')
 const up=n.kind==='elite'||n.kind==='mini'||n.branch==='bold'
 return Math.min(3,Math.max(1,(pulse[r.sector]?.[n.depth]??2)+(up?1:0)+(r.difficulty>=6?1:0)-(tired?1:0)))
}
