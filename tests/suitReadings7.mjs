import assert from 'node:assert/strict'
import {measurements} from './suitCases7.js'
const study=measurements(),{results}=study
assert.equal(results.length,8)
assert.ok(results.every(x=>x.resource===x.samples&&x.samples>100))
assert.ok(study.sums.changed>0&&study.sums.peak>0)
console.log(JSON.stringify(study,null,1))
