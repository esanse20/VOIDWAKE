// Проверяются только изолированные копии данных. Браузер и хранилище игрока не нужны.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roles,weapons,modules} from '../data/gear.js';
import {artifacts,research,balance,sectors,types,missions,levels,workshop} from '../data/world.js';
import {events} from '../data/events.js';
import {graph,random} from '../src/map.js';
import {start,route,options,enter,advance,choices,resolve,take,maxHP,cost,buy,repair,outcome,allowed,chooseEvent,finish,award,service,reroll} from '../src/run.js';
import {fresh,read,write,parse,key,bak,bindings} from '../src/save.js';

const seeds=512;
const ids=items=>items.map(x=>x.id);
const asSave=run=>({...fresh(),run});
const roundtrip=s=>parse(JSON.stringify(s));
function storage(){
  const data=new Map();
  return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
}

// Собираем существующий префикс маршрута для прямой проверки любого узла.
function arrive(seed,sector,node,difficulty=0){
  const r=start(seed,undefined,undefined,difficulty);
  r.sector=sector;
  const rows=route(r);
  let current=node;
  for(let i=node.depth-1;i>=0;i--){
    current=rows[i].find(n=>n.next.includes(current.id));
    assert.ok(current);r.path.unshift(current.id);
  }
  r.depth=node.depth;r.cleared=sector*balance.columns+r.depth;
  assert.ok(options(r).some(x=>x.id===node.id));
  enter(r,node.id);
  return r;
}
function findNode(predicate,sector=0,difficulty=0){
  for(let i=0;i<seeds;i++){
    const seed='SYS'+i,n=graph(seed,sector,difficulty).flat().find(predicate);
    if(n)return arrive(seed,sector,n,difficulty);
  }
  assert.fail('Подходящий узел не появился ни разу');
}
const ofKind=(kind,sector,difficulty)=>findNode(n=>n.kind===kind,sector,difficulty);
function battle(task,sector,difficulty){
  const r=findNode(n=>n.task===task,sector,difficulty);
  return resultFor(r);
}
function resultFor(r){
  // Фиксированный результат боя изолирует расчёт наград от управления и таймингов.
  return {run:r,sector:r.sector,kind:r.node.kind,task:r.node.task,p:{hp:r.hp,charge:r.charge},
    kills:0,accuracy:0,t:0,dealt:0,received:0,perfect:0,seen:new Set()};
}
function combatResult(s,state='reward'){
  s.done=state;resolve(s);return s.run;
}

test('Граф · 512 кодов × 5 секторов × 2 уровня, достижимость каждого узла и выход к стражу',()=>{
  const kinds=new Set(),tasks=new Set(),seenLevels=new Set();
  for(let i=0;i<seeds;i++)for(let sector=0;sector<sectors.length;sector++)for(const level of [0,1+i%levels.length]){
    const grid=graph('SYS'+i,sector,level);
    seenLevels.add(level);
    assert.equal(grid.length,balance.columns);
    assert.ok(grid[0].length>=2);
    assert.equal(grid.at(-1).length,1);
    assert.equal(grid.at(-1)[0].kind,'boss');
    assert.equal(grid.at(-1)[0].task,'boss');
    const all=grid.flat();
    assert.equal(new Set(ids(all)).size,all.length);
    let reachable=new Set(ids(grid[0]));
    for(const [d,row] of grid.entries()){
      const next=new Set(),dest=new Set(ids(grid[d+1]||[]));
      for(const node of row){
        assert.ok(reachable.has(node.id));
        assert.equal(node.depth,d);
        kinds.add(node.kind);if(node.task)tasks.add(node.task);
        assert.equal(new Set(node.next).size,node.next.length);
        if(d<grid.length-1){
          assert.notEqual(node.kind,'boss');
          assert.ok(node.next.length>0);
        }else assert.equal(node.next.length,0);
        for(const target of node.next){assert.ok(dest.has(target));next.add(target)}
      }
      reachable=next;
    }
  }
  assert.equal(seenLevels.size,levels.length+1);
  assert.deepEqual(kinds,new Set(Object.keys(types)));
  assert.deepEqual(tasks,new Set(Object.keys(missions)));
});

