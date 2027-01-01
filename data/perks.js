// Rewards are saved by stable identifier. Labels, prices and effects must stay in sync.
export const techniques={
 cryo:['Нижний лёд','Через 1,3 с в центре каждого ледяного поля навыка взрывается осколок на 50 урона.'],
 marrow:['Нарастание','Навык даёт ещё 2 с охоты даже без почек. Если задели врага, вернётся 12 щита.'],
 diver:['Обратный клапан','После «Продувки» остаются 2 ступени напора. Через 0,6 с под ногами возникает вторая волна на 45 урона.'],
 beacon:['Ретранслятор','Через 0,6 с каждая цель навыка оставляет взрыв. Все в радиусе 2 м получают 35 урона.'],
 vanguard:['Обратный фронт','«Фронт» притягивает врагов с 6 м, замедляет на 1,4 с и наносит 105 урона.'],
 sniper:['Рикошет','От первой цели луча разряд переходит ещё на 3 врагов. Каждый получает 54 урона.'],
 titan:['Повторный толчок','Через 0,85 с после «Цитадели» вторая волна наносит 85 урона в радиусе 5,6 м.'],
 ghost:['Парный след','«Прокол» ставит мины в начале и конце пути. Через 0,4 с каждая наносит 60 урона.'],
 engineer:['Пеленгатор','При каждом выстреле турели соседняя цель получает 27 урона от дуги.'],
 conduit:['Граница льда','Воронка на 4 с покрывается льдом. Враги внутри движутся на 52% медленнее.']
}
export const technique=r=>r.role==='engineer'&&r.specialty==='skiff'?
 ['Пеленгатор','При каждом выстреле дрона «Каравана» соседняя цель получает 27 урона от дуги.']:techniques[r.role]
export const contracts={
 voltage:['Пробой','До конца рейса оружие наносит на 27% больше урона, но запас щита падает на 14.'],
 haste:['Сорванный затвор','До конца рейса пауза между атаками короче на 20%, но вы получаете на 25% больше урона.']
}
export const anomalies={
 solar:['Жар короны','До конца сектора урон оружия растёт на 24%, запас щита падает на 12.'],
 tide:['Обратное течение','До конца сектора вторичная атака дешевле на 8 энергии. Рывок восстанавливается на 0,25 с дольше.']
}
export const feats=[
 {id:'bold',gun:'scatter',name:'Красный допуск',desc:'Закройте отсек с усиленной охраной.',test:r=>r.risks>=1},
 {id:'tempo',gun:'plasma',name:'В темпе',desc:'Трижды выполните точную перезарядку за один спуск.',test:r=>r.stats.quick>=3},
 {id:'foil',gun:'disc',name:'На опережение',desc:'Верните Смотрителю его собственный луч.',test:r=>r.stats.counters>=1},
 {id:'interlock',gun:'rail',name:'Замкнутый контур',desc:'В одном спуске запустите три разные связи.',test:r=>Object.keys(r.stats.links).length>=3},
 {id:'return',gun:'bio',name:'Полевой биолог',desc:'Найдите три секрета в одной экспедиции.',test:r=>r.secrets>=3}
]
export const newStats=()=>({quick:0,combo:0,crits:0,shots:0,hits:0,perfect:0,resonances:0,streak:0,counters:0,ruptures:0,links:{},sources:{},charge:{},blocked:0,reflected:0})
export function summarize(r,s){
 const v=r.stats??=newStats(),q=s.stats||{}
 for(const id of ['quick','combo','crits','resonances','counters','ruptures','blocked','reflected'])v[id]+=q[id]||0
 for(const id of ['perfect','hits','shots'])v[id]+=s[id]||0
 if(q.absorbed)v.absorbed=(v.absorbed||0)+q.absorbed
 v.streak=Math.max(v.streak,q.streak||0)
 for(const table of ['links','sources','charge'])for(const [id,n] of Object.entries(q[table]||{})){
  v[table][id]=(v[table][id]||0)+n
 }
 if(s.harm?.length)r.harm=s.harm.map(q=>({...q,room:r.cleared+1}))
}
