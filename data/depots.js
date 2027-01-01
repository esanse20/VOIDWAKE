export const depots=[
 ['Шкаф дезинфекции','Сменить фильтры',{spores:-2,parts:3},'Запустить продувку',{grid:1,cells:1}],
 ['Кессон глубиномеров','Забрать трос',{parts:4},'Осветить провал',{grid:2}],
 ['Отсек прививки','Спасти саженцы',{shelter:1,data:3},'Отделить мицелий',{spores:-2,cells:1}],
 ['Глухой пресс','Напечатать матрицу',{flag:'print',parts:2},'Отлить контакты',{cells:2}],
 ['Карман времени','Сшить шов',{flag:'seam',charge:85},'Взять бронепластины',{hp:44}]
]
export const sequences=[[1,3],[2,1],[3,2]]
export const frequencies=['низкая','средняя','высокая']
export const keyCode=tone=>sequences[tone].join(' → ')
export const pitch=tone=>frequencies[tone]+' · '+keyCode(tone)
export const depositTitle=i=>depots[i][0]
export const depositRows=i=>[1,3].map(n=>[depots[i][n],depots[i][n+1]])

