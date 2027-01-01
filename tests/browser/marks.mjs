import {go,js,send,size,close} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
async function mount(){
 const {paths,ico}=await import('./src/icons.js')
 const {seal}=await import('./src/seals.js')
 const {medals}=await import('./data/world.js')
 const {weapons}=await import('./data/gear.js')
 const names=['Лаборатория','Полка','Диафрагма','Капсула','Охота','Ангар','Журнал','Архив','Персонал','Карантин','Подо льдом','Сад прилива','Цех','За гранью','Бой','Элита','Связи','Лазарет','Обменник','Руины','Орбита','Щит','Цель','Контейнер','Сигнал','Страж','Сдвиг','Рывок','Энергия','Дальше','Закрыто','Готово','Звук','Тишина','Весь экран','Данные','Кредиты','Рассмотреть','Назад','Закрыть','Допуск','Настройки','Карта','Время']
 const entries=Object.keys(paths)
 const label=(id,i)=>weapons.find(w=>w.id===id)?.name||names[i]
 const grid=entries.map((id,i)=>`<div>${ico(id,61)}<span>${label(id,i)}</span></div>`).join('')
 const badges=medals.map((name,i)=>`<div>${seal(i,true)}<span>${name}</span></div>`).join('')
 qa.g.page='freeze'
 const style=document.createElement('style')
 style.textContent=`body{background:#09151e;color:#f8f2e7;display:block;position:static;overflow:hidden;padding:49px 54px;font:22px var(--ui)}
 body:before,body:after{display:none!important}
 .banner{display:flex;align-items:center;gap:22px;height:53px;color:#ffad72;text-transform:uppercase;letter-spacing:3.5px;font:21px var(--font)}
 .banner img{width:242px}
 .banner:after{content:'';height:2px;flex:auto;background:#25414c}
 .caption{margin:37px 0 29px;display:flex;align-items:center;gap:22px;font:40px var(--font)}
 .caption i{font:23px var(--font);color:#89ecdf}
 .contact{display:grid;grid-template-columns:repeat(11,1fr);gap:10px}
 .contact div{background:linear-gradient(140deg,#192f39,#0b1922);border-radius:8px;display:grid;place-items:center;align-content:center;gap:13px;height:144px}
 .contact svg{color:#8ce6d7}
 .contact div:nth-child(n+10):nth-child(-n+14) svg,.contact div:nth-child(n+45) svg{color:#ffb781}
 .contact div span{font:20px var(--ui);color:#e1eeef;text-align:center;line-height:1.28}
 .medallions{grid-template-columns:repeat(10,1fr)}
 .medallions div{height:198px;padding:12px}
 .medallions div svg{width:100px;height:100px}
 .medallions span{display:grid;place-items:center;height:52px}
 `
 document.head.append(style)
 document.body.className=''
 document.body.innerHTML=`<div class="banner"><img src="assets/wordmark.svg">4.0 &nbsp; / &nbsp; Бортовая графика</div>
 <div class="caption">Пиктограммы<i>${entries.length}</i></div><div class="contact">${grid}</div>
 <div class="caption">Знаки отличия<i>${medals.length}</i></div><div class="contact medallions">${badges}</div>`
 await document.fonts.ready
 await document.querySelector('.banner img').decode()
 const boxes=Array.from(document.querySelectorAll('.contact div'))
 return [entries.length,medals.length,boxes.filter(b=>b.scrollWidth>b.clientWidth||b.scrollHeight>b.clientHeight||b.textContent.includes('undefined')).length,Math.ceil(boxes.at(-1).getBoundingClientRect().bottom)]
}
try{
 await size(1960,1334);await go('?qa')
 const result=await js('('+mount.toString()+')()')
 console.log(JSON.stringify(result))
 assert.deepEqual(result.slice(0,3),[55,10,0])
 assert.ok(result[3]<=1320)
 const {data}=await send('Page.captureScreenshot',{format:'png'})
 writeFileSync('marks.png',Buffer.from(data,'base64'))
}finally{await close()}
