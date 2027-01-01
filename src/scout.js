import {chartCode,keyText} from './controls.js'
import {sectors} from '../data/world.js'
import {start} from './run.js'
import {generateWorld} from './world.js'
import {ico} from './icons.js'
import {clean} from './components.js'
export function trip(sector,seed){
 const r=start(seed,'vanguard','blade')
 r.roam=true;r.sector=sector;r.tripStats=[]
 prepare(r);return r
}
export function prepare(r){
 r.node={kind:'ruin',id:'roam-'+r.sector,depth:r.tripStats.length+1}
 r.depth=r.tripStats.length;r.looted=false
}
export function arrive(s){
 const r=s.run,w=s.world
 r.tripStats.push({sector:r.sector,seen:w.visits,count:w.tiles.length,secret:Number(s.found)+s.discovery.secrets,records:s.discovery.log.length,time:s.t})
 r.sector=(r.sector+1)%5;prepare(r)
 return r.tripStats.length===5
}
const labels=[
 'От дока идите к распределителю. Два параллельных пролёта сходятся у выходного шлюза.',
 'Иней скрывает второй спуск. Ищите поворот в конце длинного бокового коридора.',
 'Верхняя тропа тянется над спорами. На дальнем выступе сада спрятана запись.',
 'От литейного зала отходит кольцевая ветка. Обойдите шахту с нижнего яруса.',
 'С противоположных сторон разрыва время течёт по-разному. Две дороги снова сходятся у ворот.'
]
function blueprint(w,c){
 const points=w.tiles.filter(t=>!t.hidden)
 const pos=(x,y,z)=>[x*.87-z*.5,(x*.5+z*.87)*.64-y*.86]
 let a=[],b=[]
 const polys=points.sort((t,u)=>t.j-u.j||t.i-u.i).map(t=>{
  const vs=[[-3,-3],[3,-3],[3,3],[-3,3]].map(([x,z])=>pos(t.x+x,t.y+x*t.gx+z*t.gz,t.z+z))
  for(const p of vs){a.push(p[0]);b.push(p[1])}
  const v=vs.map(([x,y])=>[x,y+1.6])
  return `<polygon points="${[...vs,v[3],v[2],v[1]].join(' ')}" fill="#192b3a" stroke="#30495c" stroke-width=".08"/><polygon points="${vs.join(' ')}" fill="${c}" fill-opacity="${t.style==='ramp'?.78:t.y>0?.48:t.y<0?.17:.31}" stroke="${c}" stroke-opacity=".78" stroke-width=".09"/>`
 })
 const pin=(t,color)=>{
  const [x,y]=pos(t.x,t.y,t.z)
  return `<g transform="translate(${x},${y})" stroke="${color}" fill="none" stroke-width=".19"><ellipse rx="2.1" ry="1.25"/><path d="M0 0V-4.1"/><circle cy="-4.2" r=".61" fill="${color}"/></g>`
 }
 return `<svg viewBox="${Math.min(...a)-3} ${Math.min(...b)-5} ${Math.max(...a)-Math.min(...a)+6} ${Math.max(...b)-Math.min(...b)+11}">${polys.join('')}${pin(w.entry,'#8effdc')}${pin(w.exit,'#ffb45c')}</svg>`
}
export function depart(g){
 const n=g.scoutIndex,s=sectors[n],r=trip(n,g.scoutSeed),w=generateWorld(r,[],6).world
 const c='#'+s[2].toString(16).padStart(6,'0')
 return `<section class="scout orbit${n}" style="--zone:${c}">
 <header><div><small>Пеший маршрут &nbsp; / &nbsp; 05 секторов</small><h1>Свободная разведка</h1></div>
 <div class="row"><span class="tag">${ico('orbit',22)}${clean(g.scoutSeed)}</span><button data-a="back" class="back">${ico('back')} Назад</button></div></header>
 <div class="itinerary"><div><p>Выберите первую остановку. Шлюзы соединят все пять секторов. Здесь нет врагов и таймера. Сохранение экспедиции останется нетронутым.</p>
 ${sectors.map(([title],i)=>`<button data-a="region:${i}" class="${n===i?'chosen':''}"><span class="postcard" style="background-image:url(assets/art/orbit${i}.webp)"></span><small>0${i+1}</small>${title}${n===i?ico('arrow'):''}</button>`).join('')}</div>
 <div class="model"><small>${w.name} &nbsp; • &nbsp; План палуб</small>${blueprint(w,c)}
 <div class="modelKey">Вход &nbsp; / &nbsp; <span>Шлюз</span></div><p>${g.scoutSeed==='ЭОС-7'?labels[n]:'Подайте питание на сейф. Внутри спрятан ключ от прохода к сигналу смены.'}</p></div></div>
 <footer><div class="row"><button data-a="shuffle">Сменить план</button><small>${keyText(chartCode(g.v.settings))} &nbsp; Карта &nbsp; / &nbsp; ${keyText(g.v.settings.keys.use)} &nbsp; Действие</small></div>
 <button class="primary" data-a="hike">Начать разведку ${ico('arrow')}</button></footer></section>`
}
export function tripEnd(rows){
 const total=key=>rows.reduce((n,x)=>n+x[key],0)
 return `<section class="scout"><header><div><small>Свободная разведка &nbsp; / &nbsp; 05 секторов</small><h1>Маршрут завершён</h1></div></header>
 <div class="surveyLog">${rows.map(a=>`<div><span class="postcard" style="background-image:url(assets/art/orbit${a.sector}.webp)"></span><strong>${sectors[a.sector][0]}</strong><span>Палубы &nbsp; ${a.seen} / ${a.count}<i style="--progress:${100*a.seen/a.count}%"></i></span><span>Секреты &nbsp; ${a.secret} / 3</span><span>Записи &nbsp; ${a.records}</span></div>`).join('')}</div>
 <p>Пройдено ${Math.round(100*total('seen')/total('count'))}% участков, включая потайные. Найдено секретов — ${total('secret')} из 15. Собрано записей — ${total('records')}.</p>
 <footer><button data-a="home">В главное меню</button><button data-a="scout" class="primary">Другой маршрут ${ico('arrow')}</button></footer></section>`
}
