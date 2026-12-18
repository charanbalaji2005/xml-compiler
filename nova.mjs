import {execFile} from 'node:child_process'
import {mkdtemp,writeFile,rm,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {promisify} from 'node:util'
import {createRequire} from 'node:module'

const binary=process.platform==='win32'
 ?createRequire(import.meta.url)('@novanjs/sdk').compilerPath
 :resolve('.nova/nova')
let running=0
export async function novaCheck(req,res){
 const source=req.body
 if(typeof source!=='string'||!source.trim())return res.status(400).send('Enter NovaJS code.')
 if(/import|\0/.test(source))return res.status(400).send('Only standalone snippets without imports are supported.')
 if(running>=2)return res.status(429).send('Compiler busy. Try again shortly.')
 running++
 let dir
 try{
  dir=await mkdtemp(join(tmpdir(),'nova-check-'))
  await writeFile(join(dir,'main.njs'),source)
  const wasm=req.path==='/api/nova/wasm'
  const args=wasm?['build','--target=wasm32','main.njs','-o','out']:['check','main.njs']
  const env={HOME:dir,NO_COLOR:'1',NOVA_BUILD_CACHE:join(dir,'cache'),PATH:process.env.PATH}
  if(process.platform==='linux'){
   env.PATH=resolve('.nova/usr/lib/llvm-16/bin')+':/usr/bin:/bin'
   env.LD_LIBRARY_PATH=resolve('.nova/usr/lib/x86_64-linux-gnu')+':'+resolve('.nova/lib/x86_64-linux-gnu')
  }
  await promisify(execFile)(binary,args,{
   cwd:dir,timeout:wasm?20000:3000,maxBuffer:32768,windowsHide:true,env
  })
  if(wasm)return res.type('application/wasm').send(await readFile(join(dir,'out/main.wasm')))
  res.type('text').send('Check passed.')
 }catch(err){
  const diagnostic=(err.stderr||err.stdout||'').replaceAll(dir||'__temp__','.').replace(/\x1b\[[0-9;]*m/g,'')
  res.status(diagnostic?422:503).type('text').send(diagnostic||'Nova checker unavailable or timed out.')
 }finally{
  running--
  if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{})
 }
}
