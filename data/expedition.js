// Every fork costs one normal route slot. Outcome strings are used in both
// the decision card and the flight log. A negative grid value is a shortage.
// Resolve the amounts once, before the chart and journal read the same tuple.
function branch(name,kind,task,summary,effects){
 const text=summary.replace(/\{(\w+)\}/g,(_,key)=>String(effects[key]).replace('-','−'))
 return [name,kind,task,text,effects]
}
export const forks=[
 {name:'Граница карантина',detail:'Вентиляция и причал питаются от одного шлюза.',
  safe:branch('Тихий фильтр','station','seal','Сеть +{grid}. До конца сектора споры не привлекут загонщиков.',{grid:1,flag:'filter'}),
  bold:branch('Живой груз','rescue','escort','Получите ключ и {cells} ячейки. Споры +{spores}.',{keys:1,cells:2,spores:1,flag:'sample'}),
  shortcut:branch('Диспетчерская','station','echoes','Откройте убежище. В следующие тайные проходы пустят бесплатно.',{shelter:1,flag:'crew'})},
 {name:'Над полыньёй',detail:'Тока хватит на один из двух кабелей.',
  safe:branch('Маяки','station','grid','До конца сектора разломы во льду появятся на цикл позже.',{flag:'lamps'}),
  bold:branch('Грузовой лифт','elite','clear','Получите {parts} детали и скидку 45 кр. на каждый заказ. Сеть {grid}.',{grid:-1,flag:'hoist',parts:3}),
  shortcut:branch('Камера проб','station','seal','Получите {cells} ячейки. Споры {spores}.',{cells:2,spores:-1})},
 {name:'Два лёгких',detail:'В Саду можно остановить вдох или перебросить пыльцу на фабрику.',
  safe:branch('Отсечка','station','seal','Откройте убежище и верните доступ к лазарету.',{shelter:1,flag:'air'}),
  bold:branch('Второй вдох','station','evac','Получите реликвию Сада. Споры +{spores}.',{spores:2,artifact:true,flag:'sample'}),
  shortcut:branch('Корни','station','echoes','Подайте ток через корни. Сеть +{grid}.',{grid:2})},
 {name:'Тираж',detail:'Чертёж шлюза можно пустить на защиту или оставить для обменника.',
  safe:branch('Укрытие','rescue','defend','Восстановите до {hp} здоровья.',{hp:24,flag:'cover'}),
  bold:branch('Бракованные','mini','hunt','Получите {parts} детали и второй заказ в каждом обменнике. Сеть {grid}.',{grid:-1,flag:'print',parts:3}),
  shortcut:branch('Старая матрица','station','grid','Получите реликвию цеха.',{artifact:true})},
 {name:'Последняя секунда',detail:'Сохранить момент для живых или для архива станции.',
  safe:branch('Держать шов','station','echoes','Откройте испытание у ядра. Сеть +{grid}.',{grid:1,flag:'seam'}),
  bold:branch('Обгон','elite','precision','Откройте испытание у ядра. Получите {data} данных и полный резонанс.',{data:5,charge:100,flag:'seam'}),
  shortcut:branch('На свет','station','evac','Восстановите до {hp} здоровья перед боем со стражем.',{hp:48})}
]

export const protocols={
 shift:{name:'Обратная смена',cost:3,short:'Дополнительный этап в задачах',desc:'Дважды запитайте одну линию. Закройте 3 клапана. Ведите капсулы по одной. Ответьте на 2 сигнала по порядку.'},
 hounds:{name:'Нулевая дистанция',cost:4,short:'Слаженные отряды и элита',desc:'После первых двух отсеков в каждой зачистке вас ждут отряд и одна мутация. Их приёмы видны на карте.'},
 salvage:{name:'Недостача',cost:3,short:'На одну награду меньше',desc:'После боя на выбор дают на одну карту меньше, минимум одну. Можно сменить подборку за детали.'},
 outage:{name:'Обесточенная палуба',cost:2,short:'Сеть разряжается у шлюзов',desc:'На старте теряете ячейку. В начале каждого сектора, включая первый, сеть теряет 1 уровень.'}
}
const duty=spec=>({...spec,desc:spec.desc.replace('{n}',spec.target)})
export const duties={
 medic:duty({name:'Живой канал',target:3,gain:4,credits:60,type:'Спасение',desc:'За рейс выполните {n} задания на спасение или эвакуацию.'}),
 bridge:duty({name:'След смены',target:2,gain:3,credits:55,type:'Поиск',desc:'За рейс найдите сигналы смены за {n} разными служебными мостами.'}),
 master:duty({name:'Замкнуть цепь',target:3,gain:4,credits:70,type:'Сборка',desc:'За рейс вызовите в бою {n} разные связи. Собрать модули недостаточно.'}),
 tuner:duty({name:'Чистая частота',target:8,gain:3,credits:50,type:'Точность',desc:'За рейс выполните {n} точных перезарядок.'}),
 route:duty({name:'Не по плану',target:3,gain:4,credits:65,type:'Риск',desc:'За рейс выполните цели на {n} рискованных развилках.'}),
 abyss:duty({name:'За порогом',target:1,gain:6,credits:35,type:'Финал',desc:'Победите с любым Протоколом бездны. По умолчанию включена «Обесточенная палуба».',requiresWin:true})
}
export const ranges={grid:[-2,2],spores:[0,3],cells:[0,5],shelter:[-1,1],keys:[0,3]}
export const circuitLabels={grid:'Сеть',spores:'Споры',cells:'Ячейки',shelter:'Убежище',keys:'Ключи'}
export const gridNames=['авария','дефицит','штатно','запас','избыток']
export const sporeNames=['чисто','следы','рост','цветение']
export const shelters=['закрыто','дежурит','открыто']
export const flags=['filter','sample','crew','lamps','hoist','air','cover','print','seam','memory','petals','horizon','lens','sender','charted']
export const hasFlag=(r,id)=>!!r?.contour?.flags.includes(id)
export const hasRule=(r,id)=>!!r?.protocols?.includes(id)
export const cap=(n,key)=>Math.max(ranges[key][0],Math.min(ranges[key][1],n))
export const permit=(v,spec)=>Object.keys(protocols).filter(k=>v.wins>0&&spec.includes(k))
export const catalog=()=>({links:[],discoveries:[],done:[],research:[],records:{},dives:0,depths:0})

