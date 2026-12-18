import express from 'express'
import {novaCheck} from './nova.mjs'
import {MongoClient} from 'mongodb'
import {MongoMemoryServer} from 'mongodb-memory-server-core'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'

const app = express()
const local = !process.env.MONGODB_URI && await MongoMemoryServer.create({
  binary: {downloadDir:resolve('.mongo'),version:'8.0.12'},
  instance:{ip:'127.0.0.1',args:['--wiredTigerCacheSizeGB','0.25']}
})
const client = new MongoClient(process.env.MONGODB_URI || local.getUri(), {maxPoolSize:4})
const db = local ? client.db('xmlCompiler') : client.db()
const examples = db.collection('examples')
const html = await readFile('index.html','utf8')
for (const [name,xml] of Object.entries({
  Resume:html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)[1],
  Catalog:'<catalog>\n    <book id="101">\n        <title>Learning XML</title>\n        <price currency="INR">350</price>\n    </book>\n</catalog>'
})) {
  await examples.updateOne({_id:name},{$setOnInsert:{xml}},{upsert:true})
}
app.get('/health',async(req,res)=>{
  await db.command({ping:1})
  res.json({ok:true})
})
app.get('/api/examples',async(req,res)=>{
  res.json(await examples.find({_id:{$in:['Resume','Catalog']}},{projection:{xml:1}}).toArray())
})
app.post('/api/nova/check',express.text({limit:'12kb'}),novaCheck)
app.post('/api/nova/wasm',express.text({limit:'12kb'}),novaCheck)
app.use(express.static('dist'))
app.use((err,req,res,next)=>res.status(503).json({error:'Service unavailable'}))
const server=app.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('XML Compiler ready'))
process.on('SIGTERM',async()=>{
  server.close()
  await client.close()
  if(local) await local.stop()
})