test('Одинаковый код воспроизводит правила, сеть, предложения, торговцев и события',()=>{
  const knownRules=new Set(),layouts=new Set();
  for(let i=0;i<64;i++){
    const seed='ПЕРЕХОД-'+i,sector=i%sectors.length;
    const r=start(seed),a=graph(seed,sector),b=graph(seed,sector);
    knownRules.add(r.rule);layouts.add(JSON.stringify(a));
    assert.deepEqual(a,b);assert.deepEqual(r,start(seed));
    const noise=random(seed+'particles');
    for(let n=0;n<137;n++)noise();
    for(const node of a.flat().filter(n=>['cache','signal','shop','anomaly','ruin'].includes(n.kind))){
      const first=arrive(seed,sector,node);
      const again=arrive(seed,sector,node);
      assert.deepEqual(first,again);
      assert.deepEqual(choices(first,'reward'),choices(again,'reward'));
      assert.deepEqual(roundtrip(asSave(first)).run,first);
    }
  }
  assert.equal(knownRules.size,5);assert.equal(layouts.size,64);
});

test('Вход разрешён только по рёбрам графа, повторный вход в открытый узел игнорируется',()=>{
  const r=start('SYS28'),snapshot=structuredClone(r);
  enter(r,route(r).at(-1)[0].id);assert.deepEqual(r,snapshot);
  const a=options(r);
  enter(r,a[0].id);const locked=structuredClone(r);
  enter(r,a[1].id);assert.deepEqual(r,locked);
  advance(r);assert.deepEqual(ids(options(r)),a[0].next);
});

test('Выдача · уникальность, вес редкости и доступность исследованных модулей',()=>{
  const eligible=new Set(ids(modules).filter(id=>!research.includes(id)));
  let standard=0,premium=0;
  const seen=new Set(),unlocked=new Set();
  for(let i=0;i<seeds;i++){
    const r=start('DROP'+i,undefined,weapons[i%weapons.length].id);
    r.mods=[modules[i%modules.length].id];
    for(const rare of [false,true]){
      const group=choices(r,'reward',3,rare);
      assert.equal(new Set(group).size,3);
      for(const id of group){
        assert.ok(eligible.has(id));assert.ok(!r.mods.includes(id));seen.add(id);
        if(modules.find(m=>m.id===id).rarity>0){if(rare)premium++;else standard++}
      }
    }
    r.unlocked=[...research];
    for(const id of choices(r,'reward',3,true))unlocked.add(id);
  }
  assert.deepEqual(seen,eligible);
  assert.ok(research.every(id=>unlocked.has(id)));
  assert.ok(premium>standard);
  const r=start('EMPTY');r.mods=ids(modules);
  assert.deepEqual(choices(r,'reward'),[]);
});

test('Награда · неверный выбор не меняет состояние, верный применяется ровно один раз',()=>{
  const r=combatResult(battle('clear'));
  assert.equal(r.stage,'reward');assert.equal(r.offers.length,3);
  const snap=structuredClone(r);
  assert.equal(take(r,'missing'),false);assert.deepEqual(r,snap);
  assert.equal(take(r,r.offers[0]),true);assert.deepEqual(r.mods,[r.offers[0]]);
  assert.equal(take(r,r.offers[1]),false);
  assert.equal(r.depth,snap.depth+1);
});
test('Отказ от модуля даёт кредиты, на высоком уровне меньше вариантов и добычи',()=>{
  const s=battle('clear',0,8),r=s.run;r.rule=0;
  const c=r.credits;combatResult(s);
  assert.equal(r.offers.length,2);assert.equal(r.credits-c,28);
  assert.ok(take(r));assert.equal(r.credits-c,68);assert.equal(r.mods.length,0);
  assert.equal(start('HARD',undefined,undefined,9).parts,0);
});

