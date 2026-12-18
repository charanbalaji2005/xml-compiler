import {build} from 'esbuild'
import {copyFile} from 'node:fs/promises'
import {MongoBinary} from 'mongodb-memory-server-core'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir,writeFile,chmod} from 'node:fs/promises'
if(process.platform==='linux'){
 const url='https://github.com/charanbalaji2005/Nova.njs/releases/download/v0.2.0/NovaJS-0.2.0-linux-x64.tar.gz'
 const response=await fetch(url)
 if(!response.ok)throw Error('Nova download: '+response.status)
 const bytes=Buffer.from(await response.arrayBuffer())
 if(createHash('sha256').update(bytes).digest('hex')!=='4d0e63cae6905d08d93fe2e58f3d41ff59523f81d8c933887330ce9b78f4f4bb')throw Error('Nova checksum mismatch')
 const archive='.nova/sdk.tar.gz'
 await mkdir('.nova',{recursive:true})
 await writeFile(archive,bytes)
 const file=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).split('\n').find(f=>/(^|\/)nova$/.test(f))
 if(!file)throw Error('Missing Nova CLI')
 await writeFile('.nova/nova',execFileSync('tar',['-xzOf',archive,file],{maxBuffer:64*1024*1024}))
 await chmod('.nova/nova',0o755)
 execFileSync('.nova/nova',['--help'])
 execFileSync('bash',['llvm.sh'],{stdio:'inherit'})
}
await build({entryPoints:['app.js'],bundle:true,loader:{'.js':'jsx'},minify:true,outfile:'dist/bundle.js'})
for(const file of ['index.html','style.css','worker.js']) await copyFile(file,'dist/'+file)
if(!process.env.MONGODB_URI) await MongoBinary.getPath({downloadDir:resolve('.mongo'),version:'8.0.12'})
