export const looks=[
 {id:'orbit',name:'Orbit Desk',title:'Glass light belt',caption:'Stereo-Light belt and clear blue partitions',swatches:['#4359e6','#7499fa','#e7e9fa']},
 {id:'mist',name:'Pine',title:'The lake is bright and bright',caption:'The green and white and the layers of the mountains',swatches:['#12655b','#65aa92','#d4e8dc']},
 {id:'folio',name:'Chitao',title:'Sunshine on paper',caption:'Taured seals, line headings and line segments',swatches:['#a53824','#e29460','#f8e6c5']},
 {id:'nova',name:'Auroral Light',title:'Mobile spectra',caption:'Semitransparent panels and refraction light rings',swatches:['#6b40d2','#ec8fd8','#91e1fb']}
] as const
export type Look=typeof looks[number]['id']
export const lookInfo=(id?:string)=>looks.find(l=>l.id===id)||looks[0]
