// A license always awards an enamel, even if the player already found its weapon.
// The palette is purely visual. Keep it out of the run and its deterministic trace.
export const coatings=[
 {id:'base',name:'Штатное',chips:[0xe6e1d8,0x879aa9,0xf44721,0x61ffdc],story:'Заводская маркировка станции. Цвет брони и оптики зависит от костюма.'},
 {id:'bold',name:'Красный прилив',chips:[0xe83e2a,0x46242a,0xffbc53,0xffca62],story:'Заградительные полосы аварийной группы. По ним на записи нашли тех, кто последним вышел из карантина.'},
 {id:'tempo',name:'Северное сияние',chips:[0x256ed0,0x22245e,0x75fff7,0x55fbff],story:'Покрытие меняет оттенок на сгибах брони. Так выглядит буря над ледяными зеркалами.'},
 {id:'foil',name:'Затмение',chips:[0x262b35,0x121623,0xffca62,0xffa646],story:'Золотые кольца на чёрной глазури оставляли пилоты, вернувшиеся из слепой зоны луча.'},
 {id:'interlock',name:'Печатный шов',chips:[0xede6f5,0x7740a6,0xff4c8d,0xff77c4],story:'На керамику перенесли дорожки старой платы. Они обрываются в том месте, где хранились имена смены.'},
 {id:'return',name:'Мицелий',chips:[0x237460,0x123633,0xbce465,0xb1ff69],story:'С поверхности удалили споры, но рисунок грибницы проступил снова. Теперь его сохраняют под слоем эмали.'}
]
export const coating=id=>coatings.find(q=>q.id===id)||coatings[0]
export const wearable=(v,id)=>id==='base'||coatings.some(q=>q.id===id&&v.feats.includes(id))

