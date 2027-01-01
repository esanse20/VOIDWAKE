// Expected differences for the earned 5.0 (format 4) fixture. Do not
// consult the loader under test when specifying this expectation.
export function expected5(input){
 if(input.version!==4||input.run)throw Error('Expected completed 5.0 fixture')
 const v=structuredClone(input)
 v.version=5
 v.training={owned:[],mode:''}
 if(!v.roles.includes('cryo'))v.roles.push('cryo')
 if(!v.weapons.includes('disc'))v.weapons.push('disc')
 return v
}
