// Silhouettes for the contact log. Keep the 8.0 specimen atlas unchanged.
import {darkBeasts} from '../data/darkBeasts9.js'
const profiles={
 shunt:'M10 14a12 12 0 1 1 0 12l5-3a7 7 0 1 0 0-6ZM4 17h12v6H4Z',
 riveter:'M6 6h6v11l8-6 8 6V6h6v24h-6v-8l-5 5v8h-6v-8l-5-5v8H6Z',
 scaffold:'M4 10l13-5v29L4 27Zm32 0L23 5v29l13-7ZM17 14h6v14h-6Z',
 razor:'M3 9q3 15 13 13L9 5l11 6 11-6-7 17Q34 24 37 9q1 23-11 20l-6 7-6-7Q2 32 3 9Z',
 skater:'M10 4l4 14 6-10 6 10 4-14 3 7-4 23-4-10-5 5-5-5-4 10-4-23Z',
 cairn:'M20 3l6 17-6 17-6-17ZM6 10l6 8v7l-4 5-4-12Zm28 0-6 8v7l4 5 4-12Z',
 bellows:'M6 24l4-13 10-6 10 6 4 13-6 2 3 8-7-6-4 8-4-8-7 6 3-8Z',
 narwhal:'M20 3l4 13L36 9l-7 15-6 4 6 7-9-3-9 3 6-7-6-4L4 9l12 7Z',
 tether:'M6 8l8 6 6-11 6 11 8-6-4 12 6 9-9 5-1-8-6 5-6-5-1 8-9-5 6-9Z',
 vesicle:'M5 11l9 4 6-11 6 11 9-4-3 10 4 10-10-3-6 8-6-8-10 3 4-10Z',
 thistle:'M20 3l4 10 8-7-2 10 8 4-9 3 6 9-11-3-4 9-4-9-11 3 6-9-9-3 8-4L8 6l8 7Z',
 stamen:'M4 7l13 8 3-8 3 8 13-8-7 19-4 9-2-10 5-8-8 12-8-12 5 8-2 10-4-9Z',
 kiln:'M5 7h8v9h3V4h8v12h3V7h8v19l-7 5H12l-7-5Z',
 hoist:'M4 5h32v9H23v9l11-6-4 13-10 6-10-6-4-13 11 6v-9H4Z',
 auger:'M20 3l7 16 7-7-2 16-9-4-3 12-3-12-9 4-2-16 7 7Z',
 breaker:'M3 8l10-4-3 13 10-5 10 5-3-13 10 4-4 23-9 5 2-10-6 4-6-4 2 10-9-5Z',
 phantom:'M20 4l9 13 7-10-3 20-5 8-2-11-6 12-6-12-2 11-5-8L4 7l7 10Z',
 orrery:'M4 16l10-4 6-9 6 9 10 4v8l-10 4-6 9-6-9-10-4Zm6 4 10 5 10-5-10-5Z',
 quasar:'M20 10 5 4l6 11-9 5 9 5-6 11 15-6 15 6-6-11 9-5-9-5 6-11Z',
 eclipse:'M20 3a17 17 0 1 1 0 34 17 17 0 1 1 0-34Zm4 7a10 10 0 1 0 0 20 10 10 0 1 0 0-20Z'
}
const accents=new Map(darkBeasts.map(d=>[d.id,'#'+d.glow.toString(16).padStart(6,'0')]))
export function darkIcon(id,size=32){
 if(!accents.has(id))return ''
 const c=accents.get(id)
 return `<svg width="${Number(size)||32}" height="${Number(size)||32}" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path fill="${c}" stroke="${c}" fill-opacity=".29" fill-rule="evenodd" stroke-width="1.5" stroke-linejoin="round" d="${profiles[id]}"/><circle cx="20" cy="20" r="4.9" fill="#141826"/><path d="M17 20l3-3 3 3-3 3Z" fill="#fff6de"/></svg>`
}
