import {lessons,lessonTitle} from './practice.js'
import {modules,by} from '../data/gear.js'
import {head,btn,art,artGun,foot,section,primary,clean,num,clock} from './components.js'
import {ico} from './icons.js'
import {chartCode,keyText,reloadCode} from './controls.js'
const topics=['Темп огня','Заряд','Защита','Сборка','Исследование']
const feedback=[
 'Теперь у следующего залпа на 35% больше урона. «Вектор» также пробивает до двух целей. Точный сброс тратит одну попытку на цикл.',
 'Резонанс усиливает каждый костюм по-своему. Авангард повторяет взмахи и создаёт ударную волну у цели при стрельбе.',
 'Теперь вы знаете момент уклонения. На большинстве стражей точный рывок открывает «Трещину». Попадите вторичной атакой за 2,55 с.',
 'У цели открылась воронка. Она притягивает противников. После трёх срабатываний в экспедиции откройте «Сборка» → «Связи» и выберите развитие.',
 'Вы запитали замок без расхода ресурсов. В экспедиции сигнал из одного отсека может привести к мосту в другом.'
]
function visual(id,mate=''){
 const icon=({reload:'arrow',res:'orbit',dash:'shield',link:'box',cache:'grid'})[id]
 if(id==='reload')return artGun('rifle')+'<i class="reloadGuide"></i>'
 if(id==='link')return art(by(modules,'notch'))+ico('arrow',40)+(mate?art(by(modules,mate)):'<b>?</b>')
 if(id==='cache')return '<img class="deckPrint" src="assets/art/orbit0.webp" alt="">'
 return '<div class="drillDial">'+ico(icon,52)+'</div>'
}
export function school({v,c}){
 const a=v.settings,id=c.lesson,j=lessons.indexOf(id),x=keyText(reloadCode(a)),key=k=>clean(keyText(a.keys[k]))
 const recent=c.solved?.[id],select=id==='link',good=c.mate==='latch'
 const rail=lessons.map((k,n)=>btn('lesson:'+k,`<i>${num(n+1)}</i><div><small>${topics[n]}</small><strong>${lessonTitle[k]}</strong></div>${c.solved?.[k]?ico('check'):''}`,k===id?'pick':'')).join('')
 const body=[
  'Часть магазина уже пуста. Нажмите <kbd>'+x+'</kbd> для сброса. Когда шкала войдёт в светлую зону, нажмите <kbd>'+x+'</kbd> ещё раз. Окно открыто с 42 до 70% цикла.',
  'До полного заряда осталось одно попадание. Выстрелите, включите резонанс клавишей <kbd>'+key('res')+'</kbd> и снова попадите в цель за 7 секунд.',
  'Круг на полу заполнится перед ударом. Оставаясь внутри, нажмите <kbd>'+key('dash')+'</kbd> примерно за десятую долю секунды до вспышки. Щит восстановится после каждой попытки.',
  'На костюме стоит «Насечка». Выберите пару для «Силка», затем в бою попадите обычной и вторичной атаками в одну цель за 2 секунды.',
  'Начните со сканера у входа. На карте <kbd>'+keyText(chartCode(a))+'</kbd> выберите боковой проход. Следуйте за стрелками. У реле нажмите <kbd>'+key('use')+'</kbd>, затем у сейфа повторите действие.'
 ][j]
 const more=select?`<div class="mateChoice">${['plate','latch'].map(k=>{
  const m=by(modules,k)
  return btn('mate:'+k,art(m)+'<div>'+m.name+'<small>'+(k==='plate'?'Защита':'Энергия')+'</small></div>',c.mate===k?'pick':'',false,m.desc)
 }).join('')}</div><p>${good?'Силок собран. Вторая атака создаст воронку.':c.mate?'Усилитель щита работает отдельно. Нужен «Затвор».':'Подсказка · вторая половина связана с энергией.'}</p>`:
  '<p class="drillHelp">'+(id==='cache'?'Идите по стрелке. Карту можно открывать без ограничений.':'Для стрельбы используйте ЛКМ или '+key('fire')+'. Для вторичной атаки используйте ПКМ или '+key('alt')+'. Мишень не атакует.')+'</p>'
 const header=head('Учебная палуба &nbsp; / &nbsp; '+Object.keys(c.solved||{}).length+' из 5 за сеанс','Практика')
 return section(header,`<div class="school"><div class="lessons">${rail}</div>
 <article class="lessonNotes lesson-${id}"><div class="drillPreview">${visual(id,c.mate)}</div><div>
 <small>${recent?'Освоено · '+clock(recent.t):'Урок '+num(j+1)+' · '+topics[j]}</small><h2>${lessonTitle[id]}</h2><p>${body}</p>${more}</div></article></div>`+
 foot('<div class="logline">Прогресс экспедиции сохранится. Esc откроет паузу.</div>',primary('rehearse',recent?'Повторить':'Начать урок',select&&!good)),'training')
}
export function debrief({c}){
 const j=lessons.indexOf(c.lesson),d=c.solved[c.lesson],next=lessons[j+1]
 return section(head('Учебная палуба &nbsp; / &nbsp; '+num(j+1)+' из 05','Приём освоен'),`<div class="drillWon"><div class="drillPreview">${visual(c.lesson,c.mate)}</div><div><small>${clock(d.t)}${d.attempts?' · попыток '+d.attempts:''}</small><h2>${lessonTitle[c.lesson]}</h2><p>${feedback[j]}</p></div></div>`+
 foot(btn('practice','К урокам')+btn('rehearse','Повторить'),next?primary('study:'+next,'Дальше · '+lessonTitle[next]):primary('home','В главное меню')),'training')
}
