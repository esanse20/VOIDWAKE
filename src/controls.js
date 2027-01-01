export const keyText=c=>c==='Space'?'Пробел':c.replace('Key','').replace('Digit','').replace('Shift','Shift ').replace('Arrow','')
// Keep v2's action table unchanged, including old profiles where M already fires a skill.
export function chartCode(settings){
 const used=Object.values(settings.keys)
 if(typeof settings.survey==="string"&&/^[a-zA-Z0-9]{1,24}$/.test(settings.survey||'')&&!used.includes(settings.survey)&&settings.survey!=='Escape')return settings.survey
 return ['KeyM','Tab','KeyV','KeyB','KeyN','KeyG','KeyT','KeyU','KeyO','KeyP','KeyI','KeyL'].find(k=>!used.includes(k))
}
// X may have been bound to something else in an earlier build.
export function reloadCode(settings){
 const used=new Set([...Object.values(settings.keys),chartCode(settings),'Escape'])
 const current=settings.reload
 if(typeof current==='string'&&/^[a-zA-Z0-9]{1,24}$/.test(current)&&!used.has(current))return current
 return [...'XZVBNTYUIOPKHGL'].map(c=>'Key'+c).find(k=>!used.has(k))
}
export function rebind(settings,action,code){
 const codes={...settings.keys,survey:chartCode(settings),reload:reloadCode(settings)}
 const old=Object.keys(codes).find(k=>codes[k]===code)
 if(old)codes[old]=codes[action]
 codes[action]=code
 const {survey,reload,...keys}=codes
 settings.keys=keys;settings.survey=survey;settings.reload=reload
}

// Preserve ordering when two taps arrive between physics samples.
// Held inputs are separate. A held key continues to repeat normally.
export function pressCode(keys,pending,code){
 const primary=code==='M0'||code===keys.fire
 const alternate=code==='M2'||code===keys.alt
 if(primary||alternate){
  pending.delete(primary?keys.alt:keys.fire)
  pending.delete(primary?'M2':'M0')
 }
 pending.add(code)
 return primary||alternate
}
