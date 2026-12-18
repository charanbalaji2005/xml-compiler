// Only numeric functions and string I/O are exposed to the compiled module.
onmessage=async({data})=>{
 let memory,output=''
 const read=(p,n)=>new TextDecoder().decode(new Uint8Array(memory.buffer,p,n))
 const env=Object.create(null)
 for(const name of Object.getOwnPropertyNames(Math))if(typeof Math[name]==='function')env[name]=Math[name]
 Object.assign(env,{
  nova_host_write(p,n){
   if(n>65536||output.length+n>65536)throw Error('Output limit exceeded')
   output+=read(p,n)
  },
  nova_host_panic(p,n){throw Error(read(p,n))},
  nova_host_exit(code){throw Error('Exit '+code)},
  nova_host_now_ms:()=>performance.now(),
  nova_host_fmt_f64(x,p,f32){
   let s=String(x)
   if(f32)for(let i=1;i<=9;i++){
    const v=Number(x.toPrecision(i))
    if(Math.fround(v)===x){s=String(v);break}
   }
   const bytes=new TextEncoder().encode(s)
   new Uint8Array(memory.buffer,p,bytes.length).set(bytes)
   return bytes.length
  },
  nova_host_parse_f64(p,n,ok){
   const v=Number(read(p,n))
   new Int32Array(memory.buffer,ok,1)[0]=Number.isFinite(v)?1:0
   return v
  }
 })
 try{
  const mod=await WebAssembly.compile(data)
  for(const imp of WebAssembly.Module.imports(mod))if(!env[imp.name])
   env[imp.name]=()=>{throw Error('Unsupported function: '+imp.name)}
  const instance=await WebAssembly.instantiate(mod,{env})
  memory=instance.exports.memory
  instance.exports.nova_start()
  postMessage(output||'Finished with no output.')
 }catch(e){postMessage(output+'\n'+e.message)}
}
