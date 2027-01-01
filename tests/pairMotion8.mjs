// Inputs are the two QA folders printed by "node tests/qa.mjs record8".
// Refuse to pair clips when poses, roles, camera position, timing, layout,
// character speed or the full route differs. All work stays local.
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,statSync,copyFileSync,constants} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const [left,right,out]=process.argv.slice(2)
assert.ok(left&&right&&out,'node tests/pairMotion8.mjs <7.0 QA> <8.0 QA> <output folder>')
const read=path=>JSON.parse(readFileSync(join(path,'clips.json'),'utf8'))
const compare=d=>d.list.map(r=>{
 assert.equal(r.log.length,90)
 assert.equal(r.frames,90)
 return {...r,log:r.field?r.log:r.log.map(p=>p.slice(0,5))}
})
const a=read(left),b=read(right)
assert.equal(a.version,'7.0')
assert.equal(b.version,'8.0')
assert.deepEqual(a.window,b.window)
assert.equal(a.quality,b.quality)
assert.equal(a.hz,b.hz)
assert.equal(a.list.length,12)
assert.deepEqual(compare(a),compare(b))
const dir=mkdtempSync(join(tmpdir(),'vw-pair-'))
const binary=join(dir,'pair')
execFileSync('/usr/bin/swiftc',['-O','-module-cache-path',join(dir,'cache'),fileURLToPath(new URL('./pairMotion8.swift',import.meta.url)),'-o',binary])
mkdirSync(resolve(out),{recursive:true})
const summary=[]
for(const {id,field,frames,weapon,speed,changes}of a.list){
 const name=(field?'deck-':'bay-')+id
 assert.match(name,/^(deck|bay)-[a-z]+$/)
 const dest=join(dir,name+'.mp4')
 execFileSync(binary,[join(left,name),join(right,name),dest],{stdio:'inherit'})
 const bytes=statSync(dest).size
 assert.ok(bytes>50000)
 copyFileSync(dest,join(out,name+'.mp4'),constants.COPYFILE_EXCL)
 summary.push({name,frames,weapon,speed,changes,bytes})
}
writeFileSync(join(out,'clips.json'),JSON.stringify({window:a.window,quality:a.quality,hz:a.hz,from:a.version,to:b.version,cameraMatched:true,clips:summary},null,1)+'\n')
