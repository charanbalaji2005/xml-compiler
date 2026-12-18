import {build} from 'esbuild'
import {copyFile} from 'node:fs/promises'
import {MongoBinary} from 'mongodb-memory-server-core'
import {resolve} from 'node:path'
await build({entryPoints:['app.js'],bundle:true,loader:{'.js':'jsx'},minify:true,outfile:'dist/bundle.js'})
for(const file of ['index.html','style.css']) await copyFile(file,'dist/'+file)
if(!process.env.MONGODB_URI) await MongoBinary.getPath({downloadDir:resolve('.mongo'),version:'8.0.12'})
