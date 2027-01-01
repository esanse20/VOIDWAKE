// Enamel badges use the same 32-unit engraving grid as the flight pictograms.
// Narrow highlights are inset so the die remains legible in monochrome.
export const dies=[
 'M16 3 6 7v9l2 5 8 7 8-7 2-5V7zM11 15l4 4 7-8M2 5h4M4 3v4',
 'M9 10a7 7 0 1 1 14 0M12 9h8M16 5v8M4 14l5 8 7 5 8-5 4-8M3 19l5 6m21-6-5 6',
 'M15 4 5 9v12l11 6 11-6V9L17 4M5 9l11 6 11-6M16 15v12M10 12l11-6M9 17v3m14-3v3',
 'M5 25l9-10-4-4L25 5l-6 15-3-3-8 9M6 11l3-3m11 18 5-6M4 17l3-3',
 'M2 15h7l4-9 5 20 4-11h8M8 20a10 10 0 0 0 6 5M24 11a10 10 0 0 0-5-5',
 'M6 12a11 11 0 0 1 6-6m8 0a11 11 0 0 1 6 6m0 8a11 11 0 0 1-6 6m-8 0a11 11 0 0 1-6-6M16 3v7m0 12v7M3 16h7m12 0h7M13 16l3-3 3 3-3 3z',
 'M4 6l4 2 3 6 5-7 5 7 3-6 4-2-2 12-10 10L6 18zM11 17l5 4 5-4M16 4v3',
 'M11 4a13 13 0 0 0 0 24M21 4a13 13 0 0 1 0 24M16 4l5 11-5 13-5-13ZM3 16h5m16 0h5',
 'M4 22h24M9 26h14M7 18a9 9 0 0 1 18 0M16 4v3M5 8l2 2m20-2-2 2M16 12v5l4-2',
 'M7 27 16 19l9 8M6 20l10-9 10 9M7 11l9-8 9 8'
]
const enamels=['#61e2dc','#ff9780','#8fc7ff','#b5a2ff','#ffbf6a','#69d9ea','#d8fa8f','#cfb1ff','#ffbe71','#f0cc75']
export function seal(id,earned){
 const rays=Array.from({length:24},(_,j)=>`<path d="M0 -33v${j%3?2.4:5}" transform="rotate(${j*15})"/>`).join('')
 return `<svg aria-hidden="true" class="die" style="--enamel:${earned?enamels[id]:'#9facb3'}" width="92" height="92" viewBox="-45 -45 90 90" fill="none" stroke="currentColor">
   <path fill="#13202a" d="M-17-40H17L39-18V17L17 39H-17L-39 17V-18Z"/>
   <path fill="#5a697430" stroke-width="2.1" d="M-17-37H16L36-17M-36 17L-16 36H16"/>
   <circle r="34" fill="#06151d" stroke-width="1.55"/>
   <g stroke-width="1.5">${rays}</g>
   <circle r="26" fill="var(--enamel)" fill-opacity=".09" stroke-opacity=".7"/>
   <g transform="scale(1.48) translate(-16 -16)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path stroke="#00090f" transform="translate(0 1)" d="${dies[id]}"/><path stroke="var(--enamel)" d="${dies[id]}"/></g>
   <path d="M-26 20Q-5 33 20 23" stroke-width="4" stroke="#fff" opacity=".045"/>
  </svg>`
}
