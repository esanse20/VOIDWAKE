import {writeFileSync} from 'node:fs'
import {ico,paths} from '../src/icons.js'
import assert from 'node:assert/strict'
const order=['credits','parts','data','plus','shield','energy','module','link','contract','door','route','terminal','prize','risk','settings','discover','archive']
const names=[...new Set([...order,...Object.keys(paths)])].filter(k=>k!=='credit')
const deck=names.map(k=>{
 const desc=ico(k).match(/aria-label="([^"]+)"/)[1]
 assert.notEqual(desc,'Объект')
 return '<div title="'+k+'">'+ico(k,36)+ico(k,18)+'<span>'+desc+'</span></div>'
}).join('')
writeFileSync(new URL('../protocol8/instruments.html',import.meta.url),`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Обозначения · VOIDWAKE 8.0</title><link rel="icon" href="../assets/sigil.svg"><link rel="stylesheet" href="report.css">
<style>.glyphs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1px;background:#1a303d;padding:1px;margin-block:32px}.glyphs div{padding:18px 14px;display:flex;align-items:center;gap:12px;background:#09151f;font:18px Pilot,sans-serif}.glyphs svg{flex:none;color:var(--mint)}.glyphs div:is(:nth-child(-n+2),:nth-child(14)) svg{color:var(--amber)}</style>
<main><header><a href="../report.html">← Все изменения</a><a href="../fonts/index.html">Шрифты ↗</a></header><section><small>VOIDWAKE &nbsp; / &nbsp; 08</small><h2>Обозначения</h2><p>Все ${names.length} знаков интерфейса при размере 36 и 18 пикселей. В игре при размере до 20 пикселей штрих становится толще.</p><div class="glyphs">${deck}</div></section></main></html>`)
