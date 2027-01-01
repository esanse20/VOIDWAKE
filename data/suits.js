import {roles} from './gear.js'

// Preserve catalogue order within each group. This same order drives the
// sidebar, arrow keys and accessible position indicator.
export const roster=(v,lab)=>lab?roles:roles.filter(r=>v.roles.includes(r.id)).concat(roles.filter(r=>!v.roles.includes(r.id)))
export const advantages={
 vanguard:['Восстановление в толпе','Нужен ближний бой'],
 sniper:['Дальняя стрельба','Мало щита'],
 titan:['Тяжёлая броня','Низкая скорость'],
 ghost:['Частые рывки','Хрупкий корпус'],
 engineer:['Автономный огонь','Турель стоит на месте'],
 conduit:['Перехват пуль','Риск в резонансе'],
 cryo:['Контроль толпы','Нужно удерживать цель'],
 marrow:['Урон в упор','Ранение сбивает рост'],
 diver:['Пробивает окружение','Заряд только в движении'],
 beacon:['Удар по группе','Метки гаснут за 5 с']
}
export const poses=[['idle','Стойка'],['run','Бег'],['attack','Атака'],['cast','Навык'],['res','Резонанс']]