test('Торговля · проверка средств, одно улучшение, покупка и сохранение оружия',()=>{
  const r=ofKind('shop');
  const mods=r.goods.filter(g=>!g.gun),guns=r.goods.filter(g=>g.gun);
  assert.equal(mods.length,3);assert.equal(guns.length,3);
  assert.equal(new Set(ids(guns)).size,3);assert.ok(!ids(guns).includes(r.weapon));
  for(const g of mods)assert.equal(g.cost,cost(r,balance.modPrices[modules.find(m=>m.id===g.id).rarity]));
  r.credits=mods[0].cost-1;
  const snap=structuredClone(r);
  assert.equal(buy(r,0),false);assert.equal(buy(r,100),false);assert.deepEqual(r,snap);
  r.credits=mods[0].cost+guns[0].cost;
  assert.ok(buy(r,0));assert.equal(r.credits,guns[0].cost);
  assert.deepEqual(r.mods,[mods[0].id]);
  assert.ok(mods[0].sold&&mods.slice(1).every(g=>g.closed));
  const loaded=roundtrip(asSave(r)).run;
  assert.equal(buy(loaded,0),false);assert.equal(buy(loaded,1),false);
  assert.ok(buy(loaded,r.goods.indexOf(guns[0])));assert.equal(loaded.credits,0);
  assert.equal(loaded.weapon,guns[0].id);assert.deepEqual(loaded.inventory,[r.weapon,guns[0].id]);
  advance(loaded);loaded.credits=999;assert.equal(buy(loaded,4),false);
});
test('Дефицит увеличивает цены и добавляет стартовые детали',()=>{
  const r=Array.from({length:100},(_,i)=>start('SYS'+i)).find(r=>r.rule===4);
  assert.ok(r);assert.equal(cost(r,100),120);assert.equal(r.parts,balance.parts+5);
});
test('Ремонт · ограничения этапа, цены и верхней границы здоровья у всех классов',()=>{
  for(const role of roles)for(const level of [0,2]){
    const r=start('DOCK',role.id,undefined,level),price=level?3:2;
    r.parts=price;assert.equal(repair(r),false);
    r.hp-=5;r.stage='battle';assert.equal(repair(r),false);assert.equal(r.parts,price);
    r.stage='map';assert.ok(repair(r));assert.equal(r.hp,role.hp);assert.equal(r.parts,0);
    r.hp=1;assert.equal(repair(r),false);
    for(const stage of ['shop','repair']){
      r.stage=stage;r.parts=price;const prev=r.hp;
      assert.ok(repair(r));assert.equal(r.hp,prev+balance.repair);
    }
  }
});

test('Доступность каждой истории на настоящей карте и приоритет непрочитанных записей',()=>{
  const seen=new Set();
  for(let i=0;i<seeds&&seen.size<events.length;i++){
    const seed='SYS'+i,sector=i%sectors.length;
    for(const n of graph(seed,sector).flat()){
      if(!['signal','ruin','cache','anomaly'].includes(n.kind))continue;
      const r=arrive(seed,sector,n),e=events.find(e=>e.id===r.event);
      assert.equal(n.kind,e.kind);
      assert.ok(e.sector===null||e.sector===sector);
      seen.add(e.id);
      if(events.some(other=>other.id!==e.id&&other.kind===e.kind&&(other.sector===null||other.sector===sector))){
        r.stage='map';r.events.push(e.id);enter(r,n.id);
        assert.notEqual(r.event,e.id);
      }
    }
  }
  assert.deepEqual(seen,new Set(ids(events)));
});

