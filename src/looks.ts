// The prototype's theme list. The vendored snapshot only knows the last four;
// the first four are ported from the formal version's looks.
import {looks as classic} from '../vendor/orbitdesk/src/looks'

export const looks=[
 {id:'cinema',name:'Screen',title:'I’m gonna get a picture',caption:'Broad screen screen screens, film thumbnails and fast-door switching',swatches:['#111315','#c0e7d6','#f4f2eb']},
 {id:'dial',name:'FM',title:'Rotation Workstation',caption:'Entity Rotation, Side Keys and Digital Readers',swatches:['#cecec9','#252624','#fe5017']},
 {id:'ink',name:'Ink Text',title:'The Mowder River',caption:'The role model, the bouquet and the roll of mountain water',swatches:['#242623','#b64330','#f6f3ea']},
 {id:'pixel',name:'pixels',title:'The mountains are looking at stars',caption:'Dotted arrays, frame-by-frame microscopic and mountain observatories',swatches:['#19303b','#66b1ac','#ffb471']},
 ...classic
] as const
export type Look=typeof looks[number]['id']
