const zones=[
 ['Карантин','quarantine','250,61','374,66',7,8,24,24],
 ['Подлёдная станция','shaft','248,94','375,23',7,8,27,27],
 ['Сад прилива','nest','254,15','378,39',8,10,30,31],
 ['Мёртвый мегакомплекс','cargo-deck','247,04','370,71',8,10,33,28],
 ['За гранью','reactor','249,80','374,78',8,10,35,34]
]
const id=k=>document.getElementById(k)
for(const [i,[name,pic,before,after,basic,elite,damage,boss]] of zones.entries()){
 const b=document.createElement('button')
 b.textContent='0'+(i+1)+'   '+name
 b.onclick=()=>{
  for(const node of id('selectors').children)node.setAttribute('aria-pressed',String(node===b))
  id('battle').src=pic==='quarantine'?'protocol8/quarantine.png':'protocol8/screens/'+pic+'.webp'
  id('battle').alt=name+' · '+['Бой со стражем','Обход шахты','Гнездо','Грузовой док','Трап реактора'][i]
  const from=i<2?5:6
  id('results').innerHTML='<small>7.0 &nbsp; → &nbsp; 8.0</small><h3>'+name+'</h3>'+
    [['Свободный пол',before+' → '+after+' м²'],['Обычная группа',from+' → '+basic],['Элитная группа',from+' → '+elite],['Урон обычного врага','+'+damage+'%'],['Урон стража','+'+boss+'%']].map(([key,v])=>'<p>'+key+'<b>'+v+'</b></p>').join('')
 }
 id('selectors').append(b)
}
id('selectors').firstChild.click()
if(window.measure8){
 const {head,rows,note}=window.measure8
 id('measure').innerHTML='<p>'+head+'</p><div class="table"><table><thead><tr><th>Профиль и сцена</th><th>FPS</th><th>P95, мс</th><th>P99, мс</th><th>&gt;50 мс</th><th>&gt;100 мс</th></tr></thead><tbody>'+
 rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="fine">'+note+'</p>'
}