for(const e of events)test('Событие · '+e.name+' · обе ветки, оплата и запрет смертельного исхода',()=>{
  const base=ofKind(e.kind,e.sector??0);
  base.event=e.id;
  let freeChoices=0;
  for(const [i,[label,z]] of e.options.entries()){
    const r=structuredClone(base);
    r.hp=maxHP(r)-30;r.credits=500;r.parts=18;
    const prior=structuredClone(r),o=outcome(r,z);
    assert.equal(o.credits,z.c||0);assert.equal(o.parts,z.p||0);
    assert.equal(o.hp,Math.min(z.h||0,30));assert.equal(o.research,z.d||0);
    assert.equal(o.mod,z.a?artifacts[r.sector]:z.m?r.find:null);
    assert.equal(allowed(r,o),true);assert.ok(chooseEvent(r,i));
    for(const k of ['credits','parts','hp','research'])assert.equal(r[k],prior[k]+o[k]);
    assert.deepEqual(r.mods,o.mod?[o.mod]:[]);assert.ok(r.hp>0&&r.hp<=maxHP(r));
    assert.equal(r.depth,prior.depth+1);assert.equal(r.records,+(e.kind==='signal'&&i===0));
    assert.deepEqual(r.events,[e.id]);assert.deepEqual(r.log,[[e.name,label]]);
    assert.equal(chooseEvent(r,i),false);
    const poor=structuredClone(base);poor.hp=1;poor.parts=0;poor.credits=0;
    const before=structuredClone(poor),can=allowed(poor,outcome(poor,z));
    assert.equal(chooseEvent(poor,i),can);
    if(can)freeChoices++;else assert.deepEqual(poor,before);
    if(z.h<0){
      const fragile=structuredClone(base);fragile.hp=-z.h;
      assert.equal(chooseEvent(fragile,i),false);assert.equal(fragile.hp,-z.h);
    }
    if(z.h>0){
      const full=structuredClone(base),money=full.credits;
      assert.ok(chooseEvent(full,i));assert.equal(full.hp,maxHP(full));
      assert.equal(full.credits,money+22+(z.c||0));
    }
  }
  assert.ok(freeChoices>0);
});
test('Предметы истории · повторный артефакт заменяется, при исчерпании пула выдаются кредиты',()=>{
  const r=ofKind('signal',1);
  assert.equal(outcome(r,{a:1}).mod,artifacts[1]);
  r.mods.push(artifacts[1]);
  assert.equal(outcome(r,{a:1}).mod,r.find);
  r.find=undefined;
  assert.equal(outcome(r,{m:1}).credits,60);
  assert.equal(outcome(r,{a:1}).credits,60);
});

test('Точность · порог награды 50%, медаль от 80%',()=>{
  for(const percent of [0,49,49.5,50,79,79.5,80,100]){
    const s=battle('precision');
    s.accuracy=percent;s.run.rule=0;
    const r=combatResult(s);
    assert.equal(r.prize,percent>=50?78:40);
    assert.equal(r.medals.includes(5),percent>=80);
  }
});
test('Стражи · переход между секторами, артефакты и единственный финальный переход',()=>{
  for(let i=0;i<sectors.length;i++){
    const s=battle('boss',i);
    const r=combatResult(s);
    assert.equal(r.research,2);assert.ok(r.medals.includes(0));
    if(i===sectors.length-1){
      assert.equal(r.stage,'victory');assert.equal(r.cleared,sectors.length*balance.columns);
      assert.equal(take(r,r.offers[0]),false);
    }else{
      assert.ok(r.offers.includes(artifacts[i]));
      assert.equal(new Set(r.offers).size,3);
      assert.ok(take(r,artifacts[i]));
      assert.equal(r.sector,i+1);assert.equal(r.depth,0);assert.deepEqual(r.path,[]);
      assert.equal(roundtrip(asSave(r)).run.sector,i+1);
    }
  }
});
test('Поражение · причина гибели, отчёт, чистая следующая экспедиция и сохранение открытий',()=>{
  const s=battle('clear'),r=s.run;
  s.source='Гончак';s.kills=3;s.t=10.4;s.p.hp=0;
  s.seen=new Set(['hound','orb']);
  combatResult(s,'death');
  assert.equal(r.stage,'death');assert.equal(r.source,s.source);assert.deepEqual(r.seen,['hound','orb']);
  const save=asSave(r);save.unlocked.push(research[0]);
  const report=finish(save,r);assert.equal(report.win,false);assert.equal(report.gain,1);
  assert.equal(report.source,s.source);assert.equal(report.time,10);
  assert.equal(save.history.length,1);assert.equal(save.run,null);
  save.run=start(r.seed);
  const loaded=roundtrip(save);
  assert.equal(loaded.run.hp,maxHP(loaded.run));assert.equal(loaded.run.stage,'map');
  assert.deepEqual(loaded.run.mods,[]);assert.deepEqual(loaded.unlocked,[research[0]]);
  assert.equal(loaded.wins,0);assert.equal(loaded.total,1);
});
test('Метаигра · учёт побед, редких достижений, стартовой сборки и лучшего захода',()=>{
  const s=battle('boss',sectors.length-1,10);
  s.perfect=3;s.p.hp=1;
  const r=combatResult(s);
  Object.assign(r,{daily:true,mods:ids(modules.slice(0,15)),hunts:3,rescued:2,kills:50,
    inventory:['rifle','rail'],role:'sniper',weapon:'rail',dealt:5000,xp:13,research:4});
  award(r,5);award(r,5);
  const v=asSave(r),h=finish(v,r);
  assert.equal(h.startGun,'rifle');assert.equal(h.weapon,'rail');assert.equal(h.role,'sniper');
  assert.equal(v.data,4+4+1+5);assert.equal(v.wins,1);assert.equal(v.total,1);
  assert.deepEqual([...v.medals].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9]);
  for(let i=0;i<62;i++){
    const loss=start('TRY'+i);loss.stage='death';loss.source='Авария';loss.dealt=10000;
    finish(v,loss);
  }
  const a=roundtrip(v);
  assert.equal(a.best.seed,r.seed);assert.equal(a.total,63);assert.equal(a.history.length,60);
  assert.equal(a.history[0].seed,'TRY61');assert.equal(a.wins,1);
});

