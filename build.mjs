import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const opts={bundle:true,minify:true,legalComments:'eof',charset:'utf8'}
const meta=await build({...opts,jsx:'automatic',target:'chrome124',entryPoints:['src/main.tsx'],outfile:'build/lab.js',define:{'process.env.NODE_ENV':'"production"'},metafile:true})
const shipped=Object.entries(meta.metafile.outputs['build/lab.js'].inputs).filter(([k,v])=>k.includes('vendor/orbitdesk/src/')&&v.bytesInOutput>0).map(([k,v])=>[k,v.bytesInOutput])
fs.writeFileSync('build/reuse.json',JSON.stringify(shipped,null,2))
await build({...opts,platform:'node',target:'node20',entryPoints:['src/worker.ts'],outfile:'desktop/worker.cjs'})
const html='<!doctype html><html lang="en-US"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; media-src \'self\'; connect-src \'none\'; base-uri \'none\'; form-action \'none\'"><link rel="icon" href="assets/orbit.svg"><title>Orbit Desk · Interactive prototype | Demo data</title><link rel="stylesheet" href="build/lab.css"></head><body><div id="root"></div><script src="build/lab.js"></script></body></html>'
fs.writeFileSync('index.html',html)
