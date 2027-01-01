const el=id=>document.getElementById(id)
const row=()=>pilots.find(p=>p.id===location.hash.slice(1))||pilots[6]
const local=location.protocol==='file:'
const modes=[...document.querySelectorAll('[data-pose]')]
let pose='idle',compare=false
function renderPose(){
 const r=row()
 if(!r.compare)compare=false
 el('old').hidden=!compare
 el('compare').hidden=!r.compare
 el('compare').setAttribute('aria-pressed',compare)
 el('compare').textContent=compare?'Только 6.0':'Сравнить с 5.0'
 el('version').textContent=r.compare?'6.0':'Новый костюм'
 for(const b of modes){
  b.setAttribute('aria-pressed',pose===b.dataset.pose)
  b.disabled=compare&&!['idle','rear'].includes(b.dataset.pose)
 }
 const label=modes.find(b=>b.dataset.pose===pose).textContent
 el('subject').src='plates/6-'+r.id+'-'+pose+'.webp'
 el('subject').alt=r.name+' 6.0 · '+label
 if(compare){
  el('past').src='plates/5-'+r.id+'-'+pose+'.webp'
  el('past').alt=r.name+' 5.0 · '+label
 }
 el('studio').href='../studio/#crew/'+r.id
 el('studio').hidden=local
}
function details(){
 const r=row()
 for(const b of el('roster').children)b.setAttribute('aria-current',b.hash.slice(1)===r.id)
 el('index').textContent='Костюм '+String(pilots.indexOf(r)+1).padStart(2,'0')+' / '+pilots.length
 el('price').textContent=r.price?'Открытие · '+r.price+' ед. данных':'Доступен сразу'
 el('name').textContent=r.name
 el('plus').textContent='+ '+r.trade[0]
 el('minus').textContent='− '+r.trade[1]
 el('stats').innerHTML=[['Корпус',r.hp],['Щит',r.shield],['Скорость',r.speed],['Оружие',r.weapon]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')
 el('abilities').innerHTML=[['Костюм',r.trait],['Навык · '+r.skill,r.desc],['Резонанс · '+r.res[0],r.res[1]]].map(([name,desc])=>`<div><h3>${name}</h3><p>${desc}</p></div>`).join('')
 el('styles').innerHTML=r.styles.map(st=>`<div><strong>${st.name}</strong><p>${st.desc}</p></div>`).join('')
 renderPose()
}
el('roster').innerHTML=pilots.map(r=>`<a href="#${r.id}"><img width="55" height="55" alt="" src="../assets/catalog/h-${r.id}.png">${r.name}</a>`).join('')
for(const b of modes)b.onclick=()=>{pose=b.dataset.pose;renderPose()}
el('compare').onclick=()=>{
 compare=!compare
 if(compare&&!['idle','rear'].includes(pose))pose='idle'
 renderPose()
}
addEventListener('hashchange',details)
details()