test('Хранилище · новый профиль, настройки, открытые предметы и восстановление всех промежуточных экранов',()=>{
  const h=storage();assert.deepEqual(read(h).save,fresh());
  const v=fresh();v.roles=ids(roles);v.weapons=ids(weapons);
  v.unlocked=[...research];v.codex=['e'+events[0].id,'m'+modules[0].id];
  Object.assign(v.settings,{auto:true,hold:true,reduce:true,master:.1,music:0,sfx:.75,sensitivity:1.75,shake:0});
  v.settings.keys.dash='ShiftLeft';
  const restored=new Set();
  for(const r of [start('NOON'),ofKind('battle'),ofKind('shop'),ofKind('signal'),ofKind('repair'),
    combatResult(battle('clear')),combatResult(battle('escort'),'failed')]){
    v.run=r;write(h,v);const {save,warning}=read(h);
    assert.equal(warning,undefined);restored.add(save.run.stage);
    assert.equal(save.run.seed,r.seed);assert.deepEqual(save.settings,v.settings);
    assert.deepEqual(save.unlocked,v.unlocked);assert.deepEqual(save.codex,v.codex);
    assert.deepEqual(save.weapons,v.weapons);assert.deepEqual(save.roles,v.roles);
    assert.deepEqual(options(save.run),options(r));
  }
  assert.equal(restored.size,7);
});
test('Хранилище · миграция версии 1 сохраняет старые настройки, дополняет новые поля',()=>{
  const old={version:1,roles:['vanguard'],history:[],data:31,settings:{music:.25,keys:{fire:'KeyV'}}};
  const v=roundtrip(old);
  assert.equal(v.version,5);assert.equal(v.settings.music,.25);
  assert.equal(v.data,31);assert.equal(v.settings.keys.fire,'KeyV');
  assert.equal(v.settings.keys.dash,bindings.dash);assert.deepEqual(v.roles,[...old.roles,'cryo']);
  assert.deepEqual(roundtrip(v),v);
});
test('Загрузка заново строит узел по коду маршрута и проверяет соответствие экрану',()=>{
  const active=ofKind('battle'),canonical=structuredClone(active.node);
  Object.assign(active.node,{kind:'shop',task:'hunt',x:-100,next:[]});
  assert.deepEqual(roundtrip(asSave(active)).run.node,canonical);
  for(const [kind,stage] of [['shop','battle'],['repair','shop'],['signal','repair'],['cache','reward']]){
    const r=ofKind(kind);r.stage=stage;
    assert.throws(()=>roundtrip(asSave(r)));
  }
  const event=ofKind('signal');
  event.event=events.find(e=>e.kind==='cache').id;
  assert.throws(()=>roundtrip(asSave(event)));
});
test('Хранилище · отклонить повреждённую структуру, путь, настройки и неизвестное снаряжение',()=>{
  const v=asSave(ofKind('shop'));
  for(const mutate of [
    o=>o.version=404,o=>o.settings.master=-1,o=>o.settings.keys.dash='',
    o=>o.roles=['missing'],o=>o.unlocked=['unknown'],o=>o.run.path[0]='7-0',
    o=>o.run.hp=0,o=>o.run.charge=101,o=>o.run.inventory=['missing'],
    o=>o.run.mods=['invalid'],o=>o.run.goods[0].cost=-1,o=>o.run.node.id='7-0',
    o=>o.run.role='invalid'
  ]){
    const bad=structuredClone(v);mutate(bad);assert.throws(()=>roundtrip(bad));
  }
  for(const invalid of ['{','null','false','', '[]'])assert.throws(()=>parse(invalid));
});
test('Регрессия · повтор из истории проверяет стартовое оружие и класс',()=>{
  const v=fresh(),r=start('HISTORY');r.stage='death';finish(v,r);
  for(const k of ['startGun','role']){
    const damaged=structuredClone(v);damaged.history[0][k]='missing';
    assert.throws(()=>roundtrip(damaged));
  }
});
test('Регрессия · отсутствующий, пустой, повреждённый ключ восстанавливается из копии',()=>{
  for(const raw of [null,'','{broken']){
    const h=storage(),v=fresh();v.data=92;
    write(h,v);v.data=105;write(h,v);
    if(raw===null)h.data.delete(key);else h.setItem(key,raw);
    const loaded=read(h);assert.ok(loaded.warning);
    assert.equal(loaded.save.data,92);assert.equal(h.getItem(key),raw);
    assert.equal(loaded.raw,raw);
    write(h,loaded.save);
    if(raw)assert.ok([...h.data].some(([k,x])=>k.startsWith(key+'.damaged.')&&x===raw));
    assert.equal(read(h).save.data,92);
  }
});
test('Повреждены обе копии · ничего не удалять при чтении, вернуть предупреждение и исходный текст',()=>{
  const h=storage();h.setItem(key,'broken');h.setItem(bak,'broken backup');
  const before=structuredClone(h.data),v=read(h);
  assert.ok(v.warning);assert.deepEqual(v.save,fresh());assert.equal(v.raw,'broken');
  assert.deepEqual(h.data,before);
  assert.ok(read({getItem(){throw Error('offline')}}).warning);
});

