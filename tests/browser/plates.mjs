import {js,close} from './chrome.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
try{
 mkdirSync('plates')
 for(let n=0;n<5;n++){
  const maps=await js("(async()=>{const {paintSector}=await import('./tests/browser/plate-art.js');return paintSector("+n+")})()")
  for(const [j,m] of maps.entries()){
   const file='plates/'+['deck','surface','normal'][j]+n+'.webp',bytes=Buffer.from(m,'base64')
   if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('Missing WebP encoder')
   writeFileSync(file,bytes);console.log(file,bytes.length)
  }
 }
}finally{await close()}
