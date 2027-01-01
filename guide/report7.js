'use strict'
;(()=>{
const $=q=>document.querySelector(q), frames='tests/results/7.0/plates/compare-'
const scenes=[
 ['reactor','Реактор','СМЕНА-24 · V','Сдвиг фазы',
  'Здесь была серверная. Теперь пять теплообменников реактора делят зал на узкие проходы. За каждым можно укрыться от выстрела.',
  'Зайдите за оранжевую опору. Дождитесь, пока преследователь обогнёт её, и встретьте его взмахом клинка.'],
 ['dorm','Жилой блок','СМЕНА-57 · III','Койки вдоль прохода',
  'У жилого блока три планировки. Здесь длинный проход между койками позволяет собрать преследователей в одну линию.',
  'Отступите по проходу. Когда двое выйдут из-за коек, нажмите ПКМ для кругового удара «Полюсом».'],
 ['threshold','Шлюз','ВЕГА-1 · I','На пороге',
  'Створки начинают ход раньше, если вы бежите на них. Уже посещённый отсек открывается быстрее. За закрытой дверью нельзя увидеть угрозу или добычу.',
  'Сделайте рывок к проёму. Нажмите ЛКМ под конец рывка, чтобы атаковать сразу после него.'],
 ['boss0','Страж','ШТОРМ-04 · I','Ответ на «Тиски»',
  'В первом зале стража есть опоры. Смотритель на мгновение уязвим, если правильно ответить на его атаку.',
  'Во второй фазе уйдите от центрального луча и сразу вернитесь на ось. На контрудар есть 1,82 секунды.'],
 ['deck','Карта','ВЕГА-1 · I','Дорога назад',
  'На плане видны знакомые ориентиры, пройденные отсеки и состояние дверей. За стеной не появится подпись предмета, который вы ещё не видели.',
  'Нажмите M и поставьте метку у найденного сканера. Закройте карту и проследите, как стрелка ведёт к нему через знакомые двери.'],
 ['reward','Трофей','ВЕГА-1 · I','Выбор под свой стиль',
  'У «Каскада» можно сравнить урон, дальность и темп. Под «Шлаком» виден модуль, который поможет собрать «Вспышку».',
  'Возьмите «Шлак» и найдите «Пиролиз». Подожгите врага правой кнопкой мыши и ударьте ещё раз, чтобы вызвать взрыв.'],
 ['report','Итоги','ВЕГА-1 · I','После вылазки',
  'В истории можно найти прохождение по пилоту, сложности и исходу. В новых записях видны изменения профиля и ключевые решения. Здесь рейс прерван вручную.',
  'Откройте «Решения». Повторите код с другой сборкой и сравните, где изменился маршрут.']
]
let token=0
const range=$('#compare'),screen=$('#split')
function clip(v){
 range.value=v
 screen.style.setProperty('--at',v+'%')
 $('#line').hidden=+v===0||+v===100
 range.setAttribute('aria-valuetext','6.0 слева '+v+'%, 7.0 справа '+(100-v)+'%')
 for(const button of document.querySelectorAll('[data-pos]'))button.setAttribute('aria-pressed',String(+v===+button.dataset.pos))
}
function frame(src,alt){
 const im=new Image()
 im.alt=alt;im.src=src;im.draggable=false
 return im.decode().then(()=>im)
}
async function load(i){
 const seq=++token,[id,name,seed,title,body,action]=scenes[i]
 screen.setAttribute('aria-busy','true');$('#missing').hidden=true
 for(const button of $('#scenes').children)button.setAttribute('aria-pressed',String(button.dataset.scene===id))
 $('#what').textContent=title
 $('#change').textContent=body
 $('#try').textContent=action
 $('#seed').textContent=seed
 $('#part').textContent=String(i+1).padStart(2,'0')+' / '+String(scenes.length).padStart(2,'0')
 try{
  const images=await Promise.all([6,7].map(n=>frame(frames+id+n+'.webp',name+' · '+n+'.0')))
  if(seq!==token)return
  images.forEach((img,j)=>{
   img.id=j?'after':'before'
   $('#'+img.id).replaceWith(img)
   $('#open'+(6+j)).href=img.src
  })
  screen.setAttribute('aria-busy','false')
 }catch{
  if(seq===token)$('#missing').hidden=false
 }
}
scenes.forEach(([id,name],i)=>{
 const btn=document.createElement('button')
 btn.textContent=name;btn.dataset.scene=id
 btn.addEventListener('click',()=>load(i))
 $('#scenes').append(btn)
})
for(const b of document.querySelectorAll('[data-pos]'))b.onclick=()=>clip(b.dataset.pos)
range.oninput=()=>clip(range.value)
clip(range.value);load(0)
if(location.protocol==='file:'){
 const link=$('#play')
 link.textContent='Запуск ↗';link.href='README-7.0.md'
}else $('#play').href='./'
if(window.READINGS){
 for(const [name,...cells] of READINGS.rows){
  const row=$('#results').insertRow()
  for(const entry of [name,...cells])row.insertCell().textContent=entry
 }
 $('#timing').textContent=READINGS.note
}
})()