test('Мастерская · расход деталей и повторный выбор без дубликатов, загрузка после замены',()=>{
 const r=combatResult(battle('clear')),old=r.offers
 r.parts=workshop.reroll-1
 assert.equal(reroll(r),false)
 r.parts+=1
 assert.ok(reroll(r))
 assert.equal(r.parts,0)
 assert.equal(r.offers.length,old.length)
 assert.ok(r.offers.every(id=>!old.includes(id)))
 const next=roundtrip(asSave(r)).run
 next.parts=20
 assert.equal(reroll(next),false)
 assert.ok(take(next,next.offers[1]))
})
test('Мастерская · ремонт за кредиты, без переплаты при полном здоровье',()=>{
 const r=ofKind('shop')
 r.hp-=5;r.credits=cost(r,workshop.cost)-1
 assert.equal(service(r),false);r.credits++
 assert.ok(service(r));assert.equal(r.hp,maxHP(r));assert.equal(r.credits,0)
 r.credits=900;assert.equal(service(r),false);assert.equal(r.credits,900)
})

test('Отказ в замене при нехватке доступных модулей сохраняет и детали, и варианты',()=>{
  const s=battle('clear'),r=s.run;
  r.mods=ids(modules).slice(2); // две оставшиеся детали не покрывают три позиции
  combatResult(s);
  r.parts=workshop.reroll;
  assert.equal(r.offers.length,3);
  const snap=structuredClone(r);
  assert.equal(reroll(r),false);
  assert.deepEqual(r,snap);
});

