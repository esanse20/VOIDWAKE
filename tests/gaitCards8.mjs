import {readFileSync,writeFileSync} from 'node:fs'
import {roles} from '../data/gear.js'
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const [a,b]=['before','after'].map(key=>read('./results/8.0/gait-'+key+'.json'))
const ids=['ghost','titan','diver','marrow','vanguard','sniper','engineer','conduit','cryo','beacon']
const comments=[
 'Короткая опора, быстрый подхват пятки. Сравните, как чередуются клинки и как корпус уходит вперёд при разгоне.',
 'Дольше держит вес на опорной ноге. Смотрите на паузу в нижней точке и на то, как обе кисти сопровождают тяжёлый молот.',
 'Баллоны следуют за поворотом с задержкой. Поочерёдный перенос веса особенно заметен по линии плеч.',
 'Глубже сгибает корпус в момент опоры, сильнее поднимает пятку и пружинит при отталкивании.',
 'Свободная рука и рука с клинком движутся в противофазе. За опорной ногой поворачивается таз.',
 'Плечи разворачиваются сдержанно. Сравните положение ствола с высотой шага.',
 'Высота отрыва умеренная, а корпус переносит вес вбок вместе с инструментом.',
 'Выпрямленная спина и короткий перенос веса. Наведённый излучатель компенсирует поворот плеч.',
 'Плавная смена опор. За вращением таза следует встречный поворот плечевого пояса.',
 'Лёгкое приземление и высокий подхват ноги. Оружие остаётся наведённым вперёд.'
]
const fmt=x=>String(x).replace('.',',')
const data=ids.concat(['ghost','titan']).map((id,i)=>{
 const r=roles.find(role=>role.id===id),field=i>=ids.length
 const pair=fn=>[a,b].map(group=>fmt(fn(group.find(row=>row.role===id).forward))).join(' → ')
 return {name:r.name,speed:fmt(r.speed),steps:pair(q=>q.stepsIn3s),lift:pair(q=>Math.round(q.footLift*1000)/10),field,file:(field?'deck-':'bay-')+id,
 note:field?'Подход к шлюзу, рывок и смена направления во время атаки. На последних кадрах пилот останавливается.':comments[i]}
})
writeFileSync(new URL('../motion8/tracks.js',import.meta.url),'const tracks='+JSON.stringify(data,null,1)+'\n')
