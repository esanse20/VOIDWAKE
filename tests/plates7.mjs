// Copies original Chrome WebP files byte for byte. Source arguments are
// the temporary QA directories printed by each --book run, in order.
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {styles} from '../data/styles.js'
import {circuits} from '../data/circuits.js'
import {roles,modules} from '../data/gear.js'
import {bosses} from '../data/beasts.js'
import {sectors} from '../data/world.js'
import {vigils} from '../src/vigil.js'
import {traces} from '../src/traces7.js'
const dirs=process.argv.slice(2)
const scenes=['reactor','dorm','threshold','boss0','deck','reward','report']
const current=[],archive=JSON.parse(readFileSync('guide/frames.json','utf8')),report='tests/results/7.0/plates'
function add(id,title,caption,group,kind){
 current.push({id,title,caption,group,kind,edition:'7.0'})
}
const halls=[
 ['reactor','Реактор','Сдвиг фазы','Обойдите опоры по краю и следите за дальним стрелком. За соседней колонной можно прервать линию огня.'],
 ['med','Медотсек','Четыре палаты','Промежутки между койками позволяют уйти с линии атаки. В узком проходе проще удержать одного противника.'],
 ['dorm','Жилой блок','Койки вдоль прохода','Боковые койки прикрывают отход. Вдоль центрального прохода можно прострелить несколько целей одним лучом.'],
 ['canteen','Жилой блок','Покинутая столовая','В том же семействе появились короткие укрытия. Обойдите их сбоку и стреляйте поперёк прохода.'],
 ['ice','Криохранилище','Сломанная дуга','Цепочка установок прерывается. Используйте разрыв, чтобы проскочить через обстрел.'],
 ['storage','Криохранилище','Два ряда','Два продольных прохода дают пространство для разбега. Смените ряд, когда увидите предупреждение о залпе.'],
 ['cargo','Грузовой док','Сброшенный груз','Используйте крупный контейнер, чтобы отрезать дальнего стрелка от группы ближнего боя.'],
 ['nest','Заражённый блок','Обходной рукав','Линия укрытий уводит от центра. Оставьте мину на изгибе маршрута преследователей.']
]
for(const [id,title,plan,caption] of halls)add('compare-'+id+'7',title+' · '+plan,caption,'Отсеки','Планировка зала')
for(const [id,title,caption] of [
 ['crew','Ангар','Вначале доступны Авангард, Стрелок и Крионик. Чтобы проверить навык до старта, выберите «Проба без риска».'],
 ['course','Карта маршрута','Для первого боя выберите «Зачистку». Там можно освоить управление до появления дополнительных задач.'],
 ['hatch','Датчик шлюза','Идите к проёму. Дверь откроется сама. Если проход заперт, проверьте задачу на экране.'],
 ['combat','Первая волна','Авангард восстанавливает щит за врагов, задетых навыком. Дождитесь сближения и нажмите Q.'],
 ['gift','Первый выбор','Сверьте урон, темп и дальность нового оружия. Слева «Шлак» меняет атаку правой кнопкой мыши. Выберите награду клавишей 1, 2 или 3.'],
 ['fork','Следующая остановка','Сравните ответвления у текущей отметки. Здесь можно запитать линию в лаборатории, заглянуть в архив или провести ещё одну зачистку.'],
 ['payout','Заработанные данные','После первой награды рейс прерван вручную. В истории сохранится сумма на момент начисления, даже если вы сразу купите узел.'],
 ['history','Поиск рейса','С помощью фильтров можно сопоставить результаты одного пилота на одинаковой сложности.']
])add('pilot-'+id,title,caption,'Первые минуты','Рейс с чистого профиля')
for(const [id,title,caption] of [
 ['backtrack','Обратный путь','Отметьте уже замеченный предмет на плане. Идите по указателю к порогу, за которым находится следующий известный отсек.'],
 ['scanner','Сканер палубы','У мини-карты видно «У метки». Нажмите E у стойки сканера. Вернуться через открытые двери можно без подтверждения.'],
 ['deck','План секции','Буквы у дверей соответствуют списку выходов справа. Нажмите «Сканер палубы», чтобы отметить его на плане.']
])add('pilot-'+id,title,caption,'Отсеки','Возврат к ориентиру')
for(const [id,title,caption] of [
 ['sos','Аварийная помощь','Если средств на ремонт не хватает, проверьте, доступна ли разовая заплата.'],
 ['freight','Заказ в цехе','Сверьте стоимость доставки и предмет, который замкнёт связь. Проверьте место на костюме.'],
 ['onboard','Готовая связь','После установки компонентов в «Сборке» появится активная связь. Подсказка объясняет, каким приёмом её запустить.'],
 ['links','Сочетание с трофеем','Установленные компоненты меняют пояснение к награде. При нулевом щите «Клинч» помогает выйти из окружения.'],
 ['archive','Последняя передача','Перед встречей с последним стражем остаток кредитов и деталей можно обменять на данные. Сначала оцените, нужен ли ремонт.']
])add('cargo-'+id,title,caption,'Снабжение','Контрольная раскладка')
for(const [i,b]of bosses.entries()){
 const [move,answer]=vigils[i]
 add('danger-'+i,move+' · '+b.name,answer+'. Следите за формой атаки и подсказкой стража.','Стражи','Учебная дуэль')
 add('answer-'+i,'Контрудар · '+b.name,'Успешный ответ на приём «'+move+'». На атаку уязвимого стража отведено 1,82 секунды.','Стражи','Учебная дуэль')
}
const watches=[
 ['Таран','Уйдите в сторону от оранжевой полосы. Когда сменщик пронесётся мимо, бросьте диск вдоль линии погони.'],
 ['Отражение','Отойдите от стены. За первой атакой ската последует отражённая. Оставьте себе место для второго шага.'],
 ['Корневая сеть','До появления выводка доберитесь до матки. Её выдают расходящиеся бутоны. Ряд коек поможет задержать преследователей.'],
 ['Шлаковый жёлоб','Шлакомёт целится с упреждением. После первого залпа смените направление у контейнера.'],
 ['Калька','При атаке Картографа уходите в сторону от своих следов. Возвращаться за укрытие тем же путём опасно.']
]
for(const [i,[name,advice]]of watches.entries())add('watch-'+i,name+' · '+sectors[i][0],advice+' Крионик, учебный бой КАРАУЛ-'+i+'.','Отряды','Действующая волна')
for(const s of styles)add('move-'+s.id,s.name,roles.find(r=>r.id===s.role).name+'. '+s.desc,'Стили','Учебные цели')
for(const c of circuits){
 const label=id=>modules.find(m=>m.id===id).name
 const note=c.id==='pierce'?' В примере задано критическое попадание.':''
 add('move-'+c.id,c.name,label(c.a[0])+' + '+label(c.b[0])+'. '+c.desc+note,'Связи','Учебные цели')
}
for(const [id,t]of Object.entries(traces)){
 add('mark-'+id,t.name+' · след',t.clue,'Тайники','Поиск на палубе')
 add('cache-'+id,t.name+' · находка',t.prize,'Тайники','Поиск на палубе')
}
assert.equal(new Set([...current,...archive].map(q=>q.id)).size,current.length+archive.length)
assert.ok(!JSON.stringify(current).match(/undefined|\[object/))
const manifest='guide/echo.json'
const known=new Set(archive.map(a=>a.id))
function intake(id,destination,small=false){
 assert.match(id,/^[a-z0-9-]+$/)
 assert.ok(!known.has(id))
 const file=join(small?'small/':'',id+'.webp'),out=join(destination,file)
 if(dirs.length){
  const found=dirs.map(d=>join(d,'plates',file)).filter(x=>existsSync(x))
  assert.equal(found.length,1,id+' input')
  const b=readFileSync(found[0])
  assert.ok(b.length>1000&&b.subarray(8,12).toString()==='WEBP')
  mkdirSync(join(destination,small?'small':''),{recursive:true})
  copyFileSync(found[0],out)
 }
 assert.ok(existsSync(out),out)
}
for(const n of [6,7])for(const id of scenes)intake('compare-'+id+n,report)
for(const f of current)for(const small of [true,false])intake(f.id,'guide/plates',small)
if(dirs.length)writeFileSync(manifest,JSON.stringify(current,null,1)+'\n')
assert.deepEqual(JSON.parse(readFileSync(manifest)),current)
console.log('PASS',scenes.length,'pairs,',current.length,'in 7.0,',archive.length,'in 5.0')