test('Провал задания позволяет идти дальше без награды, спасение в режиме «Медик» даёт детали',()=>{
  for(const task of ['escort','defend']){
    const s=battle(task),r=s.run;
    r.rule=3;s.kills=4;s.dealt=140;s.received=14;s.t=10;
    const initial=structuredClone(r),win=structuredClone(s);
    combatResult(s,'failed');
    assert.equal(r.stage,'failed');assert.ok(r.last.failed);
    assert.equal(r.dealt,140);assert.equal(r.received,14);assert.equal(r.kills,4);
    for(const k of ['credits','parts','xp','rescued','cleared'])assert.equal(r[k],initial[k]);
    const saved=roundtrip(asSave(r)).run;
    advance(saved);assert.equal(saved.depth,initial.depth+1);
    assert.equal(saved.stage,'map');assert.ok(options(saved).length);
    const cleared=combatResult(win);
    assert.equal(cleared.parts,initial.parts+3);assert.equal(cleared.rescued,1);
  }
});

test('40 узлов на каждом уровне сложности с загрузкой перед выбором и после каждого перехода',()=>{
  const stages=new Set();
  for(let level=0;level<=levels.length;level++){
    const seed='МАРШРУТ-'+level,rng=random(seed+'выбор');
    const cls=roles[level%roles.length];
    let r=start(seed,cls.id,cls.weapon,level);
    const save=asSave(r),h=storage();
    save.roles=ids(roles);save.weapons=ids(weapons);
    if(level%2)save.unlocked=r.unlocked=[...research];
    const reload=()=>{
      stages.add(r.stage);
      save.run=r;write(h,save);
      const restored=read(h);
      assert.equal(restored.warning,undefined);
      assert.equal(restored.save.run.stage,r.stage);
      assert.deepEqual(restored.save.run.path,r.path);
      assert.deepEqual(restored.save.run.mods,r.mods);
      assert.equal(restored.save.run.credits,r.credits);
      r=restored.save.run;
    };
    const count=sectors.length*balance.columns;
    for(let i=0;i<count;i++){
      assert.equal(r.stage,'map');assert.equal(r.depth,i%balance.columns);
      assert.equal(r.sector,Math.floor(i/balance.columns));assert.equal(r.cleared,i);
      const possible=options(r);
      enter(r,possible[Math.floor(rng()*possible.length)].id);reload();
      if(r.stage==='battle'){
        const s=resultFor(r);
        Object.assign(s,{kills:5,t:28.2,dealt:400,received:17,accuracy:64});
        combatResult(s);
        if(r.stage==='victory'){assert.equal(i,count-1);reload();break}
        reload();assert.ok(take(r,r.offers[0],r.cargo?.at(-1)));
      }else if(r.stage==='event'){
        assert.ok(chooseEvent(r,0,r.cargo?.at(-1))||chooseEvent(r,1,r.cargo?.at(-1)));
      }else{
        if(r.stage==='shop'){
          const eligible=r.goods.findIndex(g=>g.cost<=r.credits&&!r.inventory.includes(g.id));
          if(eligible>=0)assert.ok(buy(r,eligible,r.cargo?.at(-1)));
        }else assert.equal(r.stage,'repair');
        repair(r);advance(r);
      }
      assert.equal(new Set(r.mods).size,r.mods.length);
      assert.ok(r.inventory.includes(r.weapon));reload();
    }
    assert.equal(r.stage,'victory');assert.equal(r.bosses,sectors.length);
    assert.equal(r.cleared,count);
    const report=finish(save,r);write(h,save);
    const end=read(h);
    assert.equal(end.warning,undefined);assert.equal(end.save.run,null);
    assert.equal(end.save.wins,1);assert.deepEqual(end.save.best,report);
    assert.equal(end.save.data,report.gain);
  }
  assert.deepEqual(stages,new Set(['map','battle','reward','shop','repair','event','victory']));
});
